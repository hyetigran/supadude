import Phaser from "phaser";
import { SceneryLayer } from "./SceneryArt";
import { cloudStrip, streetStrip } from "./SceneryFit";
import { VIEWPORT } from "./Viewport";
import { DEPTH_BACKGROUND, DEPTH_SCENERY } from "./VisualScale";

const TEXTURE = "neighborhood-road";
const TEXTURE_WIDTH = 960;
/** Houses sit in the grass verge, this far above the ground line. */
const SCENERY_BASE_OFFSET = 29;
/**
 * Scroll speed of each backdrop layer relative to the road. The houses sit just across a flat-coloured
 * lawn, so they move at half speed; the curb is the only seam between speeds. Clouds drift far behind.
 */
const STREET_PARALLAX = 0.5;
const CLOUD_PARALLAX = 0.08;
const SKY_COLOR = 0xd7eaf0;
const ROAD_COLOR = 0x58636c;

/** Sky, houses, grass, sidewalk, and road: everything behind the track. */
export class Backdrop {
  private readonly background: Phaser.GameObjects.TileSprite;
  /** Road below the playfield, seen only when the Level Creator zooms out. */
  private readonly lowerRoad: Phaser.GameObjects.Rectangle;
  private readonly clouds: SceneryLayer;
  private readonly street: SceneryLayer;

  constructor(private readonly scene: Phaser.Scene, groundY: number, maxViewWidth = VIEWPORT.width) {
    this.createTexture(groundY);
    scene.cameras.main.setBackgroundColor(SKY_COLOR);
    this.background = scene.add.tileSprite(0, 0, VIEWPORT.width, VIEWPORT.height, TEXTURE).setOrigin(0, 0).setDepth(DEPTH_BACKGROUND);
    this.lowerRoad = scene.add.rectangle(0, VIEWPORT.height - 1, VIEWPORT.width, VIEWPORT.height * 4, ROAD_COLOR)
      .setOrigin(0, 0).setDepth(DEPTH_BACKGROUND);
    const baseY = groundY - SCENERY_BASE_OFFSET;
    this.clouds = new SceneryLayer(scene, cloudStrip(), "scenery-clouds", baseY, DEPTH_SCENERY, maxViewWidth);
    this.street = new SceneryLayer(scene, streetStrip(), "scenery-street", baseY, DEPTH_SCENERY, maxViewWidth);
  }

  /** Play: the street scrolls past a fixed camera. */
  scroll(distance: number, parallax: boolean): void {
    this.background.tilePositionX = distance;
    this.street.setScroll(distance * (parallax ? STREET_PARALLAX : 1));
    this.clouds.setScroll(distance * (parallax ? CLOUD_PARALLAX : 1));
  }

  /** Level Creator: the camera moves over a fixed street. */
  show(left: number, width: number): void {
    this.background.setPosition(left, 0).setSize(width, VIEWPORT.height);
    this.background.tilePositionX = left;
    this.lowerRoad.setPosition(left, VIEWPORT.height - 1).setSize(width, VIEWPORT.height * 4);
    this.street.setScroll(left, left);
    this.clouds.setScroll(left, left);
  }

  destroy(): void {
    for (const part of [this.background, this.lowerRoad, this.clouds, this.street]) part.destroy();
  }

  private createTexture(groundY: number): void {
    if (this.scene.textures.exists(TEXTURE)) return;
    const g = this.scene.add.graphics();
    g.fillStyle(SKY_COLOR); g.fillRect(0, 0, TEXTURE_WIDTH, VIEWPORT.height);
    g.fillStyle(0xa8c58b); g.fillRect(0, groundY - 35, TEXTURE_WIDTH, 35);
    g.fillStyle(0xc8c2af); g.fillRect(0, groundY - 14, TEXTURE_WIDTH, 14);
    g.fillStyle(0x58636c); g.fillRect(0, groundY, TEXTURE_WIDTH, VIEWPORT.height - groundY);
    g.fillStyle(0xf2e2b8); g.fillRect(0, groundY, TEXTURE_WIDTH, 4);
    g.lineStyle(1, 0x9d998c);
    for (let x = 0; x < TEXTURE_WIDTH; x += 64) g.lineBetween(x, groundY - 14, x + 10, groundY);
    g.fillStyle(0xecc46a);
    for (let x = 0; x < TEXTURE_WIDTH; x += 120) g.fillRoundedRect(x, groundY + 46, 62, 3, 1);
    g.generateTexture(TEXTURE, TEXTURE_WIDTH, VIEWPORT.height); g.destroy();
  }
}
