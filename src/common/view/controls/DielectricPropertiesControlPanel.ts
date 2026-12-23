import { DIELECTRIC_PROPERTIES_CONTROL_PANEL_SETTINGS } from "../../../CapacitorLabConstants.js";
/**
 * DielectricPropertiesControlPanel.ts
 *
 * "Dielectric": which material fills the gap, its constant, and how its charges
 * are drawn.
 *
 * The constant slider is enabled only for the custom material — the real ones
 * have the constants they have, and letting the user edit "glass" would teach the
 * wrong thing.
 *
 * Ported from `control/DielectricPropertiesControlPanel.java`,
 * `DielectricMaterialControl.java`, `DielectricConstantControl.java` and
 * `DielectricChargesControl.java`.
 */

import { DerivedProperty, DynamicProperty, type Property } from "scenerystack/axon";
import { toFixed } from "scenerystack/dot";
import { StringUtils } from "scenerystack/phetcommon";
import { type Node, Text, VBox } from "scenerystack/scenery";
import { NumberControl } from "scenerystack/scenery-phet";
import { AquaRadioButtonGroup, ComboBox } from "scenerystack/sun";
import { Utterance } from "scenerystack/utterance-queue";
import CapacitorLabColors from "../../../CapacitorLabColors.js";
import { DIELECTRIC_CONSTANT_RANGE } from "../../../CapacitorLabConstants.js";
import { StringManager } from "../../../i18n/StringManager.js";
import { CAPACITOR_LAB_COMBO_BOX_OPTIONS, LIGHT_SURFACE_TEXT_FILL } from "../../CapacitorLabButtonOptions.js";
import { CapacitorLabPanel } from "../../CapacitorLabPanel.js";
import type { Capacitor } from "../../model/Capacitor.js";
import { DielectricChargeView, type DielectricChargeViewValue } from "../../model/DielectricChargeView.js";
import type { DielectricMaterial } from "../../model/DielectricMaterial.js";
import { CONTROL_LABEL_FONT, createControlTitle } from "./controlFonts.js";

export class DielectricPropertiesControlPanel extends CapacitorLabPanel {
  private readonly disposeDielectricPanel: () => void;

  public constructor(
    capacitor: Capacitor,
    materials: readonly DielectricMaterial[],
    dielectricChargeViewProperty: Property<DielectricChargeViewValue>,
    listParent: Node,
  ) {
    const strings = StringManager.getInstance();
    const panelStrings = strings.getDielectricPanelStrings();
    const screenStrings = strings.getScreenNames();
    const responses = strings.getCommonA11yStrings().responses;

    const materialComboBox = new ComboBox(
      capacitor.dielectricMaterialProperty,
      materials.map((material) => ({
        value: material,
        createNode: () => new Text(material.nameProperty, { font: CONTROL_LABEL_FONT, fill: LIGHT_SURFACE_TEXT_FILL }),
      })),
      listParent,
      {
        ...CAPACITOR_LAB_COMBO_BOX_OPTIONS,
        accessibleName: panelStrings.materialStringProperty,
      },
    );

    // Shows whichever material is selected. Only the custom one may be changed, so
    // the control is disabled for the rest; the custom value is kept by its own
    // material and comes back when that is selected again.
    const constantProperty = new DynamicProperty<number, number, DielectricMaterial>(
      capacitor.dielectricMaterialProperty,
      { derive: (material: DielectricMaterial) => material.dielectricConstantProperty, bidirectional: true },
    );
    const constantEnabledProperty = new DerivedProperty(
      [capacitor.dielectricMaterialProperty],
      (material: DielectricMaterial) => material.isCustom,
    );
    const constantControl = new NumberControl(
      panelStrings.constantStringProperty,
      constantProperty,
      DIELECTRIC_CONSTANT_RANGE,
      {
        accessibleName: panelStrings.constantStringProperty,
        titleNodeOptions: { font: CONTROL_LABEL_FONT, fill: CapacitorLabColors.textColorProperty },
        numberDisplayOptions: { textOptions: { font: CONTROL_LABEL_FONT }, decimalPlaces: 1 },
        sliderOptions: { thumbFill: CapacitorLabColors.dragHandleColorProperty },
        delta: DIELECTRIC_PROPERTIES_CONTROL_PANEL_SETTINGS.CONSTANT_CONTROL_DELTA,
        enabledProperty: constantEnabledProperty,
      },
    );

    const chargeViewButtons = new AquaRadioButtonGroup<DielectricChargeViewValue>(
      dielectricChargeViewProperty,
      [
        {
          value: DielectricChargeView.NONE,
          createNode: () => createRadioLabel(panelStrings.hideAllChargesStringProperty),
        },
        {
          value: DielectricChargeView.TOTAL,
          createNode: () => createRadioLabel(panelStrings.showAllChargesStringProperty),
        },
        {
          value: DielectricChargeView.EXCESS,
          createNode: () => createRadioLabel(panelStrings.showExcessChargesStringProperty),
        },
      ],
      {
        spacing: DIELECTRIC_PROPERTIES_CONTROL_PANEL_SETTINGS.CHARGE_VIEW_BUTTONS_SPACING,
        radioButtonOptions: { radius: DIELECTRIC_PROPERTIES_CONTROL_PANEL_SETTINGS.CHARGE_VIEW_BUTTONS_RADIUS },
        accessibleName: panelStrings.chargesStringProperty,
      },
    );

    const content = new VBox({
      align: "left",
      spacing: DIELECTRIC_PROPERTIES_CONTROL_PANEL_SETTINGS.CONSTRUCTOR_SPACING,
      children: [
        createControlTitle(screenStrings.dielectricStringProperty),
        materialComboBox,
        constantControl,
        createControlTitle(panelStrings.chargesStringProperty),
        chargeViewButtons,
      ],
    });
    super(content);

    const materialUtterance = new Utterance();
    const materialListener = (material: DielectricMaterial) => {
      materialUtterance.alert = StringUtils.fillIn(responses.dielectricMaterialChangedStringProperty.value, {
        material: material.nameProperty.value,
        constant: toFixed(material.dielectricConstantProperty.value, 1),
      });
      materialComboBox.addAccessibleContextResponse(materialUtterance);
    };
    capacitor.dielectricMaterialProperty.lazyLink(materialListener);
    this.disposeDielectricPanel = () => {
      capacitor.dielectricMaterialProperty.unlink(materialListener);
      // The controls and titles link to model and string Properties that outlive this panel,
      // and the combo box's list lives in listParent.
      content.disposeSubtree();
      constantEnabledProperty.dispose();
      constantProperty.dispose();
    };
  }

  public override dispose(): void {
    this.disposeDielectricPanel();
    super.dispose();
  }
}

function createRadioLabel(textProperty: Parameters<typeof createControlTitle>[0]): Node {
  return new Text(textProperty, { font: CONTROL_LABEL_FONT, fill: CapacitorLabColors.textColorProperty });
}
