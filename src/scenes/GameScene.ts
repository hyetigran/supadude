import { VIEWPORT, RENDER_SCALE } from "../game/Viewport";
import { TouchControls } from "../game/TouchControls";
import Phaser from "phaser";
import { CollectibleField } from "../game/CollectibleField";
import { InputManager } from "../game/InputManager";
import { KeyboardAdapter } from "../game/KeyboardAdapter";
import { type Level } from "../game/Level";
import { defaultQASettings, forNewLevel, qaLevel, qaTuning } from "../game/QASettings";
import { PUBLISHED_LEVELS, type PublishedLevel } from "../game/PublishedLevels";
import { LevelSelect } from "./LevelSelect";
import { BattleField, preloadRobbers } from "../game/BattleField";
import type { BattleFrame } from "../game/RobberBattle";
import { QAPanel } from "./QAPanel";
import { ObstacleField } from "../game/ObstacleField";
import { preloadTraffic } from "../game/TrafficArt";
import { preloadObjects } from "../game/ObjectArt";
import { CONTACT_SHADOW_KEY, SceneryLayer, preloadScenery } from "../game/SceneryArt";
import { cloudStrip, streetStrip } from "../game/SceneryFit";
import contactShadowMeta from "../../assets/art/scenery/contact-shadow.json";
import { type Difficulty } from "../game/Difficulty";
import { Runner, type RunnerEvent, type RunnerFrame } from "../game/Runner";
import { Sfx } from "../game/Sfx";
import {
  DEPTH_BACKGROUND,
  DEPTH_HUD,
  DEPTH_PLAYER,
  DEPTH_SCENERY,
  PLAYER_SHADOW_HEIGHT,
  PLAYER_SHADOW_WIDTH,
  PLAYER_SIZE,
  groundYForViewport,
} from "../game/VisualScale";
import { formatCompletionTime } from "../game/formatCompletionTime";
import { Fx } from "./Fx";
import { PauseOverlay } from "./PauseOverlay";
import heroRunSheetUrl from "../../assets/art/hero/mc-run.png";
import heroRunMeta from "../../assets/art/hero/mc-run.json";

const CHARACTER_X = 180;
const HERO_RUN_TEXTURE = "hero-run";
const HERO_RUN_ANIM = "hero-run";
/** On-screen height of a full sheet cell; the figure itself is ~64px head-to-feet, cars are 48px. */
const HERO_CELL_DISPLAY_HEIGHT = 82;
/** Stride cell held while airborne (no jump/flight animations exist yet). */
const HERO_AIR_FRAME = 0;
/** Closest run frame to standing; held while he is still in a battle, until mc-idle exists. */
const HERO_STAND_FRAME = 6;
const BACKGROUND_TEXTURE = "neighborhood-road";
/** Houses sit in the grass verge, this far above the ground line. */
const SCENERY_BASE_OFFSET = 29;
/**
 * Scroll speed of each backdrop layer relative to the road. The houses sit just across a flat-coloured
 * lawn, so they move at half speed; the curb is the only seam between speeds. Clouds drift far behind.
 */
const STREET_PARALLAX = 0.5;
const CLOUD_PARALLAX = 0.08;
const TEXTURE_WIDTH = 960;

const SKY_COLOR = 0xd7eaf0;
const TRACK_EDGE_COLOR = 0xf4c76b;
const PLAYER_OUTLINE_COLOR = 0xf8fafc;
/** The contact-shadow art is opaque; this is the strength the old flat ellipse had. */
const PLAYER_SHADOW_ALPHA = 0.42;
const COIN_BURST_COLOR = 0xffd166;
const DEATH_BURST_COLOR = 0xff4d8d;
const RESTART_BURST_COLOR = 0x67e8f9;

const HUD_COLOR = 0x0f172a;
const HUD_TEXT_COLOR = "#f8fafc";
const HUD_FONT = "Arial, Helvetica, sans-serif";
const TEXT_RESOLUTION = RENDER_SCALE;
const PROGRESS_HEIGHT = 7;
const PAUSE_BUTTON_SIZE = 44;
const PAUSE_BUTTON_PAD = 12;

interface GameSceneData {
  /** Opens on the menu by default. */
  screen?: "menu" | "difficulty" | "play";
  practiceBattle?: string;
}

/**
 * Single-plane auto-runner with jumping and optional powered shooting. Runner owns every gameplay decision;
 * this Scene translates keyboard/pointer input into held Jump state and turns
 * immutable RunnerFrame snapshots into Phaser presentation.
 */
export class GameScene extends Phaser.Scene {
  private qaSettings = defaultQASettings();
  private published: PublishedLevel = PUBLISHED_LEVELS[0];
  private level!: Level;
  private readonly levelSelect = new LevelSelect();
  private readonly qaPanel = new QAPanel();
  private qaOpen = false;
  private choosingLevel = false;
  private qaButton?: Phaser.GameObjects.Text;
  private difficulty: Difficulty = "normal";
  private runner!: Runner;
  private frame!: RunnerFrame;
  private playerInput!: InputManager;
  private touchControls?: TouchControls;
  private keyboardAdapter?: KeyboardAdapter;
  private battleField!: BattleField;
  private obstacleField!: ObstacleField;
  private collectibleField!: CollectibleField;
  private pauseOverlay!: PauseOverlay;
  private fx!: Fx;
  private readonly sfx = new Sfx();

  private background?: Phaser.GameObjects.TileSprite;
  private scenery?: SceneryLayer;
  private clouds?: SceneryLayer;
  private player?: Phaser.GameObjects.Container;
  private heroSprite?: Phaser.GameObjects.Sprite;
  private powerAura?: Phaser.GameObjects.Arc;
  private carPowerText?: Phaser.GameObjects.Text;
  private playerShadow?: Phaser.GameObjects.Image;
  /** Image scale that makes the shadow's opaque oval PLAYER_SHADOW_WIDTH x PLAYER_SHADOW_HEIGHT. */
  private shadowBaseScale = { x: 1, y: 1 };
  private hudPanel?: Phaser.GameObjects.Rectangle;
  private hudText?: Phaser.GameObjects.Text;
  private progressFill?: Phaser.GameObjects.Rectangle;
  private abilityText?: Phaser.GameObjects.Text;
  private pauseButton?: Phaser.GameObjects.Container;

  private groundY = 0;
  private isPaused = true;
  private isComplete = false;
  private reducedMotion = false;

  private readonly handlePointerDown = (pointer: Phaser.Input.Pointer): void =>
    this.playerInput.press("jump", `pointer-${pointer.id}`);
  private readonly handlePointerUp = (pointer: Phaser.Input.Pointer): void =>
    this.playerInput.release("jump", `pointer-${pointer.id}`);

  constructor() {
    super("GameScene");
  }

  preload(): void {
    const { frameW, frameH } = heroRunMeta.sheet;
    this.load.spritesheet(HERO_RUN_TEXTURE, heroRunSheetUrl, {
      frameWidth: frameW,
      frameHeight: frameH,
      endFrame: heroRunMeta.sheet.frameCount - 1,
    });
    preloadTraffic(this);
    preloadObjects(this);
    preloadScenery(this);
    preloadRobbers(this);
  }

  create(data: GameSceneData = {}): void {
    this.cameras.main.setOrigin(0, 0).setZoom(RENDER_SCALE);
    this.qaOpen = false;
    this.level = qaLevel(this.qaSettings, this.published.level);
    this.runner = new Runner(this.level);
    this.frame = this.runner.step(0, { jumpHeld: false });
    this.playerInput = new InputManager();
    this.touchControls = new TouchControls(this.playerInput, this.game.canvas);
    this.pauseOverlay = new PauseOverlay(this);
    this.fx = new Fx(this);
    this.groundY = groundYForViewport(VIEWPORT.height);
    this.isPaused = true;
    this.isComplete = false;
    this.reducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.createBackgroundTexture();
    this.background = this.add
      .tileSprite(0, 0, VIEWPORT.width, VIEWPORT.height, BACKGROUND_TEXTURE)
      .setOrigin(0, 0)
      .setDepth(DEPTH_BACKGROUND);
    const sceneryGroundY = this.groundY - SCENERY_BASE_OFFSET;
    this.clouds = new SceneryLayer(this, cloudStrip(), "scenery-clouds", sceneryGroundY, DEPTH_SCENERY);
    this.scenery = new SceneryLayer(this, streetStrip(), "scenery-street", sceneryGroundY, DEPTH_SCENERY);

    this.battleField = new BattleField(this, this.groundY);
    this.obstacleField = new ObstacleField(this, this.groundY, CHARACTER_X, this.level);
    this.collectibleField = new CollectibleField(this, this.groundY, CHARACTER_X, this.level.coins, this.reducedMotion);
    this.player = this.createPlayerIcon();
    this.powerAura = this.add.circle(CHARACTER_X, this.groundY, 27, 0xef4444, 0.16)
      .setStrokeStyle(3, 0xef4444, 0.9).setDepth(DEPTH_PLAYER - 0.1).setVisible(false);
    const shadowBounds = contactShadowMeta.opaqueBounds;
    this.shadowBaseScale = {
      x: PLAYER_SHADOW_WIDTH / (shadowBounds.right - shadowBounds.left),
      y: PLAYER_SHADOW_HEIGHT / (shadowBounds.bottom - shadowBounds.top),
    };
    this.playerShadow = this.add
      .image(CHARACTER_X, this.groundY + 3, CONTACT_SHADOW_KEY)
      .setOrigin(contactShadowMeta.anchors.groundCenterX / contactShadowMeta.width,
        (shadowBounds.top + shadowBounds.bottom) / 2 / contactShadowMeta.height)
      .setDepth(DEPTH_PLAYER - 0.5);

    this.createHud();
    this.pauseButton = this.createPauseButton();
    this.qaButton = this.add.text(VIEWPORT.width - 112, 14, "QA", {
      fontFamily: HUD_FONT, fontSize: "18px", color: "#ffffff", backgroundColor: "#245764", padding: { x: 12, y: 10 },
    }).setDepth(DEPTH_HUD + 30).setInteractive({ useHandCursor: true });
    this.qaButton.on("pointerdown", (_p: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation(); this.openQA();
    });
    this.input.addPointer(1);
    this.renderFrame(this.frame);

    this.playerInput.on("pause", () => this.handlePause());
    if (this.input.keyboard) this.keyboardAdapter = new KeyboardAdapter(this.input.keyboard, this.playerInput);

    this.input.on("pointerdown", this.handlePointerDown);
    this.input.on("pointerup", this.handlePointerUp);
    this.input.on("pointerupoutside", this.handlePointerUp);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pauseOverlay.destroy();
      this.qaPanel.destroy();
      this.levelSelect.destroy();
      this.keyboardAdapter?.destroy();
      this.touchControls?.destroy();
      this.input.off("pointerdown", this.handlePointerDown);
      this.input.off("pointerup", this.handlePointerUp);
      this.input.off("pointerupoutside", this.handlePointerUp);
    });

    if (data.screen === "play") this.beginPlay(this.difficulty, data.practiceBattle);
    else if (data.screen === "difficulty") this.showDifficultyMenu();
    else this.showMainMenu();
  }

  /** Level Select when there is a choice to make, otherwise straight to Normal or Hard. */
  private showMainMenu(): void {
    if (PUBLISHED_LEVELS.length < 2) { this.showDifficultyMenu(); return; }
    this.choosingLevel = true;
    this.levelSelect.show(PUBLISHED_LEVELS, this.published.id, (published) => {
      if (published.id !== this.published.id) this.qaSettings = forNewLevel(this.qaSettings);
      this.published = published;
      this.scene.restart({ screen: "difficulty" });
    });
  }

  private showDifficultyMenu(): void {
    this.choosingLevel = false;
    this.pauseOverlay.show("start", (difficulty) => this.beginPlay(difficulty ?? "normal"), undefined,
      PUBLISHED_LEVELS.length > 1 ? { levelName: this.published.name, onLevels: () => this.showMainMenu() } : undefined);
  }

  update(_time: number, delta: number): void {
    this.touchControls?.update(!this.isPaused && !this.isComplete && this.frame.phase === "running", !!this.frame.battle, this.frame.carPower);
    if (this.isPaused || this.isComplete) {
      if (this.heroSprite?.anims.isPlaying) this.heroSprite.anims.pause();
      return;
    }

    const previousBattle = this.frame.battle;
    const upPressed = this.playerInput.consumePress("up");
    this.frame = this.runner.step(delta, {
      moveX: Number(this.playerInput.isHeld("right")) - Number(this.playerInput.isHeld("left")),
      jumpHeld: this.playerInput.isHeld("jump") || (!this.frame.battle && this.playerInput.isHeld("up")),
      jumpPressed: this.playerInput.consumePress("jump") || (!this.frame.battle && upPressed),
      shootPressed: this.playerInput.consumePress("shoot"),
    });

    for (const event of this.frame.events) this.handleRunnerEvent(event);
    if (previousBattle && this.frame.battle) this.showBattleHits(previousBattle, this.frame.battle);
    this.renderFrame(this.frame);
  }

  /** Makes damage unmistakable in both directions. */
  private showBattleHits(previous: BattleFrame, current: BattleFrame): void {
    if (current.health < previous.health) {
      this.sfx.play("hit");
      this.fx.shake(140, 0.008);
      this.fx.burst(current.playerX, this.groundY - current.jumpHeight - PLAYER_SIZE, DEATH_BURST_COLOR,
        { count: 14, lifespanMs: 360, speedMax: 180 });
      this.popText(current.playerX, this.groundY - current.jumpHeight - 78, "-1 ♥", "#ef4444");
    }
    for (const [index, robber] of current.robbers.entries()) {
      if (robber.health >= previous.robbers[index].health) continue;
      this.sfx.play("land");
      this.fx.burst(robber.x, this.groundY - PLAYER_SIZE, TRACK_EDGE_COLOR, { count: 10, lifespanMs: 300, speedMax: 150 });
      this.popText(robber.x, this.groundY - 82, robber.health <= 0 ? "KO!" : "POW!", "#facc15");
    }
  }

  private popText(x: number, y: number, message: string, color: string): void {
    const text = this.add.text(x, y, message, { fontFamily: "Arial", fontSize: "20px", fontStyle: "bold",
      color, stroke: "#172033", strokeThickness: 5 }).setOrigin(0.5).setDepth(DEPTH_HUD - 1);
    this.tweens.add({ targets: text, y: this.reducedMotion ? y : y - 26, alpha: 0, duration: 650, onComplete: () => text.destroy() });
  }

  private handleRunnerEvent(event: RunnerEvent): void {
    switch (event.type) {
      case "carPowerStarted":
        this.sfx.play("orb");
        this.fx.burst(CHARACTER_X, this.player?.y ?? this.groundY, event.power === "fire" ? 0xf97316 : event.power === "water" ? 0x38bdf8 : 0xfacc15,
          { count: 14, lifespanMs: 360, speedMax: 120 });
        return;
      case "shotFired": {
        const color = event.power === "fire" ? 0xf97316 : event.power === "water" ? 0x38bdf8 : 0xfacc15;
        const targetX = CHARACTER_X + event.targetX - this.frame.renderDistance;
        const targetY = this.groundY - event.targetY;
        const blast = this.add.graphics().setDepth(DEPTH_PLAYER + 1);
        blast.lineStyle(7, color, 0.75);
        blast.lineBetween(CHARACTER_X, this.groundY - this.frame.altitude - PLAYER_SIZE / 2, targetX, targetY);
        blast.lineStyle(2, 0xffffff, 0.9);
        blast.lineBetween(CHARACTER_X, this.groundY - this.frame.altitude - PLAYER_SIZE / 2, targetX, targetY);
        this.tweens.add({ targets: blast, alpha: 0, duration: 160, onComplete: () => blast.destroy() });
        this.sfx.play("orb");
        return;
      }
      case "battleStarted":
      case "battleWon":
        this.playerInput.clearAll();
        this.sfx.play("orb");
        return;
      case "hazardCleared": {
        const hazard = this.level.hazards.find(({ id }) => id === event.hazardId);
        this.obstacleField.popLid(event.hazardId, this.frame.renderDistance);
        if (hazard) this.fx.burst(CHARACTER_X + hazard.x - this.frame.renderDistance,
          this.groundY - hazard.height / 2, event.power === "fire" ? 0xf97316 : event.power === "water" ? 0x38bdf8 : 0xfacc15,
          { count: 12, lifespanMs: 300, speedMax: 130, gravityY: 100 });
        return;
      }
      case "carPowerEnded":
        return;
      case "flightStarted":
      case "orbActivated":
        if (event.type === "flightStarted") this.obstacleField.bouncePad(event.powerId);
        this.sfx.play(event.type === "flightStarted" ? "flight" : "orb");
        this.fx.burst(CHARACTER_X, this.player?.y ?? this.groundY, event.type === "flightStarted" ? 0x22d3ee : 0xfbbf24, {
          count: 16, lifespanMs: 420, speedMax: 140,
        });
        return;
      case "flightEnded":
        this.sfx.play("land");
        return;
      case "jumped":
        this.sfx.play("jump");
        return;
      case "landed":
        this.sfx.play("land");
        this.fx.burst(CHARACTER_X, this.player?.y ?? this.groundY, TRACK_EDGE_COLOR, {
          count: 4,
          lifespanMs: 180,
          speedMax: 55,
          gravityY: 80,
        });
        return;
      case "died":
        this.sfx.play("hit");
        this.fx.shake(180, 0.012);
        this.fx.flash(DEATH_BURST_COLOR, 110);
        this.fx.burst(CHARACTER_X, this.player?.y ?? this.groundY, DEATH_BURST_COLOR, {
          count: 18,
          lifespanMs: 420,
          speedMax: 230,
        });
        return;
      case "restarted":
        this.collectibleField.reset();
        this.fx.burst(CHARACTER_X, this.groundY - PLAYER_SIZE / 2, RESTART_BURST_COLOR, {
          count: 8,
          lifespanMs: 240,
          speedMax: 90,
        });
        return;
      case "coinCollected":
        this.collectibleField.collect(event.coinId);
        this.sfx.play("coin");
        this.fx.burst(CHARACTER_X, this.player?.y ?? this.groundY, COIN_BURST_COLOR, {
          count: 7,
          lifespanMs: 260,
          speedMax: 110,
        });
        return;
      case "completed":
        this.completeLevel();
        return;
    }
  }

  private renderFrame(frame: RunnerFrame): void {
    const playerVisible = frame.phase !== "dead";
    const playerX = frame.battle?.playerX ?? CHARACTER_X;
    const feetY = this.groundY + (frame.battle?.playerY ?? 0);
    const altitude = frame.battle?.jumpHeight ?? frame.altitude;
    if (this.player) {
      this.player
        .setPosition(playerX, feetY - PLAYER_SIZE / 2 - altitude)
        .setAlpha(frame.battle?.invulnerable ? 0.55 : 1)
        // The stick figure leans into flight but never spins like the old box icon did.
        .setAngle(!frame.battle && frame.flightRemainingMs > 0 && !this.reducedMotion ? -12 : 0)
        .setVisible(playerVisible);
    }
    this.updateHeroAnimation(frame);

    const powerColor = frame.carPower === "fire" ? 0xf97316 : frame.carPower === "water" ? 0x38bdf8 : 0xfacc15;
    this.powerAura?.setPosition(playerX, feetY - PLAYER_SIZE / 2 - altitude)
      .setFillStyle(powerColor, 0.16).setStrokeStyle(3, powerColor, 0.9)
      .setVisible(playerVisible && frame.carPower !== null);

    if (this.playerShadow) {
      const shadowScale = Phaser.Math.Clamp(1 - altitude / 180, 0.42, 1);
      const restingSurface = !frame.battle && frame.grounded ? frame.altitude : 0;
      this.playerShadow
        .setPosition(playerX, feetY - restingSurface + 3)
        .setScale(this.shadowBaseScale.x * shadowScale, this.shadowBaseScale.y * shadowScale)
        .setAlpha(playerVisible ? PLAYER_SHADOW_ALPHA * (0.18 + shadowScale * 0.24) : 0)
        .setVisible(playerVisible);
    }

    if (this.background) this.background.tilePositionX = frame.renderDistance;
    this.scenery?.setScroll(frame.renderDistance * (this.reducedMotion ? 1 : STREET_PARALLAX));
    this.clouds?.setScroll(frame.renderDistance * (this.reducedMotion ? 1 : CLOUD_PARALLAX));
    this.obstacleField.render(frame);
    this.collectibleField.render(frame.renderDistance, !frame.battle);
    this.battleField.render(frame.battle, frame.carPower, frame.phase === "dead");
    this.updateHud(frame);
  }

  private createBackgroundTexture(): void {
    if (this.textures.exists(BACKGROUND_TEXTURE)) return;
    const g = this.add.graphics();
    g.fillStyle(SKY_COLOR); g.fillRect(0, 0, TEXTURE_WIDTH, VIEWPORT.height);
    g.fillStyle(0xa8c58b); g.fillRect(0, this.groundY - 35, TEXTURE_WIDTH, 35);
    g.fillStyle(0xc8c2af); g.fillRect(0, this.groundY - 14, TEXTURE_WIDTH, 14);
    g.fillStyle(0x58636c); g.fillRect(0, this.groundY, TEXTURE_WIDTH, VIEWPORT.height - this.groundY);
    g.fillStyle(0xf2e2b8); g.fillRect(0, this.groundY, TEXTURE_WIDTH, 4);
    g.lineStyle(1, 0x9d998c);
    for (let x = 0; x < TEXTURE_WIDTH; x += 64) g.lineBetween(x, this.groundY - 14, x + 10, this.groundY);
    g.fillStyle(0xecc46a);
    for (let x = 0; x < TEXTURE_WIDTH; x += 120) g.fillRoundedRect(x, this.groundY + 46, 62, 3, 1);
    g.generateTexture(BACKGROUND_TEXTURE, TEXTURE_WIDTH, VIEWPORT.height); g.destroy();
  }

  /**
   * The container stays centred on the collision box (fx and auras use its y);
   * the sprite inside is anchored at its feet on the container's bottom edge.
   */
  private createPlayerIcon(): Phaser.GameObjects.Container {
    const { sheet, anchors, tags } = heroRunMeta;
    if (!this.anims.exists(HERO_RUN_ANIM)) {
      this.anims.create({
        key: HERO_RUN_ANIM,
        frames: this.anims.generateFrameNumbers(HERO_RUN_TEXTURE, { frames: tags[0].frames }),
        frameRate: tags[0].fps,
        repeat: -1,
      });
    }
    this.heroSprite = this.add
      .sprite(0, PLAYER_SIZE / 2, HERO_RUN_TEXTURE, 0)
      .setOrigin(anchors.torsoX / sheet.frameW, anchors.groundY / sheet.frameH)
      .setScale(HERO_CELL_DISPLAY_HEIGHT / sheet.frameH);
    return this.add
      .container(CHARACTER_X, this.groundY - PLAYER_SIZE / 2, [this.heroSprite])
      .setDepth(DEPTH_PLAYER);
  }

  private updateHeroAnimation(frame: RunnerFrame): void {
    const sprite = this.heroSprite;
    if (!sprite) return;
    // Negative scale mirrors about the torso; setFlipX would mirror about the cell centre and shift him.
    const scale = Math.abs(sprite.scaleY);
    sprite.setScale(frame.battle?.playerFacing === -1 ? -scale : scale, scale);
    const grounded = frame.battle ? frame.battle.jumpHeight <= 0 : frame.grounded && frame.flightRemainingMs <= 0;
    const standing = !!frame.battle && !frame.battle.playerMoving;
    if (!grounded || standing || this.isPaused || this.isComplete) {
      if (sprite.anims.isPlaying) sprite.anims.pause();
      if (!grounded) sprite.setFrame(HERO_AIR_FRAME);
      else if (standing) sprite.setFrame(HERO_STAND_FRAME);
      return;
    }
    if (sprite.anims.currentAnim?.key !== HERO_RUN_ANIM) sprite.play(HERO_RUN_ANIM);
    else if (sprite.anims.isPaused) sprite.anims.resume();
  }

  private createHud(): void {
    this.hudPanel = this.add
      .rectangle(8, 8, 312, 38, HUD_COLOR, 0.9)
      .setOrigin(0, 0)
      .setStrokeStyle(1, 0xffffff, 0.18)
      .setDepth(DEPTH_HUD);
    this.hudText = this.add
      .text(20, 27, "", {
        fontFamily: HUD_FONT,
        fontSize: "15px",
        fontStyle: "bold",
        color: HUD_TEXT_COLOR,
        resolution: TEXT_RESOLUTION,
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH_HUD + 1);

    this.abilityText = this.add.text(VIEWPORT.width / 2, 62, "", {
      fontFamily: HUD_FONT, fontSize: "14px", fontStyle: "bold", color: "#075985", backgroundColor: "#ecfeff",
      padding: { x: 12, y: 7 }, resolution: TEXT_RESOLUTION,
    }).setOrigin(0.5).setDepth(DEPTH_HUD + 1);
    this.carPowerText = this.add.text(VIEWPORT.width / 2, 62, "", {
      fontFamily: HUD_FONT, fontSize: "13px", fontStyle: "bold", color: "#991b1b", backgroundColor: "#fff7ed",
      padding: { x: 12, y: 7 }, resolution: TEXT_RESOLUTION,
    }).setOrigin(0.5).setDepth(DEPTH_HUD + 1);
    const y = VIEWPORT.height - PROGRESS_HEIGHT;
    this.add
      .rectangle(0, y, VIEWPORT.width, PROGRESS_HEIGHT, 0x020617, 0.72)
      .setOrigin(0, 0)
      .setDepth(DEPTH_HUD);
    this.progressFill = this.add
      .rectangle(0, y, 0, PROGRESS_HEIGHT, TRACK_EDGE_COLOR)
      .setOrigin(0, 0)
      .setDepth(DEPTH_HUD + 1);
  }

  private updateHud(frame: RunnerFrame): void {
    const flying = frame.flightRemainingMs > 0;
    this.abilityText?.setVisible(flying).setText(`FLIGHT ${(frame.flightRemainingMs / 1000).toFixed(1)}s  ·  HOLD TO RISE / RELEASE TO DESCEND`);
    this.carPowerText?.setVisible(frame.carPower !== null && frame.phase !== "dead")
      .setY(flying ? 99 : 62)
      .setColor(frame.carPower === "fire" ? "#991b1b" : frame.carPower === "water" ? "#1e40af" : "#854d0e")
      .setText(`${frame.carPower?.toUpperCase() ?? ""} ${(frame.carPowerRemainingMs / 1000).toFixed(1)}s  ·  ${frame.carPower === "fire" ? "F / X: BURN BUSHES" : frame.carPower === "water" ? "F / X: CLEAR TRASH CANS" : "F / X: ZAP HYDRANTS"}`);
    const percent = Math.floor(frame.progress * 100);
    const text = `${this.difficulty.toUpperCase()}    ATTEMPT ${frame.attempt}    ${percent}%    COINS ${frame.coinsCollected}/${this.level.totalCoins}`;
    if (this.hudText && this.hudText.text !== text) {
      this.hudText.setText(text);
      this.hudPanel?.setSize(this.hudText.width + 24, 38);
    }
    this.progressFill?.setSize(VIEWPORT.width * frame.progress, PROGRESS_HEIGHT);
  }

  private createPauseButton(): Phaser.GameObjects.Container {
    const x = VIEWPORT.width - PAUSE_BUTTON_PAD - PAUSE_BUTTON_SIZE / 2;
    const y = PAUSE_BUTTON_PAD + PAUSE_BUTTON_SIZE / 2;
    const background = this.add
      .rectangle(0, 0, PAUSE_BUTTON_SIZE, PAUSE_BUTTON_SIZE, HUD_COLOR, 0.9)
      .setStrokeStyle(1, 0xffffff, 0.2);
    const left = this.add.rectangle(-5, 0, 5, 17, PLAYER_OUTLINE_COLOR);
    const right = this.add.rectangle(5, 0, 5, 17, PLAYER_OUTLINE_COLOR);
    const hit = this.add
      .zone(0, 0, PAUSE_BUTTON_SIZE, PAUSE_BUTTON_SIZE)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    hit.on("pointerdown", (_pointer: Phaser.Input.Pointer, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      this.handlePause();
    });
    return this.add.container(x, y, [background, left, right, hit]).setDepth(DEPTH_HUD + 2).setVisible(false);
  }

  private beginPlay(difficulty: Difficulty, practiceBattle?: string): void {
    this.difficulty = difficulty;
    this.runner = new Runner(this.level, qaTuning(this.qaSettings, difficulty), practiceBattle);
    this.frame = this.runner.step(0, { jumpHeld: false });
    this.playerInput.clearAll();
    this.renderFrame(this.frame);
    this.isPaused = false;
    this.pauseButton?.setVisible(true);
  }

  private handlePause(): void {
    if (this.isPaused || this.isComplete || this.qaOpen) return;
    this.isPaused = true;
    this.playerInput.clearAll();
    this.sfx.play("pause");
    this.pauseButton?.setVisible(false);
    this.pauseOverlay.show("pause", () => {
      // The click/Space used to dismiss Pause is a UI gesture, not a Jump.
      this.playerInput.clearAll();
      this.isPaused = false;
      this.pauseButton?.setVisible(true);
    }, () => this.scene.restart({ screen: "menu" }));
  }

  private openQA(): void {
    if (this.qaOpen || this.isComplete) return;
    const wasPaused = this.isPaused;
    const wasMenu = wasPaused && this.frame.attemptElapsedMs === 0;
    this.qaOpen = true;
    this.isPaused = true;
    this.playerInput.clearAll();
    this.pauseOverlay.destroy();
    this.levelSelect.destroy();
    this.qaPanel.show(this.qaSettings, this.published.level.battles ?? [], this.published.level.length, (settings, practiceBattle) => {
      this.qaSettings = settings;
      this.qaOpen = false;
      this.scene.restart({ screen: "play", practiceBattle });
    }, () => {
      this.qaOpen = false;
      this.playerInput.clearAll();
      if (wasMenu && this.choosingLevel) this.showMainMenu();
      else if (wasMenu) this.showDifficultyMenu();
      else {
        this.isPaused = false;
        if (wasPaused) this.handlePause();
      }
    });
  }

  private completeLevel(): void {
    if (this.isComplete) return;
    this.isComplete = true;
    this.qaButton?.setVisible(false);
    this.pauseButton?.setVisible(false);
    this.sfx.play("levelComplete");
    this.fx.burst(CHARACTER_X, this.player?.y ?? this.groundY, 0x4ade80, {
      count: 28,
      lifespanMs: 620,
      speedMax: 260,
    });
    this.showResultsOverlay();
  }

  private showResultsOverlay(): void {
    const { width, height } = VIEWPORT;
    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x020617, 0.68);
    const panel = this.add
      .rectangle(width / 2, height / 2, 460, 280, HUD_COLOR, 0.96)
      .setStrokeStyle(2, TRACK_EDGE_COLOR, 0.75);
    const title = this.add
      .text(width / 2, height / 2 - 98, "LEVEL COMPLETE", {
        fontFamily: HUD_FONT,
        fontSize: "34px",
        fontStyle: "bold",
        color: "#4ade80",
        resolution: TEXT_RESOLUTION,
      })
      .setOrigin(0.5);
    const result = this.add
      .text(
        width / 2,
        height / 2 + 6,
        `${this.published.name}\n${this.difficulty.toUpperCase()} MODE\nAttempts: ${this.frame.attempt}\nTime: ${formatCompletionTime(this.frame.attemptElapsedMs)}\nCoins: ${this.frame.coinsCollected}/${this.level.totalCoins}`,
        {
          fontFamily: HUD_FONT,
          fontSize: "18px",
          color: HUD_TEXT_COLOR,
          align: "center",
          lineSpacing: 8,
          resolution: TEXT_RESOLUTION,
        },
      )
      .setOrigin(0.5);
    const prompt = this.add
      .text(width / 2, height / 2 + 112, "Click, tap, or press any key to play again", {
        fontFamily: HUD_FONT,
        fontSize: "14px",
        color: "#bae6fd",
        resolution: TEXT_RESOLUTION,
      })
      .setOrigin(0.5);
    this.add.container(0, 0, [backdrop, panel, title, result, prompt]).setDepth(DEPTH_HUD + 20);

    const restart = (): void => {
      this.scene.restart({ screen: "menu" });
    };
    const restartFromKey = (event: KeyboardEvent): void => {
      if (event.repeat) return;
      this.input.keyboard?.off("keydown", restartFromKey);
      restart();
    };
    setTimeout(() => {
      this.input.once("pointerdown", restart);
      this.input.keyboard?.on("keydown", restartFromKey);
    }, 0);
  }
}
