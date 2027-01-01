import Phaser from "phaser";
import { ROBBER_HEALTH, type BattleFrame } from "./RobberBattle";
import type { CarPower } from "./Level";
import { DEPTH_TRACK, DEPTH_HUD } from "./VisualScale";
import { ROBBER_DISPLAY_HEIGHT, ROBBER_SCALE, robberPose } from "./RobberFit";
import walkMeta from "../../assets/art/robber/robber-walk.json";
import walkSheetUrl from "../../assets/art/robber/robber-walk.png";

const WALK_TEXTURE = "robber-walk";
const HEALTH_BAR_WIDTH = 36;

export function preloadRobbers(scene: Phaser.Scene): void {
  const { frameW, frameH, frameCount } = walkMeta.sheet;
  scene.load.spritesheet(WALK_TEXTURE, walkSheetUrl, { frameWidth: frameW, frameHeight: frameH, endFrame: frameCount - 1 });
}

export class BattleField {
  private readonly graphics: Phaser.GameObjects.Graphics;
  /** One sprite per robber slot, reused between fights. */
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];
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
    for (const sprite of this.sprites) sprite.setVisible(false);
    this.status.setVisible(!!frame);
    this.controls.setVisible(!!frame);
    if (!frame) return;
    const g = this.graphics;
    this.controls.setText(`A / D / ← / →: MOVE · SPACE / TAP: JUMP · F / X: SHOOT\n${frame.difficulty === "easy" ? "EASY — HOLD JUMP TO REPEAT AND CHAIN BOUNCES" : frame.jumpReady ? "JUMP READY — RELEASE AND PRESS TO JUMP" : frame.jumpHeight > 0 ? "ONE STOMP PER JUMP" : "LANDING RECOVERY — KEEP MOVING"}`);
    this.controls.setY(425);
    this.status.setText(frame.outcome === "won" ? "ROBBERS DEFEATED!" : dead ? "CAUGHT!" :
      `ROBBER FIGHT · ${frame.difficulty.toUpperCase()} · HEALTH ${"♥".repeat(frame.health)}${"♡".repeat(3 - frame.health)}  ·  ${frame.robbers.filter(r => r.health > 0).length} LEFT`);
    for (const [index, robber] of frame.robbers.entries()) {
      if (robber.health <= 0) continue;
      const x = robber.x, y = this.groundY + robber.y;
      if (robber.attack === "windup") {
        g.lineStyle(3, 0xf87171, 0.9); g.strokeCircle(x, y, 52);
        g.fillStyle(0xf87171, 0.12); g.fillCircle(x, y, 52);
      }
      g.fillStyle(0x172033, 0.2); g.fillEllipse(x, y + 3, 36, 8);
      const pose = robberPose(robber, frame.playerX);
      // setFlipX mirrors about the cell centre, which would shift the off-centre torso away from the hitbox.
      this.sprite(index).setPosition(x, y).setFrame(pose.frame).setAngle(pose.angle)
        .setScale(pose.flipX ? -ROBBER_SCALE : ROBBER_SCALE, ROBBER_SCALE).setVisible(true);
      const barY = y - ROBBER_DISPLAY_HEIGHT - 10;
      g.fillStyle(0x172033); g.fillRect(x - HEALTH_BAR_WIDTH / 2, barY, HEALTH_BAR_WIDTH, 5);
      g.fillStyle(0xf87171); g.fillRect(x - HEALTH_BAR_WIDTH / 2, barY, HEALTH_BAR_WIDTH * robber.health / ROBBER_HEALTH, 5);
    }
    if (frame.shot) {
      g.lineStyle(4, power === "fire" ? 0xf97316 : power === "water" ? 0x38bdf8 : 0xfacc15);
      g.lineBetween(frame.playerX, this.groundY + frame.playerY - 18 - frame.jumpHeight, frame.shot.x, this.groundY + frame.shot.y);
    }
  }

  private sprite(index: number): Phaser.GameObjects.Sprite {
    const { sheet, anchors } = walkMeta;
    return this.sprites[index] ??= this.scene.add.sprite(0, 0, WALK_TEXTURE, 0)
      .setOrigin(anchors.torsoX / sheet.frameW, anchors.groundY / sheet.frameH)
      .setDepth(DEPTH_TRACK + 1);
  }
}
