/**
 * CapacitorLabPreferencesNode.ts
 *
 * Custom preferences UI shown in Preferences → Simulation. Controls are bound to
 * CapacitorLabPreferencesModel Properties (initial values from query parameters).
 */

import { RichText, Text, VBox } from "scenerystack/scenery";
import { PhetFont } from "scenerystack/scenery-phet";
import { Checkbox } from "scenerystack/sun";
import type { Tandem } from "scenerystack/tandem";
import CapacitorLabColors from "../CapacitorLabColors.js";
import { CAPACITOR_LAB_PREFERENCES_NODE_SETTINGS } from "../CapacitorLabConstants.js";
import CapacitorLabNamespace from "../CapacitorLabNamespace.js";
import { StringManager } from "../i18n/StringManager.js";
import type { CapacitorLabPreferencesModel } from "./CapacitorLabPreferencesModel.js";

const SETTINGS = CAPACITOR_LAB_PREFERENCES_NODE_SETTINGS;

/** Preferences dialog content sits on a light background regardless of color profile. */
const PREFERENCES_TEXT_FILL = CapacitorLabColors.controlSurfaceTextColorProperty;

export class CapacitorLabPreferencesNode extends VBox {
  public constructor(preferencesModel: CapacitorLabPreferencesModel, tandem?: Tandem) {
    const prefStrings = StringManager.getInstance().getPreferences();

    const header = new Text(prefStrings.titleStringProperty, {
      font: new PhetFont({ size: SETTINGS.HEADER_FONT_SIZE, weight: "bold" }),
      fill: PREFERENCES_TEXT_FILL,
    });

    const checkbox = new Checkbox(
      preferencesModel.currentIndicatorVisibleProperty,
      new Text(prefStrings.currentIndicatorStringProperty, {
        font: new PhetFont(SETTINGS.LABEL_FONT_SIZE),
        fill: PREFERENCES_TEXT_FILL,
        maxWidth: SETTINGS.DESCRIPTION_LINE_WRAP,
      }),
      {
        checkboxColor: PREFERENCES_TEXT_FILL,
        checkboxColorBackground: CapacitorLabColors.controlSurfaceColorProperty,
        accessibleName: prefStrings.currentIndicatorStringProperty,
        accessibleHelpText: prefStrings.currentIndicatorDescriptionStringProperty,
        ...(tandem && { tandem: tandem.createTandem("currentIndicatorCheckbox") }),
      },
    );

    const description = new RichText(prefStrings.currentIndicatorDescriptionStringProperty, {
      font: new PhetFont(SETTINGS.DESCRIPTION_FONT_SIZE),
      fill: PREFERENCES_TEXT_FILL,
      lineWrap: SETTINGS.DESCRIPTION_LINE_WRAP,
    });

    super({
      align: "left",
      spacing: SETTINGS.CONSTRUCTOR_SPACING,
      children: [header, checkbox, description],
    });
  }
}

CapacitorLabNamespace.register("CapacitorLabPreferencesNode", CapacitorLabPreferencesNode);
