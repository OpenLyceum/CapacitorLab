/**
 * DielectricChargeView.ts
 *
 * How dielectric charges are drawn: not at all, all of them, or only the excess.
 *
 * This lives in the model rather than the view because the model is what knows
 * the difference — `Capacitor` computes total and excess charge separately, and
 * the choice also drives whether the dielectric slab is made translucent. Ported
 * from `model/DielectricChargeView.java`.
 */

export const DielectricChargeView = {
  NONE: "none",
  TOTAL: "total",
  EXCESS: "excess",
} as const;

export type DielectricChargeViewValue = (typeof DielectricChargeView)[keyof typeof DielectricChargeView];

export const DIELECTRIC_CHARGE_VIEW_VALUES: readonly DielectricChargeViewValue[] = Object.values(DielectricChargeView);

export function isDielectricChargeView(value: string | null): value is DielectricChargeViewValue {
  return value !== null && (DIELECTRIC_CHARGE_VIEW_VALUES as readonly string[]).includes(value);
}
