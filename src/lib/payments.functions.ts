import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import type Stripe from 'stripe';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { type StripeEnv, createStripeClient, getStripeErrorMessage } from '@/lib/stripe.server';

type CheckoutSessionResult = { clientSecret: string } | { error: string };
type PortalSessionResult = { url: string } | { error: string };

async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error('Invalid userId');
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length) return found.data[0]!.id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0]!;
      if (options.userId && customer.metadata?.["userId"] !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

const checkoutInput = z.object({
  priceId: z.enum(['wardrobe_plus_monthly', 'wardrobe_pro_monthly']),
  returnUrl: z.string().url().max(2000),
  environment: z.enum(['sandbox', 'live']),
});

export const createWardrobeCheckout = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { priceId: string; returnUrl: string; environment: StripeEnv }) => checkoutInput.parse(data))
  .handler(async ({ data, context }): Promise<CheckoutSessionResult> => {
    try {
      const { data: existing, error: existingError } = await context.supabase
        .from('subscriptions')
        .select('status, current_period_end, cancel_at')
        .eq('user_id', context.userId)
        .eq('environment', data.environment)
        .in('status', ['active', 'trialing', 'past_due', 'canceled'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existingError) return { error: 'Could not check your current plan' };
      if (existing) {
        const end = existing.cancel_at ?? existing.current_period_end;
        const hasAccess = existing.status === 'canceled'
          ? !!end && new Date(end) > new Date()
          : !end || new Date(end) > new Date();
        if (hasAccess) return { error: 'You already have an active wardrobe plan. Use Manage subscription to change it.' };
      }

      const stripe = createStripeClient(data.environment);
      const { data: { user } } = await context.supabase.auth.getUser();
      const customerId = await resolveOrCreateCustomer(stripe, {
        userId: context.userId,
        ...(user?.email ? { email: user.email } : {}),
      });
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      const stripePrice = prices.data[0];
      if (!stripePrice) throw new Error('Price not found');
      if (stripePrice.type !== 'recurring') throw new Error('This plan is not a subscription');

      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        mode: 'subscription',
        ui_mode: 'embedded_page',
        return_url: data.returnUrl,
        customer: customerId,
        metadata: { userId: context.userId, managed_payments: 'true' },
        subscription_data: { metadata: { userId: context.userId } },
        managed_payments: { enabled: true },
      } as Stripe.Checkout.SessionCreateParams);

      return { clientSecret: session.client_secret ?? '' };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

const portalInput = z.object({
  returnUrl: z.string().url().max(2000).optional(),
  environment: z.enum(['sandbox', 'live']),
});

export const createPortalSession = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { returnUrl?: string; environment: StripeEnv }) => portalInput.parse(data))
  .handler(async ({ data, context }): Promise<PortalSessionResult> => {
    const { data: sub, error: subError } = await context.supabase
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', context.userId)
      .eq('environment', data.environment)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (subError || !sub?.stripe_customer_id) return { error: 'No subscription found' };

    try {
      const stripe = createStripeClient(data.environment);
      const portal = await stripe.billingPortal.sessions.create({
        customer: sub.stripe_customer_id,
        ...(data.returnUrl && { return_url: data.returnUrl }),
      });
      return { url: portal.url };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });


const planChangeInput = z.object({
  priceId: z.enum(['wardrobe_plus_monthly', 'wardrobe_pro_monthly']),
  environment: z.enum(['sandbox', 'live']),
});

export const changeWardrobePlan = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { priceId: string; environment: StripeEnv }) => planChangeInput.parse(data))
  .handler(async ({ data, context }): Promise<{ ok: true } | { error: string }> => {
    const { data: sub, error: subError } = await context.supabase
      .from('subscriptions')
      .select('stripe_subscription_id, price_id')
      .eq('user_id', context.userId)
      .eq('environment', data.environment)
      .in('status', ['active', 'trialing', 'past_due'])
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (subError || !sub) return { error: 'No active subscription found' };
    if (sub.price_id === data.priceId) return { error: 'You are already on this plan' };

    try {
      const stripe = createStripeClient(data.environment);
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      const price = prices.data[0];
      if (!price) return { error: 'Price not found' };
      const stripeSubscription = await stripe.subscriptions.retrieve(sub.stripe_subscription_id);
      const item = stripeSubscription.items.data[0];
      if (!item) return { error: 'Subscription item not found' };

      await stripe.subscriptions.update(sub.stripe_subscription_id, {
        items: [{ id: item.id, price: price.id }],
        proration_behavior: 'always_invoice',
      });

      // Keep the allowance responsive while the Stripe webhook is in flight.
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      await supabaseAdmin
        .from('subscriptions')
        .update({ price_id: data.priceId, updated_at: new Date().toISOString() })
        .eq('stripe_subscription_id', sub.stripe_subscription_id)
        .eq('user_id', context.userId);
      return { ok: true };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });
