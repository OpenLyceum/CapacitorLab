/**
 * The model against the Java model's reference equations, worked out here from the
 * constants alone. Run on its own with `npm run test:physics`.
 */

import { Vector3 } from "scenerystack/dot";
import { expect, it } from "vitest";
import { EPSILON_0 } from "../../../src/CapacitorLabConstants.js";
import { Capacitor } from "../../../src/common/model/Capacitor.js";
import { CLModelViewTransform3D } from "../../../src/common/model/CLModelViewTransform3D.js";
import { createAir, createGlass } from "../../../src/common/model/DielectricMaterial.js";
import { MultipleCapacitorsModel } from "../../../src/multiple-capacitors/model/MultipleCapacitorsModel.js";

/** Relative comparison: the quantities are around 1e-13, where absolute ones prove little. */
function expectClose(name: string, actual: number, expected: number): void {
  expect(actual / expected, name).toBeCloseTo(1, 10);
}

it("matches the single-capacitor equations", () => {
  const width = 0.01;
  const separation = 0.01;
  const voltage = 1.5;
  const transform = new CLModelViewTransform3D();
  const position = new Vector3(0, 0, 0);

  const air = new Capacitor(position, width, separation, createAir(), 0, transform);
  air.plateVoltageProperty.value = voltage;
  const expectedAirCapacitance = (EPSILON_0 * width * width) / separation;
  expectClose("air capacitance", air.totalCapacitanceProperty.value, expectedAirCapacitance);
  expectClose("air plate charge", air.totalPlateChargeProperty.value, expectedAirCapacitance * voltage);
  expectClose(
    "air stored energy",
    0.5 * air.totalCapacitanceProperty.value * voltage * voltage,
    0.5 * expectedAirCapacitance * voltage * voltage,
  );
  expectClose("effective field", air.effectiveEFieldProperty.value, voltage / separation);

  const glass = new Capacitor(position, width, separation, createGlass(), 0, transform);
  glass.plateVoltageProperty.value = voltage;
  expectClose("glass capacitance", glass.totalCapacitanceProperty.value, 4.7 * expectedAirCapacitance);
  expectClose("glass plate field", glass.platesDielectricEFieldProperty.value, (4.7 * voltage) / separation);
  expectClose("glass polarization field", glass.dielectricEFieldProperty.value, ((4.7 - 1) * voltage) / separation);
  expectClose(
    "glass excess charge",
    glass.excessDielectricPlateChargeProperty.value,
    ((4.7 - 1) / 4.7) * glass.totalCapacitanceProperty.value * voltage,
  );

  glass.dielectricOffsetProperty.value = width / 2;
  expectClose(
    "half-inserted dielectric capacitance",
    glass.totalCapacitanceProperty.value,
    0.5 * (4.7 + 1) * expectedAirCapacitance,
  );
});

it("matches the reductions of all seven networks", () => {
  const multiple = new MultipleCapacitorsModel();
  const circuitAt = (index: number) => {
    const circuit = multiple.circuits[index];
    if (circuit === undefined) {
      throw new Error(`missing circuit topology at index ${index}`);
    }
    return circuit;
  };
  const single = circuitAt(0);
  const twoSeries = circuitAt(1);
  const threeSeries = circuitAt(2);
  const twoParallel = circuitAt(3);
  const threeParallel = circuitAt(4);
  const combination1 = circuitAt(5);
  const combination2 = circuitAt(6);
  const c = single.totalCapacitanceProperty.value;
  expectClose("two in series", twoSeries.totalCapacitanceProperty.value, c / 2);
  expectClose("three in series", threeSeries.totalCapacitanceProperty.value, c / 3);
  expectClose("two in parallel", twoParallel.totalCapacitanceProperty.value, 2 * c);
  expectClose("three in parallel", threeParallel.totalCapacitanceProperty.value, 3 * c);
  expectClose("combination 1", combination1.totalCapacitanceProperty.value, 1.5 * c);
  expectClose("combination 2", combination2.totalCapacitanceProperty.value, (2 / 3) * c);
});
