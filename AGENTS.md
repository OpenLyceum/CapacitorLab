# AGENTS.md — Capacitor Lab

Sim-specific context for AI assistants. General SceneryStack guidance lives in the OpenLyceum `.github`
repository.

## Project

Capacitor Lab is a faithful SceneryStack/TypeScript reimplementation of PhET's retired three-screen
Java simulation: Introduction, Dielectric, and Multiple Capacitors. SI units are used throughout the
model. The project is AGPL-3.0-or-later and is not an official PhET product.

## Key files

### Architecture map

- `src/CapacitorLabConstants.ts` — ranges, defaults, model spacings, meter/layout settings.
- `src/common/model/Capacitor.ts` — dielectric-aware capacitance, charge, energy, and field equations.
- `src/common/model/circuit/` — single, series, parallel, and two combination topologies.
- `src/common/model/wire/` and `shapes/` — circuit geometry used by both rendering and probes.
- `src/common/model/meter/` — bar meters, voltmeter, and electric-field detector.
- `src/common/view/` — pseudo-3D battery, wires, capacitor, plates, charges, fields, and shared screens.
- `src/common/view/controls/`, `drag/`, `meters/` — all interactive controls and instruments.
- `src/introduction/` and `src/dielectric/` — two configurations of the shared single-capacitor model/view.
- `src/multiple-capacitors/` — seven selectable networks with independent capacitor controls.
- `src/i18n/` — English, Spanish, and French strings with compile-time shape parity.
- `src/preferences/capacitorLabQueryParameters.ts` — startup presets for the view toggles (`plateCharges`, `eFieldLines`, `dielectricCharges`), read by `CapacitorLabScreenView`, and the `currentIndicator` preference (current arrows on the wires).
- `doc/model.md` — equations and modeling assumptions.
- `doc/implementation-notes.md` — projection, shapes-in-model rationale, and screen differences.
- `tests/common/model/` — physics and circuit regression suite.

### Reference implementations

The authoritative source is the Java sim under the OpenLyceum baseline checkout:
`Baseline/PhET/trunk/simulations-java/simulations/capacitor-lab/`.

Secondary references are:

- `https://github.com/veillette/simulations/tree/main/capacitor-lab` for the earlier Backbone/PixiJS web port.
- `https://github.com/phetsims/capacitor-lab-basics` for modern PhET pseudo-3D and interaction conventions.

Capacitor Lab: Basics has no dielectric feature, so never simplify this port's dielectric physics to
match it. Preserve the air/dielectric split in charge and electric-field quantities.

## Model

Physics and behavior: `doc/model.md`.

## Accessibility

Follows the shared [OpenLyceum accessibility convention](https://github.com/OpenLyceum/Baton/blob/main/ACCESSIBILITY.md).
A11y strings live under the `a11y` key of each locale JSON, read through `StringManager`.

- Screen summaries: `src/dielectric/view/DielectricScreenSummaryContent.ts`, `src/introduction/view/IntroductionScreenSummaryContent.ts`
- Keyboard Shortcuts dialog: `src/dielectric/view/DielectricKeyboardHelpContent.ts`, `src/introduction/view/IntroductionKeyboardHelpContent.ts`, `src/multiple-capacitors/view/MultipleCapacitorsKeyboardHelpContent.ts`
- Keyboard-draggable objects: `src/common/view/drag/DielectricOffsetDragHandleNode.ts`, `src/common/view/drag/PlateAreaDragHandleNode.ts`, `src/common/view/drag/PlateSeparationDragHandleNode.ts`, `src/common/view/drag/worldPositionDragListener.ts`

## Testing

| Path | Covers |
|---|---|
| `tests/common/model/CLCalibration.test.ts` | unit tests |
| `tests/common/model/Capacitor.test.ts` | unit tests |
| `tests/common/model/circuit/circuits.test.ts` | unit tests |
| `tests/common/model/eFieldDetector.test.ts` | detector and voltmeter readings by probe position |
| `tests/common/model/physicsReference.test.ts` | the model against the Java sim's reference equations (`npm run test:physics`) |
| `tests/common/model/screenModels.test.ts` | unit tests |
| `tests/common/view/capacitorView.test.ts` | charge symbols and the drag handles' slider keys |
| `tests/common/view/meters.test.ts` | detector arrows and scale, bar-meter scaling, dielectric-constant control |
| `tests/common/view/screenLayout.test.ts` | every visible control lies inside `layoutBounds` |
| `tests/preferences/capacitorLabQueryParameters.test.ts` | query-parameter defaults and the `dielectricCharges` value guard |
| `tests/memory-leak.test.ts` | `describeDisposalLeaks` over the sim's disposables (shared harness `tests/helpers/memoryLeak.ts`) |
| `tests/fuzz/fuzz.spec.ts` | template fuzz smoke (pointer + keyboard, `?ea`) — `npm run test:fuzz` |

## Commands

`npm run test:physics` runs the reference-equation tests alone; `npm test` includes them. The other scripts are the fleet set in `.github/AGENTS.md`.

## Development notes

### Physics quirks

- Air deliberately uses relative permittivity 1.0, not the physical 1.0005896.
- The partially inserted slab is modeled as air-filled and dielectric-filled capacitors in parallel.
- With the battery connected, voltage is fixed and charge follows `Q = CV`; disconnected, plate charge
  is fixed and voltage follows `V = Q/C`.
- Probe readings are geometric. Do not replace model-shape intersection with view-coordinate guesses.
- Multiple-capacitor controls change plate separation to realize a requested capacitance; each capacitor
  is independently adjustable, while battery voltage is synchronized across circuits.

### Working conventions

Use `ProfileColorProperty` values from `CapacitorLabColors.ts`, localized properties from
`StringManager`, and flat control options from `src/common/CapacitorLabButtonOptions.ts`. Keep physics
out of scenery nodes. Interactive nodes need keyboard operation and localized accessible content.

Run all gates before handing off:

```bash
npm run check
npm run lint
npm test
npm run build
npm run test:fuzz:quick
```

## Compliance carve-outs

- `test:physics`: runs `tests/common/model/physicsReference.test.ts`, which checks the model against values from the Java reference sim.
