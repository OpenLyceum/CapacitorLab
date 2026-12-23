/**
 * CapacitorShapes.ts
 *
 * 2D projections of a capacitor's parts, in view coordinates, used to answer the
 * questions the meters ask: is the voltmeter probe touching the top plate? is the
 * E-field probe inside the dielectric, or in the air beside it?
 *
 * The "occluded" variants subtract the top plate, because the top plate is drawn
 * in front of everything else — a probe over that region is touching the top
 * plate, not what lies behind it.
 *
 * Ported from `shapes/CapacitorShapeCreator.java`.
 */

import type { Vector2 } from "scenerystack/dot";
import type { Shape } from "scenerystack/kite";
import type { CapacitorLike } from "../CapacitorLike.js";
import type { CLModelViewTransform3D } from "../CLModelViewTransform3D.js";
import { BoxShapes } from "./BoxShapes.ts";

export class CapacitorShapes {
  private readonly capacitor: CapacitorLike;
  private readonly boxShapes: BoxShapes;

  public constructor(capacitor: CapacitorLike, modelViewTransform: CLModelViewTransform3D) {
    this.capacitor = capacitor;
    this.boxShapes = new BoxShapes(modelViewTransform);
  }

  // ── Parts ───────────────────────────────────────────────────────────────────

  public createTopPlateShape(): Shape {
    const { position } = this.capacitor;
    return this.boxShapes.createBoxShape(
      position.x,
      this.capacitor.getTopPlateCenter().y,
      position.z,
      this.capacitor.plateSizeProperty.value,
    );
  }

  public createBottomPlateShape(): Shape {
    const { position } = this.capacitor;
    return this.boxShapes.createBoxShape(
      position.x,
      position.y + this.capacitor.plateSeparationProperty.value / 2,
      position.z,
      this.capacitor.plateSizeProperty.value,
    );
  }

  /** The dielectric slab, wherever it currently sits — possibly mostly outside the plates. */
  public createDielectricShape(): Shape {
    const { position } = this.capacitor;
    const size = this.capacitor.getDielectricSize();
    return this.boxShapes.createBoxShape(
      position.x + this.capacitor.dielectricOffsetProperty.value,
      position.y - size.height / 2,
      position.z,
      size,
    );
  }

  /** The whole volume between the plates, regardless of what fills it. */
  public createBetweenPlatesShape(): Shape {
    const { position } = this.capacitor;
    return this.boxShapes.createBoxShape(
      position.x,
      position.y - this.capacitor.plateSeparationProperty.value / 2,
      position.z,
      this.capacitor.getDielectricSize(),
    );
  }

  // ── Occluded variants, for probe hit-testing ────────────────────────────────

  public createTopPlateShapeOccluded(): Shape {
    return this.createTopPlateShape();
  }

  public createBottomPlateShapeOccluded(): Shape {
    return this.createBottomPlateShape().shapeDifference(this.createTopPlateShape());
  }

  // ── Point tests, for the E-field probe ──────────────────────────────────────
  // Each region is tested shape by shape instead of through one constructed
  // outline: with the slab fully out, kite's difference of the gap and an empty
  // shape is itself empty, which would leave the gap holding nothing at all.

  /** Is a view-frame point in the visible part of the gap that the dielectric fills? */
  public isPointInDielectricBetweenPlates(viewPoint: Vector2): boolean {
    return this.isPointInVisibleGap(viewPoint) && this.isPointInInsertedDielectric(viewPoint);
  }

  /** Is a view-frame point in the visible part of the gap that the dielectric has vacated? */
  public isPointInAirBetweenPlates(viewPoint: Vector2): boolean {
    return this.isPointInVisibleGap(viewPoint) && !this.isPointInInsertedDielectric(viewPoint);
  }

  private isPointInVisibleGap(viewPoint: Vector2): boolean {
    return (
      this.createBetweenPlatesShape().containsPoint(viewPoint) &&
      !this.createTopPlateShapeOccluded().containsPoint(viewPoint)
    );
  }

  /**
   * A slab withdrawn past the plate's edge is out of the gap altogether, even
   * though its projection still overlaps the gap's right-hand face.
   */
  private isPointInInsertedDielectric(viewPoint: Vector2): boolean {
    return (
      this.capacitor.dielectricOffsetProperty.value < this.capacitor.getPlateWidth() &&
      this.createDielectricShape().containsPoint(viewPoint)
    );
  }
}
