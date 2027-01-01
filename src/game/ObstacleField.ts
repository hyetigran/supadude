import { VIEWPORT, snapToPixel } from "./Viewport";
import Phaser from "phaser";
import { solidWorldX, type HazardEvent, type Level, type SolidEvent } from "./Level";
import { type RunnerFrame } from "./Runner";
import { DEPTH_TRACK } from "./VisualScale";
import { createFinishArt, createHazardArt, createPowerArt, createSolidArt } from "./TrackArt";
import { wheelRotation } from "./TrafficFit";
import { createObjectImage, objectTextureKey } from "./ObjectArt";
import { hazardPlacements, trampolinePlacement, trashcanLidOffsetY, trashcanLidPlacement, type TrampolineState } from "./ObjectFit";

interface TrackObject {
  x: number;
  object: Phaser.GameObjects.Container;
  solid?: SolidEvent;
  powerId?: string;
  hazardId?: string;
  powerLabel?: Phaser.GameObjects.Text;
  wheels?: Phaser.GameObjects.Image[];
  wheelRadius?: number;
  hazard?: HazardEvent;
  pad?: Phaser.GameObjects.Image;
}

const TRAMPOLINE_BOUNCE: readonly [TrampolineState, number][] = [["trampoline-compressed", 90], ["trampoline-rebound", 140], ["trampoline", 0]];

/** The same world positions drive traffic collision and its approaching artwork. */
export class ObstacleField {
  private readonly objects: TrackObject[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly groundY: number,
    private readonly characterX: number,
    level: Level,
  ) {
    for (const solid of level.solids) this.createCar(solid);
    for (const hazard of level.hazards) this.createHazard(hazard);
    for (const power of level.powers ?? []) {
      this.objects.push({ x: power.x, powerId: power.id, ...createPowerArt(scene, groundY, power) });
    }
    this.objects.push({ x: level.length, object: createFinishArt(scene, groundY) });
  }

  /** Squash and rebound the trampoline mat when Supa Dude launches from it. */
  bouncePad(powerId: string): void {
    const pad = this.objects.find((item) => item.powerId === powerId)?.pad;
    if (!pad) return;
    let delay = 0;
    for (const [state, duration] of TRAMPOLINE_BOUNCE) {
      this.scene.time.delayedCall(delay, () => pad.setTexture(objectTextureKey(this.scene, trampolinePlacement(state))));
      delay += duration;
    }
  }

  /** A cleared Trash Can throws its lid; other hazards just disappear. */
  popLid(hazardId: string, distance: number): void {
    const item = this.objects.find((candidate) => candidate.hazardId === hazardId);
    if (item?.hazard?.kind !== "trashCan") return;
    const canScale = hazardPlacements(item.hazard)[0].scale;
    const lid = createObjectImage(this.scene, trashcanLidPlacement(canScale));
    const container = this.scene.add.container(this.characterX + item.x - distance, this.groundY + trashcanLidOffsetY(canScale), [lid])
      .setDepth(DEPTH_TRACK + 0.5);
    this.scene.tweens.add({ targets: container, y: container.y - 46, x: container.x + 26, angle: 200, alpha: 0, duration: 520,
      ease: "Quad.easeOut", onComplete: () => container.destroy() });
  }

  render(frame: RunnerFrame): void {
    for (const item of this.objects) {
      const worldX = item.solid ? solidWorldX(item.solid, frame.renderDistance) : item.x;
      // Art snaps to whole device pixels so its outlines are never resampled between frames.
      const screenX = snapToPixel(this.characterX + worldX - frame.renderDistance);
      item.object.setPosition(screenX, item.object.y).setVisible(!frame.battle && screenX > -180 && screenX < VIEWPORT.width + 180 && !frame.clearedHazardIds.includes(item.hazardId ?? ""));
      item.object.setAlpha(item.powerId && frame.usedPowerIds.includes(item.powerId) ? 0.3 : 1);
      item.powerLabel?.setAlpha(frame.usedCarIds.includes(item.solid?.id ?? "") ? 0.3 : 1);
      if (item.solid && item.wheelRadius) {
        const rotation = wheelRotation(worldX, item.solid.x, item.wheelRadius);
        for (const wheel of item.wheels ?? []) wheel.rotation = rotation;
      }
    }
  }

  private createCar(solid: SolidEvent): void {
    this.objects.push({ x: solid.x, solid, ...createSolidArt(this.scene, this.groundY, solid) });
  }

  private createHazard(hazard: HazardEvent): void {
    this.objects.push({ x: hazard.x, hazardId: hazard.id, hazard, object: createHazardArt(this.scene, this.groundY, hazard) });
  }
}
