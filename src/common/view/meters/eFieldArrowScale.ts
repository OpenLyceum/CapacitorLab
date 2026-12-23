/**
 * eFieldArrowScale.ts
 *
 * The field a full-length arrow stands for on the E-field detector.
 *
 * Fields run from a few V/m to tens of thousands, so no fixed scale serves them
 * all. This one steps through round numbers, close enough together that the largest arrow is
 * always a long one, and never cuts an arrow short. It does
 * not go below what the reference field needs, so that turning the battery down
 * shortens the arrows instead of re-scaling them.
 */

import { EFIELD_REFERENCE_MAGNITUDE } from "../../model/CLCalibration.js";

/** Round full-scale values within one power of ten. */
const FULL_SCALE_STEPS = [1, 1.5, 2, 3, 5, 7.5] as const;

/** Full-scale field, V/m, for a largest field of the given magnitude. */
export function getFullScaleEField(magnitude: number): number {
  const target = Math.max(magnitude, EFIELD_REFERENCE_MAGNITUDE);
  const decade = 10 ** Math.floor(Math.log10(target));
  for (const step of FULL_SCALE_STEPS) {
    if (target <= step * decade) {
      return step * decade;
    }
  }
  return 10 * decade;
}
