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

import { DerivedProperty, Multilink, type TReadOnlyProperty } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { Shape } from "scenerystack/kite";
import { StringUtils } from "scenerystack/phetcommon";
import { Node, Path, RichText, Text } from "scenerystack/scenery";
import { ArrowNode, PhetFont } from "scenerystack/scenery-phet";
import CapacitorLabColors from "../../../CapacitorLabColors.js";
import { DRAG_HANDLE_ARROW_LENGTH } from "../../../CapacitorLabConstants.js";
import { StringManager } from "../../../i18n/StringManager.js";

const LABEL_FONT = new PhetFont({ size: DRAG_HANDLE_NODE_SETTINGS.LABEL_FONT_SIZE, weight: "bold" });
const VALUE_FONT = new PhetFont(DRAG_HANDLE_NODE_SETTINGS.VALUE_FONT_SIZE);

/** How far an arrow's touch and mouse areas extend past its drawn edge. */
const ARROW_TOUCH_DILATION: number = DRAG_HANDLE_NODE_SETTINGS.ARROW_TOUCH_DILATION;
const ARROW_MOUSE_DILATION: number = DRAG_HANDLE_NODE_SETTINGS.ARROW_MOUSE_DILATION;

/**
 * The grabbable arrow. Its head and tail are proportional to its length so the
 * three handles look like one family at their different sizes.
 */
export function createDragHandleArrow(length = DRAG_HANDLE_ARROW_LENGTH): ArrowNode {
  const arrow = new ArrowNode(0, 0, length, 0, {
    doubleHead: true,
    headHeight: length / DRAG_HANDLE_NODE_SETTINGS.ARROW_HEAD_HEIGHT_FACTOR,
    headWidth: length / 2,
    tailWidth: length / DRAG_HANDLE_NODE_SETTINGS.ARROW_TAIL_WIDTH_FACTOR,
    fill: CapacitorLabColors.dragHandleColorProperty,
    stroke: CapacitorLabColors.boxStrokeColorProperty,
    lineWidth: 1,
    cursor: "pointer",
  });

  // The arrow is thin; a larger target makes it grabbable on touch screens.
  arrow.touchArea = arrow.localBounds.dilated(ARROW_TOUCH_DILATION);
  arrow.mouseArea = arrow.localBounds.dilated(ARROW_MOUSE_DILATION);
  return arrow;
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

/** Give a keyboard drag handle slider semantics and an announced, localized value. */
export function setDragHandleAccessibleValue(
  arrow: Node,
  valueProperty: TReadOnlyProperty<number>,
  toDisplayValue: (value: number) => number,
  min: number,
  max: number,
  unitsProperty: TReadOnlyProperty<string>,
): void {
  const patternProperty = StringManager.getInstance().getPatternStrings().valueUnitsStringProperty;
  arrow.ariaRole = "slider";
  // A slider role is not named from its inner text, so mirror the accessible name into aria-label.
  // Callers set accessibleName before calling this.
  arrow.ariaLabel = arrow.accessibleName;
  arrow.setPDOMAttribute("aria-valuemin", toDisplayValue(min));
  arrow.setPDOMAttribute("aria-valuemax", toDisplayValue(max));
  Multilink.multilink(
    [valueProperty, unitsProperty, patternProperty],
    (value: number, units: string, pattern: string) => {
      const displayValue = toDisplayValue(value);
      arrow.setPDOMAttribute("aria-valuenow", displayValue);
      arrow.setPDOMAttribute(
        "aria-valuetext",
        StringUtils.fillIn(pattern, { value: toFixed(displayValue, 1), units: units }),
      );
    },
  );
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
