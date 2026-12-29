/**
 * Everything the user can operate has to be on screen. Text has no real width
 * under happy-dom, so this checks placement, not how long a translation runs.
 */

import { BooleanProperty } from "scenerystack/axon";
import { Bounds2, Vector3 } from "scenerystack/dot";
import type { Node } from "scenerystack/scenery";
import type { ScreenView } from "scenerystack/sim";
import { Tandem } from "scenerystack/tandem";
import { describe, expect, it } from "vitest";
import type { CapacitorLabModel } from "../../../src/common/model/CapacitorLabModel.js";
import { CapacitorNode } from "../../../src/common/view/CapacitorNode.js";
import { CurrentIndicatorNode } from "../../../src/common/view/CurrentIndicatorNode.js";
import { CapacitanceControlNode } from "../../../src/common/view/controls/CapacitanceControlNode.js";
import { DielectricModel } from "../../../src/dielectric/model/DielectricModel.js";
import { DielectricScreenView } from "../../../src/dielectric/view/DielectricScreenView.js";
import { IntroductionModel } from "../../../src/introduction/model/IntroductionModel.js";
import { IntroductionScreenView } from "../../../src/introduction/view/IntroductionScreenView.js";
import { MultipleCapacitorsModel } from "../../../src/multiple-capacitors/model/MultipleCapacitorsModel.js";
import { MultipleCapacitorsScreenView } from "../../../src/multiple-capacitors/view/MultipleCapacitorsScreenView.js";

const options = { tandem: Tandem.OPT_OUT };

function visibleDescendants(node: Node): Node[] {
  return node.visible ? [node, ...node.children.flatMap(visibleDescendants)] : [];
}

/** What sticks out of the screen, by name. */
function offScreen(view: ScreenView, nodes: Node[]): string[] {
  const area = view.layoutBounds.dilated(0.5);
  return nodes
    .map((node) => ({ node, bounds: view.globalToLocalBounds(node.globalBounds) }))
    .filter(({ bounds }) => !(bounds.isEmpty() || area.containsBounds(bounds)))
    .map(({ node, bounds }) => `${node.constructor.name} ${node.accessibleName} ${bounds}`);
}

function controls(view: ScreenView): Node[] {
  return visibleDescendants(view).filter((node) => node.focusable);
}

function showAllMeters(model: CapacitorLabModel): void {
  for (const meter of [
    model.capacitanceMeter,
    model.plateChargeMeter,
    model.storedEnergyMeter,
    model.voltmeter,
    model.eFieldDetector,
  ]) {
    meter.visibleProperty.value = true;
  }
}

const arrowsVisibleProperty = new BooleanProperty(true);

describe("controls stay on screen", () => {
  it.each([
    [
      "Introduction",
      () => new IntroductionModel(),
      (model: IntroductionModel) => new IntroductionScreenView(model, arrowsVisibleProperty, options),
    ],
    [
      "Dielectric",
      () => new DielectricModel(),
      (model: DielectricModel) => new DielectricScreenView(model, arrowsVisibleProperty, options),
    ],
  ] as const)("on %s, with the battery in or out", (_name, createModel, createView) => {
    const model = createModel();
    const view = createView(model as never);
    showAllMeters(model);
    expect(controls(view).length).toBeGreaterThan(15);
    for (const connected of [true, false]) {
      model.circuit.batteryConnectedProperty.value = connected;
      expect(offScreen(view, controls(view))).toEqual([]);
    }
  });

  it("on Multiple Capacitors, in all seven circuits, current arrows included", () => {
    const model = new MultipleCapacitorsModel();
    const view = new MultipleCapacitorsScreenView(model, arrowsVisibleProperty, options);
    showAllMeters(model);
    for (const circuit of model.circuits) {
      model.currentCircuitProperty.value = circuit;
      const arrows = visibleDescendants(view).filter((node) => node instanceof CurrentIndicatorNode);
      expect(arrows).toHaveLength(2);
      expect(offScreen(view, [...controls(view), ...arrows])).toEqual([]);

      const all = visibleDescendants(view);
      const capacitors = all.filter((node) => node instanceof CapacitorNode);
      const sliders = all.filter((node) => node instanceof CapacitanceControlNode);
      expect(sliders).toHaveLength(circuit.capacitors.length);
      const covering = sliders.filter((slider) =>
        capacitors.some((node) =>
          node.localToGlobalBounds(node.visibleLocalBounds).intersectsBounds(slider.globalBounds),
        ),
      );
      expect(covering).toEqual([]);
    }
  });

  it("when a meter is dragged as far as it will go", () => {
    const model = new IntroductionModel();
    const view = new IntroductionScreenView(model, arrowsVisibleProperty, options);
    showAllMeters(model);
    const design = model.modelViewTransform.modelToViewBounds(model.worldBounds.value);
    expect(design).toBeInstanceOf(Bounds2);
    for (const target of [new Vector3(1, 1, 0), new Vector3(-1, -1, 0)]) {
      for (const property of [
        model.voltmeter.bodyPositionProperty,
        model.eFieldDetector.bodyPositionProperty,
        model.storedEnergyMeter.positionProperty,
      ]) {
        property.value = target;
      }
      expect(offScreen(view, controls(view))).toEqual([]);
    }
  });
});

describe("current arrows preference", () => {
  it("hides the arrows on every screen and shows them again", () => {
    const visibleProperty = new BooleanProperty(true);
    const views = [
      new IntroductionScreenView(new IntroductionModel(), visibleProperty, options),
      new DielectricScreenView(new DielectricModel(), visibleProperty, options),
      new MultipleCapacitorsScreenView(new MultipleCapacitorsModel(), visibleProperty, options),
    ];
    const drawnArrows = () =>
      views.map(
        (view) =>
          visibleDescendants(view).filter(
            (node) => node instanceof CurrentIndicatorNode && node.children.some((child) => child.visible),
          ).length,
      );
    expect(drawnArrows()).toEqual([2, 2, 2]);
    visibleProperty.value = false;
    expect(drawnArrows()).toEqual([0, 0, 0]);
    visibleProperty.value = true;
    expect(drawnArrows()).toEqual([2, 2, 2]);
  });
});
