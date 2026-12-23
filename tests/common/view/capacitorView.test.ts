/** The capacitor's charge symbols and drag handles. */

import { NumberProperty, type TProperty } from "scenerystack/axon";
import { Vector3 } from "scenerystack/dot";
import type { Node, SceneryEvent } from "scenerystack/scenery";
import { describe, expect, it } from "vitest";
import {
  DIELECTRIC_OFFSET_RANGE,
  PLATE_SEPARATION_RANGE,
  PLATE_WIDTH_RANGE,
} from "../../../src/CapacitorLabConstants.js";
import { Capacitor } from "../../../src/common/model/Capacitor.js";
import { MAX_DIELECTRIC_EFIELD, MAX_PLATE_CHARGE } from "../../../src/common/model/CLCalibration.js";
import { CLModelViewTransform3D } from "../../../src/common/model/CLModelViewTransform3D.js";
import { createCustom, createGlass } from "../../../src/common/model/DielectricMaterial.js";
import { Polarity } from "../../../src/common/model/Polarity.js";
import { DielectricTotalChargeNode } from "../../../src/common/view/DielectricTotalChargeNode.js";
import { DielectricOffsetDragHandleNode } from "../../../src/common/view/drag/DielectricOffsetDragHandleNode.js";
import { DragHandleArrowNode } from "../../../src/common/view/drag/DragHandleNode.js";
import { PlateAreaDragHandleNode } from "../../../src/common/view/drag/PlateAreaDragHandleNode.js";
import { PlateSeparationDragHandleNode } from "../../../src/common/view/drag/PlateSeparationDragHandleNode.js";
import { AIR_REGION, DIELECTRIC_REGION, PlateChargeNode } from "../../../src/common/view/PlateChargeNode.js";
import { StringManager } from "../../../src/i18n/StringManager.js";

const transform = new CLModelViewTransform3D();

function createCapacitor(): Capacitor {
  return new Capacitor(
    new Vector3(0, 0, 0),
    PLATE_WIDTH_RANGE.defaultValue,
    PLATE_SEPARATION_RANGE.max,
    createCustom(),
    PLATE_WIDTH_RANGE.defaultValue / 2,
    transform,
  );
}

function countSymbols(node: Node): number {
  return node.children[0]?.children.length ?? 0;
}

describe("PlateChargeNode", () => {
  it.each([
    ["dielectric", DIELECTRIC_REGION],
    ["air", AIR_REGION],
  ] as const)("keeps the %s region's symbols in step with its charge", (_name, region) => {
    const capacitor = createCapacitor();
    const create = () => new PlateChargeNode(capacitor, transform, Polarity.POSITIVE, MAX_PLATE_CHARGE, region);
    const node = create();
    const changes: [string, () => void][] = [
      ["voltage", () => capacitor.plateVoltageProperty.set(1.5)],
      ["separation", () => capacitor.plateSeparationProperty.set(PLATE_SEPARATION_RANGE.min)],
      ["custom constant", () => capacitor.dielectricMaterialProperty.value.dielectricConstantProperty.set(2)],
      ["material", () => capacitor.dielectricMaterialProperty.set(createGlass())],
      ["plate size", () => capacitor.setPlateWidth(PLATE_WIDTH_RANGE.max)],
      ["offset", () => capacitor.dielectricOffsetProperty.set(PLATE_WIDTH_RANGE.max / 4)],
    ];
    for (const [name, change] of changes) {
      change();
      expect(countSymbols(node), name).toBe(countSymbols(create()));
      expect(countSymbols(node), name).toBeGreaterThan(0);
    }
  });
});

describe("DielectricTotalChargeNode", () => {
  it("never separates a pair by more than half the lattice pitch", () => {
    const capacitor = createCapacitor();
    const node = new DielectricTotalChargeNode(capacitor, transform, MAX_DIELECTRIC_EFIELD);
    const largestShift = () =>
      Math.max(...(node.children[0]?.children ?? []).map((pair) => Math.abs(pair.children[1]?.y ?? 0)));
    capacitor.dielectricOffsetProperty.value = 0;

    capacitor.plateVoltageProperty.value = 1;
    expect(largestShift()).toBeGreaterThan(0);
    capacitor.plateVoltageProperty.value = 100;
    expect(capacitor.dielectricEFieldProperty.value).toBeGreaterThan(MAX_DIELECTRIC_EFIELD);
    expect(largestShift()).toBeCloseTo(22.5, 9);
  });
});

describe("drag handles", () => {
  /** Presses and releases a key on the handle's arrow, as the parallel DOM would. */
  function press(handle: Node, code: string): void {
    const arrow = handle.children.find((child): child is DragHandleArrowNode => child instanceof DragHandleArrowNode);
    if (arrow === undefined) {
      throw new Error("expected a handle to have an arrow");
    }
    const pointer = {
      reserveForKeyboardDrag: () => undefined,
      addInputListener: () => undefined,
      removeInputListener: () => undefined,
    };
    const eventFor = (type: string) =>
      ({ domEvent: new KeyboardEvent(type, { code, key: code }), pointer }) as unknown as SceneryEvent<KeyboardEvent>;
    arrow.handleKeyDown(eventFor("keydown"));
    arrow.handleKeyUp(eventFor("keyup"));
  }

  const cases: [string, (capacitor: Capacitor) => { handle: Node; get: () => number; min: number; max: number }][] = [
    [
      "separation",
      (capacitor) => ({
        handle: new PlateSeparationDragHandleNode(capacitor, transform),
        get: () => capacitor.plateSeparationProperty.value,
        ...minMax(PLATE_SEPARATION_RANGE),
      }),
    ],
    [
      "plate area",
      (capacitor) => ({
        handle: new PlateAreaDragHandleNode(capacitor, transform),
        get: () => capacitor.getPlateWidth(),
        ...minMax(PLATE_WIDTH_RANGE),
      }),
    ],
    [
      "offset",
      (capacitor) => ({
        handle: new DielectricOffsetDragHandleNode(capacitor, transform),
        get: () => capacitor.dielectricOffsetProperty.value,
        ...minMax(DIELECTRIC_OFFSET_RANGE),
      }),
    ],
  ];

  it.each(cases)("give %s the standard slider keys", (_name, create) => {
    const { handle, get, min, max } = create(createCapacitor());

    press(handle, "Home");
    expect(get()).toBe(min);
    for (const key of ["ArrowRight", "ArrowUp", "PageUp"]) {
      const before = get();
      press(handle, key);
      expect(get(), key).toBeGreaterThan(before);
    }
    for (const key of ["ArrowLeft", "ArrowDown", "PageDown"]) {
      const before = get();
      press(handle, key);
      expect(get(), key).toBeLessThan(before);
    }
    press(handle, "End");
    expect(get()).toBe(max);
    press(handle, "ArrowRight");
    expect(get()).toBe(max);
  });

  it("change the plate size once per drag step, without echoing it back", () => {
    const capacitor = createCapacitor();
    const handle = new PlateAreaDragHandleNode(capacitor, transform);
    let changes = 0;
    capacitor.plateSizeProperty.lazyLink(() => changes++);

    capacitor.setPlateWidth(PLATE_WIDTH_RANGE.max);
    expect(changes).toBe(1);
    press(handle, "ArrowLeft");
    expect(changes).toBe(2);
  });

  it("are named by a Property, so that the name follows the language", () => {
    const nameProperty = StringManager.getInstance().getCapacitorStrings().separationStringProperty;
    const valueProperty: TProperty<number> = new NumberProperty(PLATE_SEPARATION_RANGE.max);
    const arrow = new DragHandleArrowNode({
      valueProperty,
      range: PLATE_SEPARATION_RANGE,
      toDisplayValue: (value) => value,
      unitsProperty: StringManager.getInstance().getUnitStrings().millimetersStringProperty,
      accessibleName: nameProperty,
    });
    const original = nameProperty.value;
    const settable = nameProperty as unknown as TProperty<string>;
    try {
      settable.value = "écartement";
      expect(arrow.accessibleName).toBe("écartement");
      expect(arrow.ariaLabel ?? "écartement").toBe("écartement");
    } finally {
      settable.value = original;
    }
  });
});

function minMax({ min, max }: { min: number; max: number }): { min: number; max: number } {
  return { min, max };
}
