import level1 from "../levels/level-1.json";
import type { Level } from "./Level";
import { loadLevel } from "./LevelFile";

/** The course players get. */
export const LEVEL: Level = loadLevel(level1, "level-1.json");
