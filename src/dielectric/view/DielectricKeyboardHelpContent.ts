/**
 * DielectricKeyboardHelpContent.ts
 *
 * Content for the keyboard-help dialog (the "?" button in the navigation bar).
 * Covers the simulation's buttons, sliders, capacitor and dielectric handles,
 * and draggable meter bodies and probes.
 */

import {
  BasicActionsKeyboardHelpSection,
  ComboBoxKeyboardHelpSection,
  MoveDraggableItemsKeyboardHelpSection,
  SliderControlsKeyboardHelpSection,
  TwoColumnKeyboardHelpContent,
} from "scenerystack/scenery-phet";

export class DielectricKeyboardHelpContent extends TwoColumnKeyboardHelpContent {
  public constructor() {
    const leftColumn = [new SliderControlsKeyboardHelpSection(), new MoveDraggableItemsKeyboardHelpSection()];
    const rightColumn = [new ComboBoxKeyboardHelpSection(), new BasicActionsKeyboardHelpSection()];

    super(leftColumn, rightColumn);
  }
}
