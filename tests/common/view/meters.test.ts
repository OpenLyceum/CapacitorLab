/** The meters' faces: arrow lengths and signs, automatic scales, text placement. */

import { Property } from "scenerystack/axon";
import { Node, RichText, Text } from "scenerystack/scenery";
import { ArrowNode, NumberControl } from "scenerystack/scenery-phet";
import { describe, expect, it } from "vitest";
import {
  DielectricChargeView,
  type DielectricChargeViewValue,
} from "../../../src/common/model/DielectricChargeView.js";
import { DielectricPropertiesControlPanel } from "../../../src/common/view/controls/DielectricPropertiesControlPanel.js";
import { createStoredEnergyMeterNode } from "../../../src/common/view/meters/BarMeterNode.js";
import { EFieldDetectorNode } from "../../../src/common/view/meters/EFieldDetectorNode.js";
import { getFullScaleEField } from "../../../src/common/view/meters/eFieldArrowScale.js";
import { DielectricModel } from "../../../src/dielectric/model/DielectricModel.js";
import { StringManager } from "../../../src/i18n/StringManager.js";
import { IntroductionModel } from "../../../src/introduction/model/IntroductionModel.js";

/** Text with its directional marks and typographic minus signs taken out. */
function plain(text: string): string {
  return text.replace(/[\u202a-\u202e]/g, "").replace(/\u2212/g, "-");
}

function descendants(node: Node): Node[] {
  return [node, ...node.children.flatMap(descendants)];
}

function texts(node: Node): string[] {
  return descendants(node)
    .filter((child): child is Text => child instanceof Text)
    .map((text) => plain(text.string));
}

describe("getFullScaleEField", () => {
  it.each([
    [0, 150],
    [150, 150],
    [160, 200],
    [300, 300],
    [750, 750],
    [760, 1000],
    [1000, 1000],
    [1001, 1500],
    [6000, 7500],
    [30001, 50000],
  ])("covers %d V/m with %d V/m", (field, fullScale) => {
    expect(getFullScaleEField(field)).toBe(fullScale);
  });
});

describe("EFieldDetectorNode", () => {
  function createWithSlabInserted() {
    const model = new DielectricModel();
    model.circuit.battery.voltageProperty.value = 1.5;
    model.circuit.capacitor.dielectricOffsetProperty.value = 0;
    const node = new EFieldDetectorNode(model.eFieldDetector, model.modelViewTransform, { simplified: false });
    model.eFieldDetector.visibleProperty.value = true;
    return { model, node };
  }

  it("draws the three arrows to one scale, so that Plate and Dielectric add up to Sum", () => {
    const { node } = createWithSlabInserted();
    const lengths = descendants(node)
      .filter((child): child is ArrowNode => child instanceof ArrowNode)
      .map((arrow) => arrow.tipY - arrow.tailY);

    const [plate = 0, dielectric = 0, sum = 0] = lengths;
    expect(lengths).toHaveLength(3);
    expect(dielectric).toBeLessThan(0);
    expect(sum).toBeGreaterThan(0);
    expect(plate + dielectric).toBeCloseTo(sum, 9);
    expect(plate / sum).toBeCloseTo(5, 9);
    expect(texts(node)).toEqual(expect.arrayContaining(["750 V/m", "-600 V/m", "150 V/m"]));
  });

  it("keeps every arrow inside the body at any field", () => {
    const { model, node } = createWithSlabInserted();
    const { circuit } = model;
    circuit.batteryConnectedProperty.value = false;
    const body = node.children.find((child) => child.children.length > 3);
    if (body === undefined) {
      throw new Error("expected a detector body");
    }
    for (const charge of [-5e-12, -1e-13, 0, 1e-13, 5e-12]) {
      circuit.disconnectedPlateChargeProperty.value = charge;
      for (const arrow of descendants(body).filter((child) => child instanceof ArrowNode && child.visible)) {
        const bounds = body.globalToLocalBounds(arrow.globalBounds);
        expect(bounds.minY).toBeGreaterThan(20);
        expect(bounds.maxY).toBeLessThan(140);
      }
    }
  });

  it("speaks only the vectors it draws", () => {
    const { model, node } = createWithSlabInserted();
    const spoken = () => plain(String(node.children.find((child) => child.ariaRole === "status")?.innerContent));
    expect(spoken()).toBe("Plate 750 V/m. Dielectric -600 V/m. Sum 150 V/m");
    model.eFieldDetector.plateVectorVisibleProperty.value = false;
    expect(spoken()).toBe("Dielectric -600 V/m. Sum 150 V/m");

    const introduction = new IntroductionModel();
    introduction.circuit.battery.voltageProperty.value = 1.5;
    introduction.eFieldDetector.visibleProperty.value = true;
    const simplified = new EFieldDetectorNode(introduction.eFieldDetector, introduction.modelViewTransform, {
      simplified: true,
    });
    expect(plain(String(simplified.children.find((child) => child.ariaRole === "status")?.innerContent))).toBe(
      "Sum 150 V/m",
    );
  });
});

describe("BarMeterNode", () => {
  it("picks its scale from the first non-zero reading and follows larger ones", () => {
    const model = new IntroductionModel();
    const { circuit, storedEnergyMeter } = model;
    const node = createStoredEnergyMeterNode(
      storedEnergyMeter,
      model.modelViewTransform,
      StringManager.getInstance().getMeterStrings().storedEnergyStringProperty,
      -13,
    );
    const readout = () =>
      descendants(node)
        .filter((child): child is RichText => child instanceof RichText)
        .map((text) => plain(text.string))
        .find((text) => text.includes("J"));
    circuit.batteryConnectedProperty.value = false;
    storedEnergyMeter.visibleProperty.value = true;
    expect(readout()).toBe("0.00 × 10<sup>-13</sup> J");

    circuit.disconnectedPlateChargeProperty.value = 2e-13;
    expect(readout()).toBe("0.23 × 10<sup>-12</sup> J");
    circuit.disconnectedPlateChargeProperty.value = 5.3e-12;
    expect(readout()).toBe("0.16 × 10<sup>-9</sup> J");

    // Coming back down leaves the scale alone, so the bar shows the fall.
    circuit.disconnectedPlateChargeProperty.value = 2.65e-12;
    expect(readout()).toBe("0.04 × 10<sup>-9</sup> J");

    model.reset();
    node.reset();
    expect(readout()).toBe("0.00 × 10<sup>-13</sup> J");
  });
});

describe("DielectricPropertiesControlPanel", () => {
  it("shows the selected material's constant and keeps the custom one", () => {
    const model = new DielectricModel();
    const { capacitor } = model.circuit;
    const [custom, ...others] = model.materials;
    if (custom === undefined) {
      throw new Error("expected a custom material");
    }
    const panel = new DielectricPropertiesControlPanel(
      capacitor,
      model.materials,
      new Property<DielectricChargeViewValue>(DielectricChargeView.NONE),
      new Node(),
    );
    const control = descendants(panel).find((child): child is NumberControl => child instanceof NumberControl);
    if (control === undefined) {
      throw new Error("expected a dielectric constant control");
    }
    custom.dielectricConstantProperty.value = 3;

    expect(texts(control)).toContain("3.0");
    for (const material of others) {
      capacitor.dielectricMaterialProperty.value = material;
      expect(texts(control)).toContain(material.dielectricConstantProperty.value.toFixed(1));
      expect(control.enabled).toBe(false);
    }
    capacitor.dielectricMaterialProperty.value = custom;
    expect(texts(control)).toContain("3.0");
    expect(custom.dielectricConstantProperty.value).toBe(3);
    expect(control.enabled).toBe(true);
  });
});
