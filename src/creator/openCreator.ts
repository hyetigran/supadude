import type Phaser from "phaser";
import { PUBLISHED_LEVELS } from "../game/PublishedLevels";
import { Creator } from "./Creator";
import { CreatorPanel } from "./CreatorPanel";
import { CreatorScene } from "./CreatorScene";
import { readWork } from "./storage";

/** Swaps the game for the Level Creator. Only the local dev server loads this module. */
export function openCreator(game: Phaser.Game, levelId: string): void {
  const published = PUBLISHED_LEVELS.find(({ id }) => id === levelId)!;
  const creator = new Creator(levelId, readWork(levelId)?.file ?? published.file);
  const scenes = game.scene;
  if (!scenes.getScene("CreatorScene")) scenes.add("CreatorScene", CreatorScene);
  scenes.stop("GameScene");
  scenes.start("CreatorScene", { creator });
  const panel = new CreatorPanel(game, creator, { exit: () => {
    panel.destroy();
    scenes.stop("CreatorScene");
    scenes.start("GameScene", { screen: "menu" });
  } });
}
