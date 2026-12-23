import { CIRCUIT_CHOICE_CONTROL_SETTINGS } from "../../../CapacitorLabConstants.js";
/**
 * CircuitChoiceControl.ts
 *
 * "Circuits": the seven arrangements on the Multiple Capacitors screen.
 *
 * Ported from `control/CircuitChoiceControl.java`.
 */

import type { Property } from "scenerystack/axon";
import { StringUtils } from "scenerystack/phetcommon";
import { Text, VBox } from "scenerystack/scenery";
import { AquaRadioButtonGroup } from "scenerystack/sun";
import { Utterance } from "scenerystack/utterance-queue";
import CapacitorLabColors from "../../../CapacitorLabColors.js";
import { StringManager } from "../../../i18n/StringManager.js";
import { CapacitorLabPanel } from "../../CapacitorLabPanel.js";
import type { Circuit } from "../../model/circuit/Circuit.js";
import { CONTROL_LABEL_FONT, createControlTitle } from "./controlFonts.js";

export class CircuitChoiceControl extends CapacitorLabPanel {
  private readonly disposeCircuitChoiceControl: () => void;

  public constructor(circuits: readonly Circuit[], currentCircuitProperty: Property<Circuit>) {
    const responses = StringManager.getInstance().getCommonA11yStrings().responses;
    const titleProperty = StringManager.getInstance().getCircuitStrings().titleStringProperty;
    const buttons = new AquaRadioButtonGroup<Circuit>(
      currentCircuitProperty,
      circuits.map((circuit) => ({
        value: circuit,
        createNode: () =>
          new Text(circuit.displayNameProperty, {
            font: CONTROL_LABEL_FONT,
            fill: CapacitorLabColors.textColorProperty,
          }),
      })),
      {
        spacing: CIRCUIT_CHOICE_CONTROL_SETTINGS.BUTTONS_SPACING,
        radioButtonOptions: { radius: CIRCUIT_CHOICE_CONTROL_SETTINGS.BUTTONS_RADIUS },
        accessibleName: titleProperty,
      },
    );

    const content = new VBox({
      align: "left",
      spacing: CIRCUIT_CHOICE_CONTROL_SETTINGS.CONSTRUCTOR_SPACING,
      children: [createControlTitle(titleProperty), buttons],
    });
    super(content);

    const circuitUtterance = new Utterance();
    const circuitListener = (circuit: Circuit) => {
      circuitUtterance.alert = StringUtils.fillIn(responses.circuitSelectedStringProperty.value, {
        circuit: circuit.displayNameProperty.value,
      });
      buttons.addAccessibleContextResponse(circuitUtterance);
    };
    currentCircuitProperty.lazyLink(circuitListener);
    this.disposeCircuitChoiceControl = () => {
      currentCircuitProperty.unlink(circuitListener);
      // The radio buttons and title link to the circuits and string Properties, which outlive this panel.
      content.disposeSubtree();
    };
  }

  public override dispose(): void {
    this.disposeCircuitChoiceControl();
    super.dispose();
  }
}
