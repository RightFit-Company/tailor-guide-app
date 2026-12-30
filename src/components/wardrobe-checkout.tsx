import { useCallback, useEffect, useMemo, useState } from 'react';
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';
import { useServerFn } from '@tanstack/react-start';
import { getStripe, getStripeEnvironment } from '@/lib/stripe';
import { createWardrobeCheckout } from '@/lib/payments.functions';
import type { WardrobePriceId } from '@/lib/wardrobe-plans';

export function WardrobeCheckout({ priceId }: { priceId: WardrobePriceId }) {
  const createCheckout = useServerFn(createWardrobeCheckout);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const fetchClientSecret = useCallback(async (): Promise<string> => {
    const result = await createCheckout({
      data: {
        priceId,
        returnUrl: `${window.location.origin}/wardrobe?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        environment: getStripeEnvironment(),
      },
    });
    if ('error' in result) throw new Error(result.error);
    if (!result.clientSecret) throw new Error('Checkout could not be started');
    return result.clientSecret;
  }, [createCheckout, priceId]);
  useEffect(() => {
    let cancelled = false;
    fetchClientSecret()
      .then((secret) => { if (!cancelled) setClientSecret(secret); })
      .catch((error: unknown) => { if (!cancelled) setCheckoutError(error instanceof Error ? error.message : 'Checkout could not be started'); });
    return () => { cancelled = true; };
  }, [fetchClientSecret]);

  const checkoutOptions = useMemo(() => clientSecret ? { clientSecret } : null, [clientSecret]);

  if (checkoutError) return <p role="alert" className="py-8 text-center text-sm text-foreground">{checkoutError}</p>;
  if (!clientSecret || !checkoutOptions) return <p role="status" className="py-8 text-center text-sm text-muted-foreground">Loading secure checkout…</p>;

  return (
    <div className="min-h-[420px]">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={checkoutOptions}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
