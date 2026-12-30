import { describe, expect, it } from "vitest";
import { getWardrobeLimits, WARDROBE_PLANS } from "@/lib/wardrobe-plans";

describe("wardrobe plan allowances", () => {
  it("gives free accounts three items and one try-on per UK day", () => {
    expect(getWardrobeLimits("free")).toEqual({ itemLimit: 3, tryonLimit: 1 });
  });

  it("gives Plus fifteen items and ten try-ons per UK day", () => {
    expect(getWardrobeLimits("plus")).toEqual({ itemLimit: 15, tryonLimit: 10 });
  });

  it("gives Pro twenty items and twenty try-ons per UK day", () => {
    expect(getWardrobeLimits("pro")).toEqual({ itemLimit: 20, tryonLimit: 20 });
  });

  it("keeps the two checkout prices distinct", () => {
    expect(WARDROBE_PLANS.map((plan) => plan.priceId)).toEqual([
      "wardrobe_plus_monthly",
      "wardrobe_pro_monthly",
    ]);
  });
});
