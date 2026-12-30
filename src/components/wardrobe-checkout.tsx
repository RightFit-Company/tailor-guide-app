import { useCallback, useMemo } from 'react';
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';
import { useServerFn } from '@tanstack/react-start';
import { getStripe, getStripeEnvironment } from '@/lib/stripe';
import { createWardrobeCheckout } from '@/lib/payments.functions';
import type { WardrobePriceId } from '@/lib/wardrobe-plans';

export function WardrobeCheckout({ priceId }: { priceId: WardrobePriceId }) {
  const createCheckout = useServerFn(createWardrobeCheckout);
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
  const checkoutOptions = useMemo(() => ({ fetchClientSecret }), [fetchClientSecret]);

  return (
    <div className="min-h-[420px]">
      <EmbeddedCheckoutProvider stripe={getStripe()} options={checkoutOptions}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
