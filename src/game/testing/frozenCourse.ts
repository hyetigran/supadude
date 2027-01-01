import type { Level } from "../Level";
import { loadLevel } from "../LevelFile";
import course from "./frozen-course.json";

/**
 * Level 1 as it was on 2026-12-31. Tests that depend on exact positions use this copy,
 * so editing the real Level 1 cannot break them. Do not update it to match Level 1.
 */
export const FROZEN_COURSE: Level = loadLevel(course, "frozen-course.json");
