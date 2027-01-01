import Phaser from "phaser";
import { SceneryLayer } from "./SceneryArt";
import { cloudStrip, streetStrip } from "./SceneryFit";
import type { LevelTheme } from "./LevelFile";
import { SIDEWALK_DEPTH } from "./ObjectFit";
import { THEMES, type Theme } from "./Themes";
import { VIEWPORT } from "./Viewport";
import { DEPTH_BACKGROUND, DEPTH_SCENERY } from "./VisualScale";

const TEXTURE_WIDTH = 960;
/** Houses sit in the grass verge, this far above the ground line. */
const SCENERY_BASE_OFFSET = 29;
/**
 * Scroll speed of each backdrop layer relative to the road. The houses sit just across a flat-coloured
 * lawn, so they move at half speed; the curb is the only seam between speeds. Clouds drift far behind.
 */
const STREET_PARALLAX = 0.5;
const CLOUD_PARALLAX = 0.08;
const GRASS_DEPTH = 35;

/** Sky, houses, grass, sidewalk, and road: everything behind the track. */
export class Backdrop {
  private readonly background: Phaser.GameObjects.TileSprite;
  /** Road below the playfield, seen only when the Level Creator zooms out. */
  private readonly lowerRoad: Phaser.GameObjects.Rectangle;
  private readonly clouds: SceneryLayer;
  private readonly street: SceneryLayer;

  constructor(private readonly scene: Phaser.Scene, groundY: number, themeName: LevelTheme, maxViewWidth = VIEWPORT.width) {
    const theme = THEMES[themeName];
    const texture = `backdrop-${themeName}`;
    this.createTexture(texture, theme, groundY);
    scene.cameras.main.setBackgroundColor(theme.sky[0]);
    this.background = scene.add.tileSprite(0, 0, VIEWPORT.width, VIEWPORT.height, texture).setOrigin(0, 0).setDepth(DEPTH_BACKGROUND);
    this.lowerRoad = scene.add.rectangle(0, VIEWPORT.height - 1, VIEWPORT.width, VIEWPORT.height * 4, theme.road)
      .setOrigin(0, 0).setDepth(DEPTH_BACKGROUND);
    const baseY = groundY - SCENERY_BASE_OFFSET;
    this.clouds = new SceneryLayer(scene, cloudStrip(theme.clouds), theme.wash, `scenery-clouds-${themeName}`, baseY, DEPTH_SCENERY, maxViewWidth);
    this.street = new SceneryLayer(scene, streetStrip(theme.street), theme.wash, `scenery-street-${themeName}`, baseY, DEPTH_SCENERY, maxViewWidth);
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

  private createTexture(key: string, theme: Theme, groundY: number): void {
    if (this.scene.textures.exists(key)) return;
    const g = this.scene.add.graphics();
    const skyHeight = groundY - GRASS_DEPTH;
    theme.sky.forEach((color, index) => {
      const top = Math.round(skyHeight * index / theme.sky.length);
      g.fillStyle(color); g.fillRect(0, top, TEXTURE_WIDTH, skyHeight - top);
    });
    if (theme.stars) {
      g.fillStyle(0xffffff, 0.75);
      // Fixed steps scatter the stars the same way every time.
      for (let star = 0; star < 42; star++) g.fillCircle(star * 397 % TEXTURE_WIDTH, 8 + star * 61 % 190, star % 5 === 0 ? 1.6 : 1);
    }
    g.fillStyle(theme.grass); g.fillRect(0, skyHeight, TEXTURE_WIDTH, GRASS_DEPTH);
    g.fillStyle(theme.sidewalk); g.fillRect(0, groundY - SIDEWALK_DEPTH, TEXTURE_WIDTH, SIDEWALK_DEPTH);
    g.fillStyle(theme.road); g.fillRect(0, groundY, TEXTURE_WIDTH, VIEWPORT.height - groundY);
    g.fillStyle(theme.curb); g.fillRect(0, groundY, TEXTURE_WIDTH, 4);
    g.lineStyle(1, theme.slabLines);
    for (let x = 0; x < TEXTURE_WIDTH; x += 64) g.lineBetween(x, groundY - SIDEWALK_DEPTH, x + 10, groundY);
    g.fillStyle(theme.roadDashes);
    for (let x = 0; x < TEXTURE_WIDTH; x += 120) g.fillRoundedRect(x, groundY + 46, 62, 3, 1);
    g.generateTexture(key, TEXTURE_WIDTH, VIEWPORT.height); g.destroy();
  }
}
