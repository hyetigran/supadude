import { serializeLevelFile, type LevelFile } from "../game/LevelFile";
import type { StoredLevel } from "./api";
import type { Work } from "./storage";

/** What editing a Level starts from: its Draft, or what players have when there is no Draft. */
export const savedFile = (level: StoredLevel): LevelFile | null => level.draft ?? level.published;

export const sameFile = (a: LevelFile | null, b: LevelFile | null): boolean =>
  a === b || (a !== null && b !== null && serializeLevelFile(a) === serializeLevelFile(b));

export type Opening =
  | { type: "saved" }
  /** This browser has newer work based on what is saved. */
  | { type: "work" }
  /** This browser has work, but the saved file has changed underneath it. */
  | { type: "conflict" };

export function openingFor(level: StoredLevel, work: Work | undefined): Opening {
  if (!work || sameFile(work.file, savedFile(level))) return { type: "saved" };
  return { type: work.baseStamp === level.stamp ? "work" : "conflict" };
}

/** A file name from a Level's name, numbered when it is taken. */
export function newLevelId(name: string, taken: readonly string[]): string {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50).replace(/-+$/, "") || "level";
  if (!taken.includes(base)) return base;
  let number = 2;
  while (taken.includes(`${base}-${number}`)) number += 1;
  return `${base}-${number}`;
}

/** The order numbers that change when one Level moves up or down. Every Level ends up with its own number. */
export function reorder(levels: readonly { id: string; order: number }[], id: string, step: -1 | 1): Map<string, number> {
  const ids = levels.map((level) => level.id);
  const from = ids.indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= ids.length) return new Map();
  [ids[from], ids[to]] = [ids[to], ids[from]];
  return new Map(ids.map((levelId, index) => [levelId, index + 1] as const)
    .filter(([levelId, order]) => levels.find((level) => level.id === levelId)!.order !== order));
}
