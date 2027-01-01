import type Phaser from "phaser";
import { fetchLevels, type StoredLevel } from "./api";
import { Creator } from "./Creator";
import { CreatorPanel } from "./CreatorPanel";
import { CreatorScene } from "./CreatorScene";
import { ask } from "./dom";
import { openingFor, savedFile } from "./levels";
import { LevelList } from "./LevelList";
import { clearWork, readWork, rememberOpen, writeWork } from "./storage";

/** Swaps the game for the Level Creator. Only the local dev server loads this module. */
export async function openCreator(game: Phaser.Game, levelId: string): Promise<void> {
  const scenes = game.scene;
  let panel: CreatorPanel | undefined;
  const close = (): void => {
    panel?.destroy();
    scenes.stop("CreatorScene");
    rememberOpen(null);
    scenes.start("GameScene", { screen: "menu" });
  };

  const open = async (id: string): Promise<void> => {
    let levels: StoredLevel[];
    try { levels = await fetchLevels(); } catch (error) {
      await ask({ title: "The Level Creator could not open", message: (error as Error).message, choices: [] });
      if (!panel) close();
      return;
    }
    const level = levels.find((entry) => entry.id === id && savedFile(entry)) ?? levels.find(savedFile)!;
    const saved = savedFile(level)!;
    let work = readWork(level.id);
    const opening = openingFor(level, work);
    if (opening.type === "conflict") {
      const answer = await ask({
        title: `${saved.name} changed on disk`,
        message: "This browser has unsaved work based on an older file. Keep your work, or use the saved file and lose the work? Keeping it changes nothing on disk until you save.",
        choices: [{ id: "work", label: "Keep my work", className: "primary" }, { id: "saved", label: "Use the saved file", className: "danger" }],
      });
      // Dismissing the question keeps the work, which loses nothing.
      if (answer?.choice === "saved") work = undefined;
      else if (work) writeWork(level.id, { ...work, baseStamp: level.stamp });
    }
    if (opening.type === "saved" || !work) { clearWork(level.id); work = undefined; }

    panel?.destroy();
    const creator = new Creator(level.id, work?.file ?? saved, { file: saved, stamp: level.stamp });
    if (!scenes.getScene("CreatorScene")) scenes.add("CreatorScene", CreatorScene);
    scenes.stop("GameScene");
    scenes.start("CreatorScene", { creator });
    rememberOpen(level.id);
    panel = new CreatorPanel(game, creator, {
      exit: close,
      showLevels: () => { new LevelList(creator.id, (next) => void open(next)); },
    });
  };
  await open(levelId);
}
