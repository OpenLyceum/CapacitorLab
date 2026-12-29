import { describe, expect, it } from "vitest";
import { EFIELD_VISIBLE, PLATE_CHARGES_VISIBLE } from "../../src/CapacitorLabConstants.js";
import {
  DIELECTRIC_CHARGE_VIEW_VALUES,
  DielectricChargeView,
  isDielectricChargeView,
} from "../../src/common/model/DielectricChargeView.js";
import capacitorLabQueryParameters from "../../src/preferences/capacitorLabQueryParameters.js";

describe("capacitorLabQueryParameters", () => {
  it("defaults to the original sim's opening view", () => {
    expect(capacitorLabQueryParameters.plateCharges).toBe(PLATE_CHARGES_VISIBLE);
    expect(capacitorLabQueryParameters.eFieldLines).toBe(EFIELD_VISIBLE);
    expect(capacitorLabQueryParameters.currentIndicator).toBe(true);
    expect(capacitorLabQueryParameters.dielectricCharges).toBe(DielectricChargeView.TOTAL);
  });

  it("accepts exactly the three dielectric charge views", () => {
    expect(new Set(DIELECTRIC_CHARGE_VIEW_VALUES)).toEqual(new Set(["none", "total", "excess"]));
    for (const value of DIELECTRIC_CHARGE_VIEW_VALUES) {
      expect(isDielectricChargeView(value)).toBe(true);
    }
    expect(isDielectricChargeView("bound")).toBe(false);
  });
});
