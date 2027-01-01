import { parseLevelFile, type LevelFile, type Part } from "../game/LevelFile";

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

const CLIPBOARD_KEY = "supadude.creator.clipboard";

/** Kept in the browser, so Parts can be pasted into another Level. */
export function writeClipboard(parts: readonly Part[]): void {
  try { localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(parts)); } catch { /* copying is not worth an error */ }
}

export function readClipboard(): readonly Part[] {
  try {
    const parts: unknown = JSON.parse(localStorage.getItem(CLIPBOARD_KEY) ?? "[]");
    return parseLevelFile({ formatVersion: 1, name: "clipboard", order: 1, theme: "day", parts }, "clipboard").parts;
  } catch { return []; }
}

export function rememberOpen(id: string | null): void {
  if (id === null) sessionStorage.removeItem(OPEN_KEY);
  else sessionStorage.setItem(OPEN_KEY, id);
}

export function clearWork(id: string): void { localStorage.removeItem(KEY + id); }
