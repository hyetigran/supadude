import Phaser from "phaser";
import { solidBottom, type HazardEvent, type PowerEvent, type SolidEvent } from "./Level";
import { createObjectImage } from "./ObjectArt";
import {
  PIT_FLOOR, SIDEWALK_DEPTH, coinPlacement, finishGatePlacement, hazardPlacements, jumpOrbPlacement, trampolinePlacement,
} from "./ObjectFit";
import { createTrafficSprite } from "./TrafficArt";
import { snapToPixel } from "./Viewport";
import { COIN_RADIUS, DEPTH_TRACK } from "./VisualScale";

/**
 * Art for everything on the track, shared by play and the Level Creator.
 * Each function returns a container at x = 0 with its height already set; the caller places it along the street.
 */

export interface SolidArt {
  object: Phaser.GameObjects.Container;
  wheels: Phaser.GameObjects.Image[];
  wheelRadius: number;
  powerLabel?: Phaser.GameObjects.Text;
}

export function createSolidArt(scene: Phaser.Scene, groundY: number, solid: SolidEvent): SolidArt {
  const { width: w, height: h } = solid;
  const shadow = scene.add.graphics();
  shadow.fillStyle(0x172033, 0.18);
  shadow.fillEllipse(0, 1, w + 12, 10);
  const { rig, wheels, wheelRadius } = createTrafficSprite(scene, solid);
  const object = scene.add.container(0, snapToPixel(groundY - solidBottom(solid)), [shadow, rig]).setDepth(DEPTH_TRACK);
  const powerLabel = solid.power ? scene.add.text(0, -h - 16,
    `${solid.power.toUpperCase()} ↓`, {
      fontFamily: "Arial, sans-serif", fontSize: "10px", fontStyle: "bold",
      color: solid.power === "fire" ? "#991b1b" : solid.power === "water" ? "#1e40af" : "#854d0e", backgroundColor: "#fffbeb",
      padding: { x: 5, y: 3 },
    }).setOrigin(0.5) : undefined;
  if (powerLabel) object.add(powerLabel);
  return { object, wheels, wheelRadius, powerLabel };
}

export function createHazardArt(scene: Phaser.Scene, groundY: number, hazard: HazardEvent): Phaser.GameObjects.Container {
  const parts: Phaser.GameObjects.GameObject[] = [];
  if (hazard.kind === "constructionPit") {
    // The level's pit width cuts the sidewalk; the slab art only frames it.
    const gap = scene.add.graphics();
    gap.fillStyle(0x261b17); gap.fillRect(-hazard.width / 2 - 2, -SIDEWALK_DEPTH, hazard.width + 4, SIDEWALK_DEPTH + PIT_FLOOR);
    gap.fillStyle(0x3b2b24); gap.fillRect(-hazard.width / 2 - 2, PIT_FLOOR - 5, hazard.width + 4, 5);
    gap.lineStyle(1.5, 0x111111); gap.strokeRect(-hazard.width / 2 - 2, -SIDEWALK_DEPTH, hazard.width + 4, SIDEWALK_DEPTH + PIT_FLOOR);
    parts.push(gap);
  }
  for (const placement of hazardPlacements(hazard)) parts.push(createObjectImage(scene, placement));
  const object = scene.add.container(0, groundY - hazard.bottom, parts).setDepth(DEPTH_TRACK);
  if (hazard.bottom > 0) object.add(scene.add.text(0, -hazard.height - 17, "STAY LOW", { fontSize: "10px", fontFamily: "Arial", color: "#334155", backgroundColor: "#fffbeb", padding: { x: 4, y: 2 } }).setOrigin(0.5));
  return object;
}

export function createPowerArt(scene: Phaser.Scene, groundY: number, power: PowerEvent): { object: Phaser.GameObjects.Container; pad?: Phaser.GameObjects.Image } {
  const isPad = power.kind === "flightPad";
  const art = createObjectImage(scene, isPad ? trampolinePlacement() : jumpOrbPlacement());
  const label = scene.add.text(0, isPad ? -54 : -40, isPad ? "FLY · 4s" : "DOUBLE JUMP", {
    fontFamily: "Arial, sans-serif", fontSize: "10px", fontStyle: "bold", color: isPad ? "#075985" : "#92400e",
    backgroundColor: "#fffbeb", padding: { x: 5, y: 3 },
  }).setOrigin(0.5);
  const object = scene.add.container(0, isPad ? groundY : groundY - power.altitude, [art, label]).setDepth(DEPTH_TRACK + 1);
  return { object, pad: isPad ? art : undefined };
}

export function createCoinArt(scene: Phaser.Scene, groundY: number, altitude: number): Phaser.GameObjects.Container {
  return scene.add.container(0, groundY - altitude, [createObjectImage(scene, coinPlacement(COIN_RADIUS))]).setDepth(DEPTH_TRACK + 0.5);
}

export function createFinishArt(scene: Phaser.Scene, groundY: number): Phaser.GameObjects.Container {
  return scene.add.container(0, groundY, [createObjectImage(scene, finishGatePlacement())]).setDepth(DEPTH_TRACK);
}
