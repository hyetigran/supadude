import { parseLevelFile, type LevelFile } from "../game/LevelFile";

const KEY = "supadude.creator.work.";

/** Unsaved work kept in this browser, one entry per Level. */
export interface Work { file: LevelFile }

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

export function clearWork(id: string): void { localStorage.removeItem(KEY + id); }
