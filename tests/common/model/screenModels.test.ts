/**
 * The three screen models: what each screen fixes about the shared machinery,
 * and the cross-circuit synchronization the Multiple Capacitors screen relies on.
 */

import { Bounds2, Vector3 } from "scenerystack/dot";
import { describe, expect, it } from "vitest";
import { CAPACITANCE_RANGE, WORLD_DRAG_MARGIN } from "../../../src/CapacitorLabConstants.js";
import { WorldBounds } from "../../../src/common/model/WorldBounds.js";
import { WorldPositionProperty } from "../../../src/common/model/WorldPositionProperty.js";
import { DielectricModel } from "../../../src/dielectric/model/DielectricModel.js";
import { IntroductionModel } from "../../../src/introduction/model/IntroductionModel.js";
import { MultipleCapacitorsModel } from "../../../src/multiple-capacitors/model/MultipleCapacitorsModel.js";

describe("IntroductionModel", () => {
  it("keeps the dielectric entirely outside the plates", () => {
    const model = new IntroductionModel();

    expect(model.circuit.capacitor.dielectricContactAreaProperty.value).toBe(0);
    expect(model.circuit.capacitor.airContactAreaProperty.value).toBeCloseTo(
      model.circuit.capacitor.plateAreaProperty.value,
      12,
    );
  });

  it("offers no material to choose from, so the gap is always air", () => {
    const model = new IntroductionModel();

    expect(model.materials).toHaveLength(1);
    expect(model.circuit.capacitor.dielectricConstantProperty.value).toBe(1);
  });

  it("shows only the sum vector on its E-field detector", () => {
    const model = new IntroductionModel();

    expect(model.eFieldDetector.sumVectorVisibleProperty.value).toBe(true);
    expect(model.eFieldDetector.plateVectorVisibleProperty.value).toBe(false);
    expect(model.eFieldDetector.dielectricVectorVisibleProperty.value).toBe(false);
  });
});

describe("WorldBounds", () => {
  it("preserves initial positions until the view supplies bounds", () => {
    const bounds = new WorldBounds();
    const initial = new Vector3(0.04, 0.03, 0);
    const position = new WorldPositionProperty(bounds, initial);

    expect(position.value).toEqual(initial);
    bounds.value = new Bounds2(0, 0, 0.1, 0.1);
    expect(position.value).toEqual(initial);

    position.dispose();
    bounds.dispose();
  });

  it("clamps a position however it is written", () => {
    const bounds = new WorldBounds();
    bounds.value = new Bounds2(0, 0, 0.1, 0.05);
    const position = new WorldPositionProperty(bounds, new Vector3(0.04, 0.03, 0));

    position.value = new Vector3(1, -1, 0);
    expect(position.value).toEqual(new Vector3(0.1 - WORLD_DRAG_MARGIN, WORLD_DRAG_MARGIN, 0));
    position.set(new Vector3(-1, 1, 0));
    expect(position.value).toEqual(new Vector3(WORLD_DRAG_MARGIN, 0.05 - WORLD_DRAG_MARGIN, 0));
  });

  it("pulls a position back in when the bounds shrink", () => {
    const bounds = new WorldBounds();
    bounds.value = new Bounds2(0, 0, 0.1, 0.1);
    const position = new WorldPositionProperty(bounds, new Vector3(0.09, 0.09, 0));

    bounds.value = new Bounds2(0, 0, 0.05, 0.05);
    expect(position.value).toEqual(new Vector3(0.05 - WORLD_DRAG_MARGIN, 0.05 - WORLD_DRAG_MARGIN, 0));
  });

  it("keeps the whole of an object inside once its size is known", () => {
    const bounds = new WorldBounds();
    bounds.value = new Bounds2(0, 0, 0.1, 0.1);
    const position = new WorldPositionProperty(bounds, new Vector3(0.09, 0.09, 0));

    position.confineObject(() => new Bounds2(-0.01, 0, 0.02, 0.03));
    expect(position.value.x).toBeCloseTo(0.08, 12);
    expect(position.value.y).toBeCloseTo(0.07, 12);
    position.value = new Vector3(0, 0, 0);
    expect(position.value.x).toBeCloseTo(0.01, 12);
  });
});

describe("DielectricModel", () => {
  it("offers the custom material plus teflon, paper and glass", () => {
    const model = new DielectricModel();
    const constants = model.materials.map((material) => material.dielectricConstantProperty.value);

    expect(model.materials).toHaveLength(4);
    expect(constants).toEqual([5, 2.1, 3.5, 4.7]);
  });

  it("starts with the slab withdrawn, since the default offset equals the plate width", () => {
    const model = new DielectricModel();
    const capacitor = model.circuit.capacitor;

    expect(capacitor.dielectricOffsetProperty.value).toBe(capacitor.getPlateWidth());
    expect(capacitor.dielectricContactAreaProperty.value).toBe(0);
  });

  it("splits the plate between air and dielectric as the slab slides in", () => {
    const model = new DielectricModel();
    const capacitor = model.circuit.capacitor;

    capacitor.dielectricOffsetProperty.value = capacitor.getPlateWidth() / 2;

    expect(capacitor.dielectricContactAreaProperty.value).toBeGreaterThan(0);
    expect(capacitor.airContactAreaProperty.value).toBeGreaterThan(0);
  });

  it("shows all three vectors on its E-field detector", () => {
    const model = new DielectricModel();

    expect(model.eFieldDetector.plateVectorVisibleProperty.value).toBe(true);
    expect(model.eFieldDetector.dielectricVectorVisibleProperty.value).toBe(true);
  });
});

describe("MultipleCapacitorsModel", () => {
  it("offers all seven circuits, starting on the single capacitor", () => {
    const model = new MultipleCapacitorsModel();

    expect(model.circuits).toHaveLength(7);
    expect(model.currentCircuitProperty.value).toBe(model.circuits[0]);
  });

  it("starts every capacitor at the bottom of the capacitance range", () => {
    const model = new MultipleCapacitorsModel();

    for (const circuit of model.circuits) {
      for (const capacitor of circuit.capacitors) {
        expect(capacitor.totalCapacitanceProperty.value).toBeCloseTo(CAPACITANCE_RANGE.min, 20);
      }
    }
  });

  it("lets a capacitor's capacitance be set independently, by moving its plates", () => {
    const model = new MultipleCapacitorsModel();
    const [capacitor, other] = model.circuits[4]?.capacitors ?? [];
    if (capacitor === undefined || other === undefined) {
      throw new Error("expected three capacitors in parallel");
    }

    capacitor.setTotalCapacitance(CAPACITANCE_RANGE.max);

    expect(capacitor.totalCapacitanceProperty.value).toBeCloseTo(CAPACITANCE_RANGE.max, 20);
    expect(other.totalCapacitanceProperty.value).toBeCloseTo(CAPACITANCE_RANGE.min, 20);
  });

  it("keeps one battery voltage across all seven circuits", () => {
    const model = new MultipleCapacitorsModel();
    const [first] = model.circuits;

    first?.battery.voltageProperty.set(1.5);

    for (const circuit of model.circuits) {
      expect(circuit.battery.voltageProperty.value).toBe(1.5);
    }
  });

  it("re-points the bar meters when the circuit changes", () => {
    const model = new MultipleCapacitorsModel();
    const singleCapacitance = model.capacitanceMeter.valueProperty.value;

    // Three in parallel triples the total capacitance.
    const threeInParallel = model.circuits[4];
    if (threeInParallel === undefined) {
      throw new Error("expected seven circuits");
    }
    model.currentCircuitProperty.value = threeInParallel;

    expect(model.capacitanceMeter.valueProperty.value).toBeCloseTo(3 * singleCapacitance, 20);
  });

  it("keeps inactive circuit charge baselines current", () => {
    const model = new MultipleCapacitorsModel();
    const [first, second] = model.circuits;
    if (first === undefined || second === undefined) {
      throw new Error("expected seven circuits");
    }

    model.step(1 / 60);
    model.currentCircuitProperty.value = second;
    second.battery.voltageProperty.set(1.5);
    model.step(1 / 60);
    model.step(1 / 60);
    model.currentCircuitProperty.value = first;
    model.step(1 / 60);

    expect(first.currentAmplitudeProperty.value).toBe(0);
  });
});
