import Phaser from "phaser";
import { BAG_LANDED_SECONDS, ROBBER_HEALTH, type BattleFrame } from "./RobberBattle";
import type { CarPower } from "./Level";
import { DEPTH_TRACK, DEPTH_HUD, DEPTH_PLAYER } from "./VisualScale";
import { BAG_SCALE, CARRIED_BAG, ROBBER_DISPLAY_HEIGHT, ROBBER_SCALE, robberPose } from "./RobberFit";
import walkMeta from "../../assets/art/robber/robber-walk.json";
import walkSheetUrl from "../../assets/art/robber/robber-walk.png";
import attackMeta from "../../assets/art/robber/robber-attack.json";
import attackSheetUrl from "../../assets/art/robber/robber-attack.png";
import bagMeta from "../../assets/art/robber/money-bag.json";
import bagUrl from "../../assets/art/robber/money-bag.png";

const SHEETS = {
  walk: { key: "robber-walk", url: walkSheetUrl, meta: walkMeta },
  attack: { key: "robber-attack", url: attackSheetUrl, meta: attackMeta },
};
const BAG_TEXTURE = "money-bag";
const BAG_SPIN_DEGREES_PER_SECOND = 420;
/** Back to front: shadows and bars, carried bags, robbers, warnings, thrown bags. */
const DEPTH_CARRIED_BAG = DEPTH_TRACK + 1.1;
const DEPTH_ROBBER = DEPTH_TRACK + 1.2;
const DEPTH_WARNING = DEPTH_TRACK + 1.3;
const DEPTH_THROWN_BAG = DEPTH_PLAYER + 0.1;
const HEALTH_BAR_WIDTH = 36;

export function preloadRobbers(scene: Phaser.Scene): void {
  for (const { key, url, meta } of Object.values(SHEETS)) {
    const { frameW, frameH, frameCount } = meta.sheet;
    scene.load.spritesheet(key, url, { frameWidth: frameW, frameHeight: frameH, endFrame: frameCount - 1 });
  }
  scene.load.image(BAG_TEXTURE, bagUrl);
}

/** A standing robber facing left, for showing where a battle is. */
export function createRobberImage(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const { key, meta } = SHEETS.walk;
  return scene.add.image(0, 0, key, 0).setOrigin(meta.anchors.torsoX / meta.sheet.frameW, meta.anchors.groundY / meta.sheet.frameH)
    .setScale(-ROBBER_SCALE, ROBBER_SCALE);
}

export class BattleField {
  private readonly graphics: Phaser.GameObjects.Graphics;
  /** Pools, one entry per robber or thrown bag, reused between fights. */
  private readonly robbers: { body: Phaser.GameObjects.Sprite; bag: Phaser.GameObjects.Image; warning: Phaser.GameObjects.Text }[] = [];
  private readonly thrownBags: Phaser.GameObjects.Image[] = [];
  private readonly status: Phaser.GameObjects.Text;
  private readonly controls: Phaser.GameObjects.Text;
  constructor(private readonly scene: Phaser.Scene, private readonly groundY: number) {
    this.graphics = scene.add.graphics().setDepth(DEPTH_TRACK + 1);
    this.status = scene.add.text(400, 100, "", { fontFamily: "Arial", fontSize: "20px", fontStyle: "bold",
      color: "#ffffff", backgroundColor: "#7f1d1d", padding: { x: 12, y: 6 }, align: "center" }).setOrigin(0.5).setDepth(DEPTH_HUD);
    this.controls = scene.add.text(400, 435, "A / D / ← / →: MOVE  ·  SPACE / TAP: JUMP ON ROBBERS  ·  F / X: SHOOT", {
      fontFamily: "Arial", fontSize: "12px", align: "center", color: "#ffffff", backgroundColor: "#172033", padding: { x: 8, y: 4 },
    }).setOrigin(0.5).setDepth(DEPTH_HUD);
  }
  render(frame: BattleFrame | null, power: CarPower | null, dead: boolean): void {
    this.graphics.clear();
    for (const { body, bag, warning } of this.robbers) for (const part of [body, bag, warning]) part.setVisible(false);
    for (const bag of this.thrownBags) bag.setVisible(false);
    this.status.setVisible(!!frame);
    this.controls.setVisible(!!frame);
    if (!frame) return;
    const g = this.graphics;
    this.controls.setText(`A / D / ← / →: MOVE · SPACE / TAP: JUMP BAGS AND STOMP ROBBERS · F / X: SHOOT\n${frame.difficulty === "easy" ? "EASY — HOLD JUMP TO REPEAT AND CHAIN BOUNCES" : frame.jumpReady ? "JUMP READY — RELEASE AND PRESS TO JUMP" : frame.jumpHeight > 0 ? "ONE STOMP PER JUMP" : "LANDING RECOVERY — KEEP MOVING"}`);
    this.controls.setY(425);
    this.status.setText(frame.outcome === "won" ? "ROBBERS DEFEATED!" : dead ? "CAUGHT!" :
      `ROBBER FIGHT · ${frame.difficulty.toUpperCase()} · HEALTH ${"♥".repeat(frame.health)}${"♡".repeat(3 - frame.health)}  ·  ${frame.robbers.filter(r => r.health > 0).length} LEFT`);
    for (const [index, robber] of frame.robbers.entries()) {
      if (robber.health <= 0) continue;
      const x = robber.x, y = this.groundY + robber.y;
      g.fillStyle(0x172033, 0.2); g.fillEllipse(x, y + 3, 36, 8);
      const pose = robberPose(robber, frame.playerX, frame.difficulty);
      const { body, bag, warning } = this.robber(index);
      const mirror = pose.flipX ? -1 : 1;
      const { key, meta } = SHEETS[pose.sheet];
      // setFlipX mirrors about the cell centre, which would shift the off-centre torso away from the hitbox.
      body.setTexture(key, pose.frame).setOrigin(meta.anchors.torsoX / meta.sheet.frameW, meta.anchors.groundY / meta.sheet.frameH)
        .setPosition(x, y).setAngle(pose.angle).setScale(mirror * ROBBER_SCALE, pose.scaleY * ROBBER_SCALE).setVisible(true);
      bag.setPosition(x - mirror * CARRIED_BAG.behind, y - CARRIED_BAG.height * pose.scaleY)
        .setAngle(-mirror * 12).setVisible(pose.showCarriedBag);
      warning.setPosition(x, y - ROBBER_DISPLAY_HEIGHT - 14).setVisible(robber.attack === "windup");
      const barY = y - ROBBER_DISPLAY_HEIGHT - 10;
      g.fillStyle(0x172033); g.fillRect(x - HEALTH_BAR_WIDTH / 2, barY, HEALTH_BAR_WIDTH, 5);
      g.fillStyle(0xf87171); g.fillRect(x - HEALTH_BAR_WIDTH / 2, barY, HEALTH_BAR_WIDTH * robber.health / ROBBER_HEALTH, 5);
    }
    for (const [index, bag] of frame.bags.entries()) {
      const landed = bag.landedSeconds;
      if (landed === null) { g.fillStyle(0x172033, 0.25); g.fillEllipse(bag.x, this.groundY + 3, 22, 6); }
      this.thrownBag(index).setPosition(bag.x, this.groundY - bag.height)
        .setAngle(Math.sign(bag.velocityX) * bag.age * BAG_SPIN_DEGREES_PER_SECOND)
        .setAlpha(landed === null ? 1 : Math.max(0, 1 - landed / BAG_LANDED_SECONDS)).setVisible(true);
    }
    if (frame.shot) {
      g.lineStyle(4, power === "fire" ? 0xf97316 : power === "water" ? 0x38bdf8 : 0xfacc15);
      g.lineBetween(frame.playerX, this.groundY + frame.playerY - 18 - frame.jumpHeight, frame.shot.x, this.groundY + frame.shot.y);
    }
  }

  private robber(index: number) {
    return this.robbers[index] ??= {
      body: this.scene.add.sprite(0, 0, SHEETS.walk.key, 0).setDepth(DEPTH_ROBBER),
      bag: this.bagImage(DEPTH_CARRIED_BAG),
      warning: this.scene.add.text(0, 0, "!", { fontFamily: "Arial", fontSize: "30px", fontStyle: "bold",
        color: "#f97316", stroke: "#172033", strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(DEPTH_WARNING),
    };
  }

  private thrownBag(index: number): Phaser.GameObjects.Image {
    return this.thrownBags[index] ??= this.bagImage(DEPTH_THROWN_BAG);
  }

  private bagImage(depth: number): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, BAG_TEXTURE).setScale(BAG_SCALE).setDepth(depth)
      .setOrigin(bagMeta.anchors.centerX / bagMeta.width, bagMeta.anchors.centerY / bagMeta.height);
  }
}
