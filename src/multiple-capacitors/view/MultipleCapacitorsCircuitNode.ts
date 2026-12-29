import { MULTIPLE_CAPACITORS_CIRCUIT_NODE_SETTINGS, PLAY_AREA_DESIGN_SIZE } from "../../CapacitorLabConstants.js";
/**
 * MultipleCapacitorsCircuitNode.ts
 *
 * One of the seven circuits: a battery, its wires, and its capacitors, each
 * labelled C₁…Cₙ with its own capacitance slider.
 *
 * The dielectric is hidden here — every capacitor on this screen has air between
 * its plates, and the screen is about combination rather than materials.
 *
 * Ported from `view/MultipleCapacitorsCircuitNode.java`.
 */

import type { TReadOnlyProperty } from "scenerystack/axon";
import { PatternStringProperty, Property } from "scenerystack/axon";
import { Bounds2 } from "scenerystack/dot";
import { Node, RichText } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import CapacitorLabColors from "../../CapacitorLabColors.js";
import type { CLModelViewTransform3D } from "../../common/model/CLModelViewTransform3D.js";
import type { Circuit } from "../../common/model/circuit/Circuit.js";
import { DielectricChargeView } from "../../common/model/DielectricChargeView.js";
import type { Wire } from "../../common/model/wire/Wire.js";
import { BatteryNode } from "../../common/view/BatteryNode.js";
import { CapacitorNode } from "../../common/view/CapacitorNode.js";
import { CurrentIndicatorNode } from "../../common/view/CurrentIndicatorNode.js";
import { CapacitanceControlNode } from "../../common/view/controls/CapacitanceControlNode.js";
import { WireNode } from "../../common/view/WireNode.js";
import { StringManager } from "../../i18n/StringManager.js";

const LABEL_FONT = new PhetFont(MULTIPLE_CAPACITORS_CIRCUIT_NODE_SETTINGS.LABEL_FONT_SIZE);

/** Gap between a capacitor and its label or capacitance control. */
const LABEL_SPACING: number = MULTIPLE_CAPACITORS_CIRCUIT_NODE_SETTINGS.LABEL_SPACING;

/** This screen never draws dielectric charges, so the view is fixed. */
const NoDielectricChargesProperty = new Property(DielectricChargeView.NONE);

export class MultipleCapacitorsCircuitNode extends Node {
  private readonly currentIndicators: readonly CurrentIndicatorNode[];

  public constructor(
    circuit: Circuit,
    modelViewTransform: CLModelViewTransform3D,
    plateChargesVisibleProperty: TReadOnlyProperty<boolean>,
    eFieldVisibleProperty: TReadOnlyProperty<boolean>,
    currentIndicatorVisibleProperty: TReadOnlyProperty<boolean>,
  ) {
    super();

    const capacitorPattern = StringManager.getInstance().getPatternStrings().capacitorSubscriptStringProperty;

    // Wires first, so the components sit on top of them.
    const wireNodes = new Map(circuit.wires.map((wire) => [wire, new WireNode(wire)]));
    for (const wireNode of wireNodes.values()) {
      this.addChild(wireNode);
    }

    const batteryNode = new BatteryNode(circuit.battery);
    batteryNode.translation = modelViewTransform.modelToViewPosition(circuit.battery.position);
    this.addChild(batteryNode);

    circuit.capacitors.forEach((capacitor, index) => {
      const capacitorNode = new CapacitorNode(
        capacitor,
        modelViewTransform,
        plateChargesVisibleProperty,
        eFieldVisibleProperty,
        NoDielectricChargesProperty,
        { dielectricVisible: false },
      );
      capacitorNode.translation = modelViewTransform.modelToViewPosition(capacitor.position);
      this.addChild(capacitorNode);

      // Numbered from 1, as the circuit diagrams in the design document are.
      const number = index + 1;
      const label = new RichText(new PatternStringProperty(capacitorPattern, { number: number }), {
        font: LABEL_FONT,
        fill: CapacitorLabColors.textColorProperty,
      });
      this.addChild(label);
      // What is drawn, leaving out the hidden slab beside the plates.
      const capacitorBounds = capacitorNode.visibleBounds;
      label.right = capacitorBounds.minX - LABEL_SPACING;
      label.centerY = capacitorBounds.centerY;

      // To the right of the plates: the left side holds the label and, for C₁,
      // the battery, so a control there would cover them.
      const capacitanceControl = new CapacitanceControlNode(capacitor, number);
      this.addChild(capacitanceControl);
      capacitanceControl.left = capacitorBounds.maxX + LABEL_SPACING;
      capacitanceControl.centerY = capacitorBounds.centerY;
    });

    // One pair of arrows for the whole circuit, on the wires that leave the
    // battery's two terminals.
    const topIndicator = new CurrentIndicatorNode(circuit, 0, currentIndicatorVisibleProperty);
    const bottomIndicator = new CurrentIndicatorNode(circuit, Math.PI, currentIndicatorVisibleProperty);
    this.currentIndicators = [topIndicator, bottomIndicator];
    this.addChild(topIndicator);
    this.addChild(bottomIndicator);

    // Centred on each wire's horizontal run, half the wire's thickness in from its
    // outer edge.
    const wireBounds = (wire: Wire): Bounds2 => wireNodes.get(wire)?.bounds ?? Bounds2.NOTHING;
    const halfThickness = (wire: Wire): number => modelViewTransform.modelToViewDeltaXYZ(wire.thickness, 0, 0).x / 2;
    const topWireBounds = wireBounds(circuit.topWire);
    topIndicator.centerX = topWireBounds.centerX;
    topIndicator.centerY = topWireBounds.minY + halfThickness(circuit.topWire);
    const bottomWireBounds = wireBounds(circuit.bottomWire);
    bottomIndicator.centerX = bottomWireBounds.centerX;
    bottomIndicator.centerY = bottomWireBounds.maxY - halfThickness(circuit.bottomWire);
    // The tallest network's bottom wire runs so low that the arrowhead would be cut off.
    bottomIndicator.bottom = Math.min(bottomIndicator.bottom, PLAY_AREA_DESIGN_SIZE.height);
  }

  /** Fades the current arrows. Driven from the screen view's step. */
  public step(dt: number): void {
    for (const indicator of this.currentIndicators) {
      indicator.step(dt);
    }
  }
}
