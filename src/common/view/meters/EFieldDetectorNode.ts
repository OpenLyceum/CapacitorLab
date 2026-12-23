import { E_FIELD_DETECTOR_NODE_SETTINGS } from "../../../CapacitorLabConstants.js";
/**
 * EFieldDetectorNode.ts
 *
 * The E-field detector: a body that draws the field at the probe as up to three
 * arrows, and a probe on a lead.
 *
 * The three arrows are the whole point of the instrument. "Plate" is the field
 * the plates alone would make, "Dielectric" the opposing field from polarization,
 * and "Sum" what is actually there — so the picture shows the dielectric
 * *cancelling* part of the plates' field rather than merely stating that it
 * raises capacitance.
 *
 * On the Introduction screen only the sum is shown and its checkboxes are hidden:
 * with air in the gap the other two arrows would sit on top of it.
 *
 * Ported from `view/meters/EFieldDetectorNode.java` and `EFieldDetectorBodyNode.java`.
 */

import { DerivedProperty, Multilink, PatternStringProperty, Property, type TReadOnlyProperty } from "scenerystack/axon";
import { Bounds2, Vector2, type Vector3 } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { type Color, HBox, Node, Text, VBox } from "scenerystack/scenery";
import { ArrowNode, PhetFont, ProbeNode, ShadedRectangle, WireNode } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import CapacitorLabColors from "../../../CapacitorLabColors.js";
import { StringManager } from "../../../i18n/StringManager.js";
import type { CLModelViewTransform3D } from "../../model/CLModelViewTransform3D.js";
import type { EFieldDetector } from "../../model/meter/EFieldDetector.js";
import { makeWorldDraggable } from "../drag/worldPositionDragListener.js";
import { getFullScaleEField } from "./eFieldArrowScale.js";

const BODY_WIDTH: number = E_FIELD_DETECTOR_NODE_SETTINGS.BODY_WIDTH;
const BODY_MARGIN: number = E_FIELD_DETECTOR_NODE_SETTINGS.BODY_MARGIN;
const TITLE_FONT = new PhetFont({ size: E_FIELD_DETECTOR_NODE_SETTINGS.TITLE_FONT_SIZE, weight: "bold" });
const LABEL_FONT = new PhetFont(E_FIELD_DETECTOR_NODE_SETTINGS.LABEL_FONT_SIZE);
const PROBE_RADIUS: number = E_FIELD_DETECTOR_NODE_SETTINGS.PROBE_RADIUS;

/** Length of an arrow at the full-scale field, view pixels. */
const MAX_ARROW_LENGTH: number = E_FIELD_DETECTOR_NODE_SETTINGS.MAX_ARROW_LENGTH;
const ARROW_LABEL_SPACING: number = E_FIELD_DETECTOR_NODE_SETTINGS.ARROW_LABEL_SPACING;

const BodyWireNormalProperty = new Property(new Vector2(0, E_FIELD_DETECTOR_NODE_SETTINGS.BODY_WIRE_NORMAL_Y));
const ProbeWireNormalProperty = new Property(new Vector2(0, E_FIELD_DETECTOR_NODE_SETTINGS.PROBE_WIRE_NORMAL_Y));

/**
 * One labelled arrow: its length is the field as a fraction of the full scale, its
 * direction the field's sign, down being positive. The origin is the arrow's tail,
 * which stays put at the middle of the area reserved for it.
 */
class VectorDisplay extends Node {
  public constructor(
    labelProperty: TReadOnlyProperty<string>,
    fieldProperty: TReadOnlyProperty<number>,
    fullScaleProperty: TReadOnlyProperty<number>,
    colorProperty: TReadOnlyProperty<Color>,
    valuesVisibleProperty: TReadOnlyProperty<boolean>,
    unitsProperty: TReadOnlyProperty<string>,
  ) {
    super();

    const textOptions = {
      font: LABEL_FONT,
      fill: CapacitorLabColors.textColorProperty,
      maxWidth: E_FIELD_DETECTOR_NODE_SETTINGS.VECTOR_TEXT_MAX_WIDTH,
    };
    const label = new Text(labelProperty, textOptions);
    const arrow = new ArrowNode(0, 0, 0, MAX_ARROW_LENGTH, {
      headWidth: E_FIELD_DETECTOR_NODE_SETTINGS.ARROW_HEAD_WIDTH,
      headHeight: E_FIELD_DETECTOR_NODE_SETTINGS.ARROW_HEAD_HEIGHT,
      tailWidth: E_FIELD_DETECTOR_NODE_SETTINGS.ARROW_TAIL_WIDTH,
      // Flattens the head of a short arrow, so that it is never longer than the field makes it.
      isHeadDynamic: true,
      fractionalHeadHeight: E_FIELD_DETECTOR_NODE_SETTINGS.ARROW_HEAD_MAX_FRACTION,
      fill: colorProperty,
      stroke: null,
    });
    const value = new Text(
      new DerivedProperty(
        [fieldProperty, unitsProperty],
        (field: number, units: string) => `${StringUtils.toFixedLTR(field, 0)} ${units}`,
      ),
      textOptions,
    );

    this.addChild(label);
    this.addChild(arrow);
    this.addChild(value);

    Multilink.multilink([fieldProperty, fullScaleProperty], (field: number, fullScale: number) => {
      // The two update one after the other, so the field can briefly exceed the old scale.
      const fraction = Math.max(-1, Math.min(field / fullScale, 1));
      arrow.visible = fraction !== 0;
      arrow.setTip(0, fraction * MAX_ARROW_LENGTH);
    });
    valuesVisibleProperty.link((visible: boolean) => {
      value.visible = visible;
    });

    for (const text of [label, value]) {
      text.localBoundsProperty.link(() => {
        text.centerX = 0;
      });
    }
    label.bottom = -MAX_ARROW_LENGTH - ARROW_LABEL_SPACING;
    value.top = MAX_ARROW_LENGTH + ARROW_LABEL_SPACING;
  }
}

export type EFieldDetectorNodeOptions = {
  /**
   * True on the Introduction screen: show the sum alone and hide the vector
   * checkboxes, since air gives the other two nothing to say.
   */
  simplified: boolean;
};

export class EFieldDetectorNode extends Node {
  public constructor(
    detector: EFieldDetector,
    modelViewTransform: CLModelViewTransform3D,
    options: EFieldDetectorNodeOptions,
  ) {
    super();

    const strings = StringManager.getInstance();
    const detectorStrings = strings.getEFieldDetectorStrings();
    const unitsProperty = strings.getUnitStrings().voltsPerMeterStringProperty;
    const a11y = strings.getCommonA11yStrings();

    // The model keeps the polarization field as a magnitude to be taken off the
    // plates' field. Signed, it points the other way, so that Plate + Dielectric = Sum.
    const dielectricFieldProperty = new DerivedProperty([detector.dielectricVectorProperty], (field: number) =>
      field === 0 ? 0 : -field,
    );

    // One scale for all three arrows, whichever are shown, so their lengths compare.
    const fullScaleProperty = new DerivedProperty(
      [detector.plateVectorProperty, detector.dielectricVectorProperty, detector.sumVectorProperty],
      (plate: number, dielectric: number, sum: number) =>
        getFullScaleEField(Math.max(Math.abs(plate), Math.abs(dielectric), Math.abs(sum))),
    );

    // ── Body ────────────────────────────────────────────────────────────────
    const body = new Node();
    this.addChild(body);

    const title = new Text(detectorStrings.titleStringProperty, {
      font: TITLE_FONT,
      fill: CapacitorLabColors.controlSurfaceTextColorProperty,
      maxWidth: BODY_WIDTH - 2 * BODY_MARGIN,
    });
    body.addChild(title);
    title.localBoundsProperty.link(() => {
      title.centerX = BODY_WIDTH / 2;
    });
    title.top = E_FIELD_DETECTOR_NODE_SETTINGS.TITLE_TOP;

    // Laid out side by side so the three can be compared at a glance — which is
    // what makes the cancellation visible. The simplified detector has only the last.
    const allVectors = [
      {
        labelProperty: detectorStrings.plateStringProperty,
        fieldProperty: detector.plateVectorProperty,
        colorProperty: CapacitorLabColors.plateEFieldVectorColorProperty,
        visibleProperty: detector.plateVectorVisibleProperty,
      },
      {
        labelProperty: detectorStrings.dielectricStringProperty,
        fieldProperty: dielectricFieldProperty,
        colorProperty: CapacitorLabColors.dielectricEFieldVectorColorProperty,
        visibleProperty: detector.dielectricVectorVisibleProperty,
      },
      {
        labelProperty: detectorStrings.sumStringProperty,
        fieldProperty: detector.sumVectorProperty,
        colorProperty: CapacitorLabColors.sumEFieldVectorColorProperty,
        visibleProperty: detector.sumVectorVisibleProperty,
      },
    ];
    const vectors = options.simplified ? allVectors.slice(-1) : allVectors;
    vectors.forEach((vector, index) => {
      const display = new VectorDisplay(
        vector.labelProperty,
        vector.fieldProperty,
        fullScaleProperty,
        vector.colorProperty,
        detector.valuesVisibleProperty,
        unitsProperty,
      );
      body.addChild(display);
      display.x = (BODY_WIDTH * (index + 0.5)) / vectors.length;
      display.y = E_FIELD_DETECTOR_NODE_SETTINGS.ARROW_ORIGIN_Y;
      vector.visibleProperty.link((visible: boolean) => {
        display.visible = visible;
      });
    });

    // ── Scale and controls ──────────────────────────────────────────────────
    const createCheckbox = (textProperty: TReadOnlyProperty<string>, property: Property<boolean>): Checkbox =>
      new Checkbox(
        property,
        new Text(textProperty, { font: LABEL_FONT, fill: CapacitorLabColors.controlSurfaceTextColorProperty }),
        { boxWidth: E_FIELD_DETECTOR_NODE_SETTINGS.CREATE_CHECKBOX_BOX_WIDTH },
      );

    const controls = new VBox({
      align: "left",
      spacing: E_FIELD_DETECTOR_NODE_SETTINGS.CONTROLS_SPACING,
      maxWidth: BODY_WIDTH - 2 * BODY_MARGIN,
      children: [
        new Text(
          new PatternStringProperty(
            detectorStrings.arrowScaleStringProperty,
            { value: fullScaleProperty, units: unitsProperty },
            { decimalPlaces: { value: 0, units: null } },
          ),
          { font: LABEL_FONT, fill: CapacitorLabColors.controlSurfaceTextColorProperty },
        ),
      ],
    });
    if (!options.simplified) {
      controls.addChild(
        new Text(detectorStrings.showVectorsStringProperty, {
          font: LABEL_FONT,
          fill: CapacitorLabColors.controlSurfaceTextColorProperty,
        }),
      );
      controls.addChild(
        new HBox({
          spacing: E_FIELD_DETECTOR_NODE_SETTINGS.CHECKBOX_ROW_SPACING,
          children: vectors.map((vector) => createCheckbox(vector.labelProperty, vector.visibleProperty)),
        }),
      );
    }
    controls.addChild(createCheckbox(detectorStrings.showValuesStringProperty, detector.valuesVisibleProperty));
    body.addChild(controls);
    controls.left = BODY_MARGIN;
    controls.top = E_FIELD_DETECTOR_NODE_SETTINGS.CONTROLS_TOP;

    const bodyHeight = controls.bottom + BODY_MARGIN;
    body.insertChild(0, new ShadedRectangle(new Bounds2(0, 0, BODY_WIDTH, bodyHeight)));

    // ── Probe and lead ──────────────────────────────────────────────────────
    const probe = new ProbeNode({
      radius: PROBE_RADIUS,
      innerRadius: PROBE_RADIUS * 0.6,
      handleWidth: PROBE_RADIUS,
      handleHeight: PROBE_RADIUS * 1.5,
      color: CapacitorLabColors.eFieldDetectorWireColorProperty,
      lightAngle: (5 * Math.PI) / 4,
    });
    this.addChild(probe);

    const bodyAnchorProperty = new DerivedProperty([detector.bodyPositionProperty], (position: Vector3) =>
      modelViewTransform.modelToViewPosition(position).plusXY(BODY_WIDTH / 2, bodyHeight),
    );
    const probeAnchorProperty = new DerivedProperty([detector.probePositionProperty], (position: Vector3) =>
      modelViewTransform.modelToViewPosition(position),
    );
    this.insertChild(
      0,
      new WireNode(bodyAnchorProperty, BodyWireNormalProperty, probeAnchorProperty, ProbeWireNormalProperty, {
        stroke: CapacitorLabColors.eFieldDetectorWireColorProperty,
        lineWidth: E_FIELD_DETECTOR_NODE_SETTINGS.CONSTRUCTOR_LINE_WIDTH,
      }),
    );

    makeWorldDraggable(body, detector.bodyPositionProperty, modelViewTransform, a11y.eFieldDetectorBodyStringProperty, {
      confineWholeNode: true,
    });
    makeWorldDraggable(probe, detector.probePositionProperty, modelViewTransform, a11y.eFieldProbeStringProperty);

    // Reads out the vectors that are drawn, so a screen that hides two of them does
    // not speak them either.
    const spokenPatternProperty = strings.getPatternStrings().labelValueUnitsStringProperty;
    const spokenReadingProperty = DerivedProperty.deriveAny(
      [
        ...vectors.flatMap((vector) => [vector.fieldProperty, vector.labelProperty, vector.visibleProperty]),
        unitsProperty,
        spokenPatternProperty,
      ],
      () =>
        vectors
          .filter((vector) => vector.visibleProperty.value)
          .map((vector) =>
            StringUtils.fillIn(spokenPatternProperty.value, {
              label: vector.labelProperty.value,
              value: StringUtils.toFixedLTR(vector.fieldProperty.value, 0),
              units: unitsProperty.value,
            }),
          )
          .join(". "),
    );
    body.accessibleHelpText = spokenReadingProperty;
    probe.accessibleHelpText = spokenReadingProperty;
    this.addChild(new Node({ tagName: "div", ariaRole: "status", innerContent: spokenReadingProperty }));

    detector.visibleProperty.link((visible: boolean) => {
      this.visible = visible;
    });
  }
}
