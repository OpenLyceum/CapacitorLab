/**
 * CapacitorLabPreferencesModel.ts
 *
 * Model for the simulation-specific preferences shown in Preferences →
 * Simulation. Each preference Property takes its initial value from the
 * corresponding query parameter in capacitorLabQueryParameters. Reset All leaves
 * preferences alone. The other query parameters only preset play-area controls.
 */

import { BooleanProperty } from "scenerystack/axon";
import type { Tandem } from "scenerystack/tandem";
import CapacitorLabNamespace from "../CapacitorLabNamespace.js";
import capacitorLabQueryParameters from "./capacitorLabQueryParameters.js";

export class CapacitorLabPreferencesModel {
  /** Whether arrows on the wires show current while the charge on the plates changes. */
  public readonly currentIndicatorVisibleProperty: BooleanProperty;

  public constructor(tandem?: Tandem) {
    this.currentIndicatorVisibleProperty = new BooleanProperty(capacitorLabQueryParameters.currentIndicator, {
      ...(tandem && { tandem: tandem.createTandem("currentIndicatorVisibleProperty") }),
    });
  }

  public reset(): void {
    this.currentIndicatorVisibleProperty.reset();
  }
}

CapacitorLabNamespace.register("CapacitorLabPreferencesModel", CapacitorLabPreferencesModel);
