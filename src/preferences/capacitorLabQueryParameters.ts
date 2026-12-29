/**
 * capacitorLabQueryParameters.ts
 *
 * Sim-specific startup query parameters. This is the single place where every
 * sim-specific query parameter is declared and documented. Public-facing
 * parameters (intended for end users / sharing links) must set `public: true`.
 *
 * ── How to add a query parameter ──────────────────────────────────────────────
 * 1. Add an entry below with a `type`, `defaultValue`, and (if user-facing)
 *    `public: true`. Add `isValidValue` to bound numeric ranges.
 * 2. If it should also be user-editable at runtime, surface it as a preference
 *    in CapacitorLabPreferencesModel (initialize that Property from this query parameter).
 *
 * `currentIndicator` is the initial value of a preference. The other three set the initial state of a control that already
 * sits in the play area (the View panel and the Dielectric screen's charge
 * radio buttons), so they are startup-only rather than preferences. Reset All
 * returns each control to the value given here.
 *
 * Usage: append e.g. `?eFieldLines=true&plateCharges=false&dielectricCharges=excess` to the sim URL.
 */

import { logGlobal } from "scenerystack/phet-core";
import { QueryStringMachine } from "scenerystack/query-string-machine";
import { EFIELD_VISIBLE, PLATE_CHARGES_VISIBLE } from "../CapacitorLabConstants.js";
import CapacitorLabNamespace from "../CapacitorLabNamespace.js";
import { DIELECTRIC_CHARGE_VIEW_VALUES, DielectricChargeView } from "../common/model/DielectricChargeView.js";

const capacitorLabQueryParameters = QueryStringMachine.getAll({
  /**
   * Whether the + and − symbols on the capacitor plates start visible on every
   * screen. On by default. Turn it off to open on a bare capacitor, e.g. to have
   * students predict which plate charges before revealing it.
   */
  plateCharges: {
    type: "boolean",
    defaultValue: PLATE_CHARGES_VISIBLE,
    public: true,
  },

  /**
   * Whether the electric-field lines in the gap start visible on every screen.
   * Off by default, as in the original sim. Turn it on for a lesson about the
   * uniform field between the plates, where the line density is the first
   * thing students should see change as the plates move.
   */
  eFieldLines: {
    type: "boolean",
    defaultValue: EFIELD_VISIBLE,
    public: true,
  },

  /**
   * Which dielectric charges the Dielectric screen draws at startup: `none`,
   * `total` (every bound charge, the default) or `excess` (only the net surface
   * charge that actually reduces the field). `excess` is the view that explains
   * why a dielectric raises the capacitance, so a lesson on polarization can
   * open on it directly.
   */
  dielectricCharges: {
    type: "string",
    defaultValue: DielectricChargeView.TOTAL,
    validValues: DIELECTRIC_CHARGE_VIEW_VALUES,
    public: true,
  },
  /**
   * Whether arrows on the wires show current while the charge on the plates
   * changes. On by default. Turn it off to have students predict which way
   * charge moves, or whether it keeps flowing, before showing the answer. Also
   * in Preferences → Simulation, since the play area has no control for it.
   */
  currentIndicator: {
    type: "boolean",
    defaultValue: true,
    public: true,
  },
});

CapacitorLabNamespace.register("capacitorLabQueryParameters", capacitorLabQueryParameters);

// Log query parameters (for the console / PhET-iO).
logGlobal("phet.chipper.queryParameters");

export default capacitorLabQueryParameters;
