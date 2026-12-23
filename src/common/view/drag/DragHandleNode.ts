import { DRAG_HANDLE_NODE_SETTINGS } from "../../../CapacitorLabConstants.js";
/**
 * DragHandleNode.ts
 *
 * The pieces every drag handle is built from: a dashed line marking what is being
 * measured, a double-headed arrow to grab, and a label reading the current value.
 *
 * Ported from `drag/DragHandleArrowNode.java`, `DragHandleLineNode.java` and
 * `DragHandleValueNode.java`.
 */

import { DerivedProperty, Property, type TProperty, type TReadOnlyProperty } from "scenerystack/axon";
import { type Range, toFixed } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { Orientation, type PickRequired } from "scenerystack/phet-core";
import { StringUtils } from "scenerystack/phetcommon";
import { Node, type NodeOptions, Path, RichText, Text } from "scenerystack/scenery";
import { ArrowNode, PhetFont } from "scenerystack/scenery-phet";
import { AccessibleSlider, type AccessibleSliderOptions } from "scenerystack/sun";
import CapacitorLabColors from "../../../CapacitorLabColors.js";
import { DRAG_HANDLE_ARROW_LENGTH } from "../../../CapacitorLabConstants.js";
import { StringManager } from "../../../i18n/StringManager.js";

const LABEL_FONT = new PhetFont({ size: DRAG_HANDLE_NODE_SETTINGS.LABEL_FONT_SIZE, weight: "bold" });
const VALUE_FONT = new PhetFont(DRAG_HANDLE_NODE_SETTINGS.VALUE_FONT_SIZE);

/** How far an arrow's touch and mouse areas extend past its drawn edge. */
const ARROW_TOUCH_DILATION: number = DRAG_HANDLE_NODE_SETTINGS.ARROW_TOUCH_DILATION;
const ARROW_MOUSE_DILATION: number = DRAG_HANDLE_NODE_SETTINGS.ARROW_MOUSE_DILATION;

export type DragHandleArrowNodeOptions = {
  /** What the handle adjusts. The Property it writes, in model units. */
  valueProperty: TProperty<number>;
  range: Range;

  /** Converts the model value to the one that is displayed and spoken. */
  toDisplayValue: (value: number) => number;

  /** Spoken unit. */
  unitsProperty: TReadOnlyProperty<string>;

  ariaOrientation?: Orientation;
} & PickRequired<NodeOptions, "accessibleName">;

const AccessibleSliderNode = AccessibleSlider(Node, 0);

/**
 * The grabbable arrow. Its head and tail are proportional to its length so the
 * three handles look like one family at their different sizes.
 *
 * To the keyboard and to assistive technology it is a slider: Right and Up
 * increase the value whichever way the handle itself moves on screen, Shift makes
 * the steps finer, Page Up/Down makes them coarser, and Home/End go to the ends.
 * Pointer dragging follows the handle, so each owner adds its own DragListener.
 */
export class DragHandleArrowNode extends AccessibleSliderNode {
  public constructor(options: DragHandleArrowNodeOptions) {
    const patternProperty = StringManager.getInstance().getPatternStrings().valueUnitsStringProperty;

    const superOptions: AccessibleSliderOptions & NodeOptions = {
      valueProperty: options.valueProperty,
      enabledRangeProperty: new Property(options.range),
      ariaOrientation: options.ariaOrientation ?? Orientation.HORIZONTAL,
      pdomMapPDOMValue: options.toDisplayValue,
      pdomCreateAriaValueText: (displayValue: number | null) =>
        StringUtils.fillIn(patternProperty.value, {
          value: toFixed(displayValue ?? 0, 1),
          units: options.unitsProperty.value,
        }),
      pdomDependencies: [patternProperty, options.unitsProperty],
      accessibleName: options.accessibleName,
      cursor: "pointer",
    };
    super(superOptions);

    const length = DRAG_HANDLE_ARROW_LENGTH;
    this.addChild(
      new ArrowNode(0, 0, length, 0, {
        doubleHead: true,
        headHeight: length / DRAG_HANDLE_NODE_SETTINGS.ARROW_HEAD_HEIGHT_FACTOR,
        headWidth: length / 2,
        tailWidth: length / DRAG_HANDLE_NODE_SETTINGS.ARROW_TAIL_WIDTH_FACTOR,
        fill: CapacitorLabColors.dragHandleColorProperty,
        stroke: CapacitorLabColors.boxStrokeColorProperty,
        lineWidth: 1,
      }),
    );

    // The arrow is thin; a larger target makes it grabbable on touch screens.
    this.touchArea = this.localBounds.dilated(ARROW_TOUCH_DILATION);
    this.mouseArea = this.localBounds.dilated(ARROW_MOUSE_DILATION);
  }
}

/** The dashed line showing the extent the arrow adjusts. */
export function createDragHandleLine(length: number): Path {
  return new Path(Shape.lineSegment(0, 0, length, 0), {
    stroke: CapacitorLabColors.textColorProperty,
    lineWidth: DRAG_HANDLE_NODE_SETTINGS.CREATE_DRAG_HANDLE_LINE_LINE_WIDTH,
    lineDash: [
      DRAG_HANDLE_NODE_SETTINGS.CREATE_DRAG_HANDLE_LINE_LINE_DASH_DASH,
      DRAG_HANDLE_NODE_SETTINGS.CREATE_DRAG_HANDLE_LINE_LINE_DASH_DASH,
    ],
  });
}

/**
 * A bold label over the current value and its unit, e.g. "Separation" / "10.0 mm".
 * Both are Properties, so the readout follows the model and the locale.
 */
export class DragHandleValueNode extends Node {
  public constructor(
    labelProperty: TReadOnlyProperty<string>,
    valueProperty: TReadOnlyProperty<number>,
    unitsProperty: TReadOnlyProperty<string>,
  ) {
    super();

    const label = new Text(labelProperty, { font: LABEL_FONT, fill: CapacitorLabColors.textColorProperty });
    const value = new RichText(
      new DerivedProperty(
        [valueProperty, unitsProperty],
        (v: number, units: string) => `${StringUtils.toFixedLTR(v, 1)} ${units}`,
      ),
      { font: VALUE_FONT, fill: CapacitorLabColors.textColorProperty },
    );

    this.addChild(label);
    this.addChild(value);
    value.left = label.left;
    value.top = label.bottom + 1;
  }
}
