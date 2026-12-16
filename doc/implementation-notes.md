# Implementation Notes — Capacitor Lab

This is a TypeScript/SceneryStack port of PhET's retired Java Capacitor Lab. The Java source is the
authority for physics and feature scope. The Backbone/PixiJS port in `veillette/simulations` is a
secondary check for browser behavior, while PhET's Capacitor Lab: Basics supplies modern reusable
pseudo-3D conventions but intentionally has no dielectric model.

## Architecture

```text
src/
  main.ts                     wires preferences and the three screens
  CapacitorLabConstants.ts    ranges, defaults, model spacings, and per-module layout settings
  CapacitorLabColors.ts       all ProfileColorProperty instances
  introduction/               IntroductionScreen, IntroductionModel, IntroductionScreenView,
                              IntroductionScreenSummaryContent, IntroductionKeyboardHelpContent
  dielectric/                 DielectricScreen, DielectricModel, DielectricScreenView,
                              DielectricScreenSummaryContent, DielectricKeyboardHelpContent
  multiple-capacitors/        MultipleCapacitorsScreen, MultipleCapacitorsModel,
                              MultipleCapacitorsScreenView, MultipleCapacitorsCircuitNode,
                              MultipleCapacitorsScreenSummaryContent, MultipleCapacitorsKeyboardHelpContent
  common/model/               CapacitorLabModel, SingleCapacitorModel, Capacitor, Battery,
                              circuit/, wire/, shapes/, meter/, CLModelViewTransform3D
  common/view/                SingleCapacitorScreenView, CapacitorLabScreenView,
                              controls/, drag/, meters/, charge/E-field nodes, disposeChildren.ts
  preferences/                CapacitorLabPreferencesModel, CapacitorLabPreferencesNode,
                              capacitorLabQueryParameters (no sim-specific query params yet)
```

`CapacitorLabModel` owns the current circuit, world bounds, and five meters. `SingleCapacitorModel`
specializes it for Introduction and Dielectric; those screens differ by constructor configuration.
`MultipleCapacitorsModel` owns seven persistent circuit models and exposes the selected circuit.
Circuit subclasses under `src/common/model/circuit/` require initialized electrical state, and
derived properties such as capacitor plate size (`Capacitor.ts`) and voltmeter reading
(`Voltmeter.ts`) are exposed read-only.

The physics model is entirely in `src/common/model/`. It includes component shapes because the
voltmeter and electric-field probes determine readings by intersecting their model-space shapes with
batteries, wires, plates, and capacitor gaps. Moving that geometry into the view would duplicate the
Java measurement design and make readings depend on rendering details.

The common view is layered as circuit, meters, controls, and popups. `SingleCapacitorScreenView` is
shared by Introduction and Dielectric. All seven multiple-capacitor circuit nodes are built once and
visibility is switched with `currentCircuitProperty`, matching both earlier implementations.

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

## Interaction and accessibility

Pointer and keyboard drag listeners drive the same model properties. Arrow/WASD movement works for
plate, separation, dielectric, meter-body, and probe interactions; Shift provides finer movement.
Keyboard help documents both sliders and movable objects. Each screen has its own
`*ScreenSummaryContent` class (`IntroductionScreenSummaryContent`, `DielectricScreenSummaryContent`,
and `MultipleCapacitorsScreenSummaryContent`) sharing `src/common/view/currentDetails.ts` to derive
a live capacitance, charge, and energy paragraph from meter properties. `pdomOrder` is applied on
wrapper nodes rather than directly on `ScreenView`.

## Disposal and object lifetime

- Screen models (`IntroductionModel`, `DielectricModel`, `MultipleCapacitorsModel`,
  `SingleCapacitorModel`), their owned meters (`BarMeter`, `Voltmeter`, `EFieldDetector`), and
  `WorldPositionProperty` implement `dispose()` and are verified for garbage collection in
  `tests/memory-leak.test.ts`.
- View nodes that rebuild children at runtime (`PlateChargeNode`, `DielectricExcessChargeNode`,
  `DielectricTotalChargeNode`, and `EFieldNode`) dispose replaced child trees via
  `src/common/view/disposeChildren.ts` so global color-Property links do not leak.
- Top-level screen views, circuit containers, and control panels live for the lifetime of the sim
  and do not implement `dispose()`.

## Verification

- Unit tests (`npm test`, Vitest): `tests/common/model/Capacitor.test.ts`,
  `tests/common/model/CLCalibration.test.ts`, `tests/common/model/circuit/circuits.test.ts`,
  `tests/common/model/screenModels.test.ts`, `tests/common/view/DielectricNode.test.ts`, and
  `tests/memory-leak.test.ts`.
- Physics check: `npm run test:physics` runs `node scripts/physics-check.ts` directly on Node 26.
- Soak & fuzz: `tests/soak/headless.soak.ts` (`npm run test:soak:headless`),
  `tests/soak/browser.spec.ts` (`npm run test:soak:browser`), and `tests/fuzz/fuzz.spec.ts`
  (`npm run test:fuzz`, `?ea`).
- Architecture & lint plugins: `tests/architecture.node-test.ts` and
  `tests/biome-plugins.node-test.ts` (`npm run test:architecture`).

Use:

```bash
npm run check
npm run lint
npm run check:architecture
npm test
npm run build
npm run test:fuzz:quick
```
