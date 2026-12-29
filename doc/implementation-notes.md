# Capacitor Lab — Implementation Notes

See the [model](model.md) for the air and slab contributions and network reductions.

## Architecture

`CapacitorLabModel` owns the current circuit, world bounds, and five meters. `SingleCapacitorModel`
specializes it for Introduction and Dielectric; those screens differ by constructor configuration.
`MultipleCapacitorsModel` owns seven persistent circuit models and exposes the selected circuit.
Circuit subclasses under `src/common/model/circuit/` require initialized electrical state, and
derived properties such as capacitor plate size (`Capacitor.ts`) and voltmeter reading
(`Voltmeter.ts`) are exposed read-only.

The common view layers the circuit, meters, controls and popups. The first two screens share
`SingleCapacitorScreenView`. Multiple Capacitors builds all seven circuit nodes once and
switches visibility with `currentCircuitProperty`.

## Key design decisions

- Step all circuits, even hidden ones. A shared battery change moves charge in all of them.
  Keeping their previous-charge samples current prevents a spurious current on selection.
- Keep projected contact shapes in the model. Voltmeter tips intersect conductors, whereas
  the field probe tests a point against the air and slab regions. A scene graph hit test
  would make measurements depend on which overlays are visible. The voltmeter rebuilds its
  circuit subscriptions on selection and tests overlapping tips before looking up potentials.
- `Capacitor` stores the polarization difference as plate field minus net field.
  `EFieldDetectorNode` negates it once, for the arrow, the number and the spoken reading
  alike, so that Plate + Dielectric = Sum on its face.
- The detector's three arrows share one automatic scale (`eFieldArrowScale.ts`), printed
  under them. It steps through round values so that no arrow is ever cut short.
- `WorldPositionProperty` clamps every write. Meter bodies also give it their size, so a
  body stays wholly in the design box; a probe is confined by its tip alone.
- A bar meter picks its own scale, zooming out when a reading overruns it, until the user
  presses a zoom button. Reset All hands the scale back to the meter.

## Pseudo-3D projection

`CLModelViewTransform3D` is a parallel yaw/pitch projection compatible with SceneryStack's
`YawPitchModelViewTransform3`. There is no perspective or vanishing point, so projected component
edges and drag inversions remain linear. `BoxShapes` and `BoxNode` generate and paint the visible
faces; capacitor-specific nodes split plate and dielectric faces where occlusion requires it.

The circuit is laid out in a fixed 1024 × 864 design box and scaled as a group into the space left of
the control column. Model units remain metres throughout.

## Screen differences

- Introduction uses air, keeps the dielectric fully withdrawn and invisible, and simplifies the
  electric-field detector to the sum vector.
- Dielectric exposes glass, paper, teflon, and a custom material, an offset handle, dielectric charge
  choices, and all three field vectors. The slab becomes translucent when field lines, a detector,
  the voltmeter, or excess dielectric charges need to be seen through it.
- Multiple Capacitors offers single, two/three series, two/three parallel, and two three-capacitor
  combination circuits. Each capacitor has an independent capacitance slider. Batteries share one
  synchronized voltage, so switching circuits preserves the user's setting.

## Query parameters

Declared and documented in `src/preferences/capacitorLabQueryParameters.ts`; all are `public`.
`currentIndicator` is a preference (Preferences → Simulation), because the play area has no
control for the current arrows; it applies at once on every screen, and Reset All leaves it
alone. The others preset play-area controls: `CapacitorLabScreenView` reads them as
the initial values of its view Properties, so they apply to every screen and Reset All
returns to them.

| Parameter | Type (default) | Presets |
|---|---|---|
| `plateCharges` | boolean (`true`, `PLATE_CHARGES_VISIBLE`) | View panel → Plate charges |
| `eFieldLines` | boolean (`false`, `EFIELD_VISIBLE`) | View panel → Electric field lines |
| `currentIndicator` | boolean (`true`) | Preferences → Show current arrows |
| `dielectricCharges` | `none` \| `total` \| `excess` (`total`) | Dielectric screen's dielectric-charge radio buttons |

## Accessibility

The plate, spacing and offset handles share model values between pointer and keyboard.
To the keyboard they are sliders (`DragHandleArrowNode`): Right and Up increase the value
whichever way the handle moves, Shift gives finer steps, and Home, End and the Page keys work. Meter bodies and probes use the shared world-position
listener. Each screen summary uses `src/common/view/currentDetails.ts` to read capacitance,
charge and energy in spoken scientific notation from the active meters.

## Testing

Under `tests/common/model/`, `Capacitor.test.ts` checks partial insertion and field
decomposition, `CLCalibration.test.ts` covers meter scales, and `circuits.test.ts` checks
network reductions, disconnection and the initial current sample. `screenModels.test.ts`
checks switching, including the hidden circuits' charge baselines. `physicsReference.test.ts`
provides an independent comparison with the Java equations.

`eFieldDetector.test.ts` checks both probes' readings at several slab offsets.

Under `tests/common/view/`, `screenLayout.test.ts` builds each screen and checks that its
controls are on screen, and `capacitorView.test.ts` and `meters.test.ts` cover the charge
symbols, handles and meter faces. `tests/common/view/DielectricNode.test.ts` checks material colours on profile changes.
`tests/preferences/capacitorLabQueryParameters.test.ts` checks the query-parameter defaults
against the constants and the dielectric-charge value guard.
When varying charge and field density repeatedly, preserve the calls to
`src/common/view/disposeChildren.ts` in the symbol and line layers. Replaced glyphs
can otherwise stay linked to global colour properties.
