import { parseLevelFile, type LevelFile } from "../game/LevelFile";

import type { QualifyingRun } from "./qualifying";

const KEY = "supadude.creator.work.";
/** Read by the game at startup, so a page reload returns to the Level Creator. */
const OPEN_KEY = "supadude.creator.open";

/** Unsaved work kept in this browser, one entry per Level. */
export interface Work {
  file: LevelFile;
  /** The saved file this work started from. */
  baseStamp: string;
  /** Every full Attempt completed, including on gameplay that has since been edited away. */
  runs?: readonly QualifyingRun[];
}

export function readWork(id: string): Work | undefined {
  const text = localStorage.getItem(KEY + id);
  if (!text) return undefined;
  try {
    const work = JSON.parse(text) as Work;
    return { ...work, file: parseLevelFile(work.file, `work on ${id}`) };
  } catch (error) {
    console.warn("Ignoring unreadable Level Creator work", error);
    return undefined;
  }
}

/** Returns false when the browser refuses, so the Creator can warn that work is not being kept. */
export function writeWork(id: string, work: Work): boolean {
  try { localStorage.setItem(KEY + id, JSON.stringify(work)); return true; } catch { return false; }
}

export function rememberOpen(id: string | null): void {
  if (id === null) sessionStorage.removeItem(OPEN_KEY);
  else sessionStorage.setItem(OPEN_KEY, id);
}

export function clearWork(id: string): void { localStorage.removeItem(KEY + id); }
