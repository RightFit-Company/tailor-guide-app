export const WARDROBE_PLANS = [
  {
    key: 'plus',
    name: 'Plus',
    priceId: 'wardrobe_plus_monthly',
    price: '£3.99',
    itemLimit: 15,
    tryonLimit: 10,
  },
  {
    key: 'pro',
    name: 'Pro',
    priceId: 'wardrobe_pro_monthly',
    price: '£4.99',
    itemLimit: 20,
    tryonLimit: 20,
  },
] as const;

export type WardrobePlanKey = 'free' | (typeof WARDROBE_PLANS)[number]['key'];
export type WardrobePriceId = (typeof WARDROBE_PLANS)[number]['priceId'];

export type WardrobeAllowance = {
  plan: WardrobePlanKey;
  itemLimit: number;
  tryonLimit: number;
  itemsUsed: number;
  tryonsUsed: number;
};

export const WARDROBE_LIMITS: Record<WardrobePlanKey, { itemLimit: number; tryonLimit: number }> = {
  free: { itemLimit: 3, tryonLimit: 1 },
  plus: { itemLimit: 15, tryonLimit: 10 },
  pro: { itemLimit: 20, tryonLimit: 20 },
};

export function getWardrobeLimits(plan: WardrobePlanKey) {
  return WARDROBE_LIMITS[plan];
}
