/**
 * WorldBounds.ts
 *
 * The rectangle, in model coordinates, that draggable objects are confined to.
 *
 * The bounds start empty and are filled in by the ScreenView once it knows its
 * visible bounds — until then `getClosest` constrains nothing. That is the same
 * bootstrapping order the Java sim used, and it is why every draggable position
 * is a {@link WorldPositionProperty}, which re-clamps itself whenever the bounds
 * change (on a window resize, say).
 *
 * Ported from `model/WorldBounds.java`.
 */

import { Property } from "scenerystack/axon";
import { Bounds2, Vector3 } from "scenerystack/dot";
import { WORLD_DRAG_MARGIN } from "../../CapacitorLabConstants.ts";

export class WorldBounds extends Property<Bounds2> {
  public constructor() {
    super(Bounds2.NOTHING);
  }

  /** True before the ScreenView has reported its visible bounds. */
  public isEmpty(): boolean {
    return this.value.isEmpty() || this.value.width === 0 || this.value.height === 0;
  }

  public containsPoint(point: Vector3): boolean {
    return this.value.containsCoordinates(point.x, point.y);
  }

  /**
   * The point inside the bounds nearest to `point`, keeping at least
   * `WORLD_DRAG_MARGIN` clear of every edge so a dragged object never sits flush
   * against one. Given `objectBounds`, the extent of an object relative to that
   * point, the whole object is kept inside too. z is passed through: the bounds
   * are a 2D projection and say nothing about depth.
   */
  public getClosest(point: Vector3, objectBounds: Bounds2 = Bounds2.point(0, 0)): Vector3 {
    if (this.isEmpty()) {
      return point;
    }
    const bounds = this.value;
    const margin = WORLD_DRAG_MARGIN;
    const minX = Math.max(bounds.minX + margin, bounds.minX - objectBounds.minX);
    const maxX = Math.min(bounds.maxX - margin, bounds.maxX - objectBounds.maxX);
    const minY = Math.max(bounds.minY + margin, bounds.minY - objectBounds.minY);
    const maxY = Math.min(bounds.maxY - margin, bounds.maxY - objectBounds.maxY);
    return new Vector3(Math.max(Math.min(point.x, maxX), minX), Math.max(Math.min(point.y, maxY), minY), point.z);
  }
}
