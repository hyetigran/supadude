import type { Level } from "./Level";
import { levelFromFile, parseLevelFile, type LevelFile, type LevelTheme } from "./LevelFile";

/** A Level players can pick. */
export interface PublishedLevel {
  /** File name without its extension. */
  id: string;
  name: string;
  order: number;
  theme: LevelTheme;
  level: Level;
  file: LevelFile;
}

/** Checks each file and sorts by the order the Level Select shows. */
export function readPublishedLevels(files: Readonly<Record<string, unknown>>): PublishedLevel[] {
  return Object.entries(files).map(([path, data]) => {
    const fileName = path.split("/").pop()!;
    const file = parseLevelFile(data, fileName);
    return { id: fileName.replace(/\.json$/, ""), name: file.name, order: file.order, theme: file.theme, level: levelFromFile(file), file };
  }).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** Drafts live in `src/levels/drafts/`, which this pattern does not reach, so they never ship. */
export const PUBLISHED_LEVELS = readPublishedLevels(import.meta.glob("../levels/*.json", { eager: true, import: "default" }));
