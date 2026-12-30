import type { LengthVerdict, Verdict } from "./fit";

/** Fill and text classes for each verdict: Small = sun, Slim = blue, Just right = mint, Baggy = brand. */
export const VERDICT_STYLE: Record<Verdict, { bg: string; text: string }> = {
  small: { bg: "bg-sun", text: "text-ink" },
  slim: { bg: "bg-azure", text: "text-white" },
  right: { bg: "bg-mint", text: "text-white" },
  baggy: { bg: "bg-brand", text: "text-white" },
};

export const LENGTH_STYLE: Record<LengthVerdict, { bg: string; text: string }> = {
  short: { bg: "bg-sun", text: "text-ink" },
  right: { bg: "bg-mint", text: "text-white" },
  long: { bg: "bg-brand", text: "text-white" },
};
