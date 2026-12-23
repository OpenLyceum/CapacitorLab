/**
 * WorldPositionProperty.ts
 *
 * Position of a draggable object, clamped to the play area.
 *
 * Clamping happens on write rather than in the drag listener, so every writer —
 * pointer drag, keyboard drag, reset — gets it for free, and the property also
 * re-clamps itself when the play area changes size. Used by the voltmeter body
 * and probes, the E-field detector body and probe, and all three bar meters.
 *
 * Ported from `model/WorldLocationProperty.java`.
 */

import { Property } from "scenerystack/axon";
import type { Bounds2, Vector3 } from "scenerystack/dot";
import type { WorldBounds } from "./WorldBounds.js";

export class WorldPositionProperty extends Property<Vector3> {
  private readonly worldBounds: WorldBounds;
  private readonly onBoundsChanged: () => void;

  /** Extent of the object relative to its position, or null to confine the position alone. */
  private getObjectBounds: (() => Bounds2) | null = null;

  public constructor(worldBounds: WorldBounds, position: Vector3) {
    super(position);
    this.worldBounds = worldBounds;

    // A resize can leave an object outside the new play area; re-writing the
    // current value pushes it back in through the clamp below.
    this.onBoundsChanged = () => {
      this.set(this.value);
    };
    worldBounds.link(this.onBoundsChanged);
  }

  public override dispose(): void {
    this.worldBounds.unlink(this.onBoundsChanged);
    super.dispose();
  }

  /**
   * Keeps the whole object in the play area, not only the point that positions
   * it. The size comes from the view, which is the only place that knows it, and
   * is re-read on every write because readouts and translations change it.
   */
  public confineObject(getObjectBounds: () => Bounds2): void {
    this.getObjectBounds = getObjectBounds;
    this.set(this.value);
  }

  public override get value(): Vector3 {
    return super.value;
  }

  /** Property's own `value` setter bypasses `set`, which would skip the clamp. */
  public override set value(position: Vector3) {
    this.set(position);
  }

  public override set(position: Vector3): void {
    super.set(this.worldBounds.getClosest(position, this.getObjectBounds?.()));
  }
}
