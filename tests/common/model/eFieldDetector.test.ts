/**
 * What the E-field detector and the voltmeter read, probe by probe, since a wrong
 * region test shows up only as a plausible-looking zero.
 */

import { Vector3 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { PLATE_WIDTH_RANGE } from "../../../src/CapacitorLabConstants.js";
import { DielectricModel } from "../../../src/dielectric/model/DielectricModel.js";
import { IntroductionModel } from "../../../src/introduction/model/IntroductionModel.js";
import { MultipleCapacitorsModel } from "../../../src/multiple-capacitors/model/MultipleCapacitorsModel.js";

const VOLTAGE = 1.5;
const WIDTH = PLATE_WIDTH_RANGE.defaultValue;

describe("E-field detector", () => {
  it("reads the field of an air gap as soon as it is brought out", () => {
    const model = new IntroductionModel();
    model.circuit.battery.voltageProperty.value = VOLTAGE;
    model.eFieldDetector.visibleProperty.value = true;

    // 1.5 V across 10 mm
    expect(model.eFieldDetector.sumVectorProperty.value).toBeCloseTo(150, 9);
  });

  // Two points on the gap's front face, a quarter of the width either side of its
  // middle. The slab leaves to the right, so the left one is the first to face air.
  it.each([
    { offset: 0, left: "dielectric", right: "dielectric" },
    { offset: WIDTH / 2, left: "air", right: "dielectric" },
    { offset: 0.99 * WIDTH, left: "air", right: "air" },
    { offset: WIDTH, left: "air", right: "air" },
    { offset: 2 * WIDTH, left: "air", right: "air" },
  ])("tells air from dielectric with the slab withdrawn by $offset m", ({ offset, left, right }) => {
    const model = new DielectricModel();
    const { capacitor } = model.circuit;
    const detector = model.eFieldDetector;
    model.circuit.battery.voltageProperty.value = VOLTAGE;
    capacitor.dielectricOffsetProperty.value = offset;

    for (const [side, material] of [
      [-1, left],
      [1, right],
    ] as const) {
      detector.probePositionProperty.value = capacitor.position.plusXYZ((side * WIDTH) / 4, 0.002, -WIDTH / 2);

      // The custom material has a relative permittivity of 5.
      expect(detector.sumVectorProperty.value).toBeCloseTo(150, 9);
      expect(detector.plateVectorProperty.value).toBeCloseTo(material === "air" ? 150 : 750, 9);
      expect(detector.dielectricVectorProperty.value).toBeCloseTo(material === "air" ? 0 : 600, 9);
    }
  });

  it("reads zero outside the gap and over the top plate", () => {
    const model = new IntroductionModel();
    const { capacitor } = model.circuit;
    model.circuit.battery.voltageProperty.value = VOLTAGE;

    for (const position of [capacitor.position.plusXYZ(2 * WIDTH, 0, 0), capacitor.getTopPlateCenter()]) {
      model.eFieldDetector.probePositionProperty.value = position;
      expect(model.eFieldDetector.sumVectorProperty.value).toBe(0);
    }
  });

  it("reads every capacitor of every network", () => {
    const model = new MultipleCapacitorsModel();
    for (const circuit of model.circuits) {
      model.currentCircuitProperty.value = circuit;
      circuit.battery.voltageProperty.set(VOLTAGE);
      for (const capacitor of circuit.capacitors) {
        model.eFieldDetector.probePositionProperty.value = capacitor.position.plusXYZ(0, 0.002, -0.00375);
        expect(model.eFieldDetector.sumVectorProperty.value).toBeCloseTo(
          capacitor.plateVoltageProperty.value / capacitor.plateSeparationProperty.value,
          9,
        );
        expect(model.eFieldDetector.sumVectorProperty.value).toBeGreaterThan(0);
      }
    }
  });
});

describe("Voltmeter", () => {
  it("reads the plate voltage across a capacitor, zero when shorted, and nothing in mid-air", () => {
    const model = new IntroductionModel();
    const { voltmeter, circuit } = model;
    const { capacitor } = circuit;
    circuit.battery.voltageProperty.value = VOLTAGE;
    const front = -WIDTH / 2;
    const half = capacitor.plateSeparationProperty.value / 2;

    voltmeter.positiveProbePositionProperty.value = capacitor.position.plusXYZ(0.001, -half, front);
    voltmeter.negativeProbePositionProperty.value = capacitor.position.plusXYZ(0.001, half + 0.0002, front);
    expect(voltmeter.valueProperty.value).toBeCloseTo(VOLTAGE, 9);

    voltmeter.negativeProbePositionProperty.value = voltmeter.positiveProbePositionProperty.value;
    expect(voltmeter.valueProperty.value).toBe(0);

    voltmeter.negativeProbePositionProperty.value = new Vector3(0.06, 0.05, 0);
    expect(voltmeter.valueProperty.value).toBeNaN();
  });
});
