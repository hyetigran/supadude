import { automaticFinishX, partWidth, type LevelFile, type Part } from "../game/LevelFile";
import { MAX_ALTITUDE, hasAltitude, type PartKind } from "./parts";

/** Every edit returns a new file, or the same one when nothing changed, so history can compare by identity. */

/** Parts pushed past a stored finish turn it back to automatic, which is always far enough out. */
function settled(file: LevelFile): LevelFile {
  if (file.finishX === undefined || file.finishX >= automaticFinishX(file.parts)) return file;
  return withFinish(file, undefined);
}

export function withFinish(file: LevelFile, x: number | undefined): LevelFile {
  const { finishX: current, parts, ...rest } = file;
  const closest = automaticFinishX(parts);
  const next = x === undefined || x <= closest ? undefined : x;
  if (next === current) return file;
  return next === undefined ? { ...rest, parts } : { ...rest, finishX: next, parts };
}

export function withSettings(file: LevelFile, settings: Partial<Pick<LevelFile, "name" | "order" | "theme">>): LevelFile {
  const changed = (Object.keys(settings) as (keyof typeof settings)[]).some((key) => settings[key] !== file[key]);
  return changed ? { ...file, ...settings } : file;
}

export function nextId(parts: readonly Part[], kind: PartKind): string {
  const used = new Set(parts.map(({ id }) => id));
  let number = 1;
  while (used.has(`${kind}-${number}`)) number += 1;
  return `${kind}-${number}`;
}

/** Keeps a Part on the street and within reach. */
export function clampPart<T extends Part>(part: T): T {
  const x = Math.max(Math.max(20, partWidth(part) / 2), part.x);
  if (!hasAltitude(part)) return x === part.x ? part : { ...part, x };
  const altitude = Math.min(MAX_ALTITUDE, Math.max(10, part.altitude));
  return x === part.x && altitude === part.altitude ? part : { ...part, x, altitude };
}

export function addParts(file: LevelFile, added: readonly Part[]): LevelFile {
  return added.length === 0 ? file : settled({ ...file, parts: [...file.parts, ...added.map(clampPart)] });
}

export function removeParts(file: LevelFile, ids: ReadonlySet<string>): LevelFile {
  const parts = file.parts.filter(({ id }) => !ids.has(id));
  return parts.length === file.parts.length ? file : settled({ ...file, parts });
}

export function changeParts(file: LevelFile, ids: ReadonlySet<string>, change: (part: Part) => Part): LevelFile {
  let changed = false;
  const parts = file.parts.map((part) => {
    if (!ids.has(part.id)) return part;
    const next = clampPart(change(part));
    const same = JSON.stringify(next) === JSON.stringify(part);
    changed ||= !same;
    return same ? part : next;
  });
  return changed ? settled({ ...file, parts }) : file;
}

/** Moves Parts together. The group stops as one at the start of the street, so spacing never changes. */
export function moveParts(file: LevelFile, ids: ReadonlySet<string>, dx: number, dAltitude: number): LevelFile {
  const moving = file.parts.filter(({ id }) => ids.has(id));
  const limited = moving.reduce((most, part) => Math.max(most, clampPart({ ...part, x: part.x + dx }).x - part.x), dx);
  return changeParts(file, ids, (part) => {
    const moved = { ...part, x: part.x + limited };
    return hasAltitude(moved) ? { ...moved, altitude: moved.altitude + dAltitude } : moved;
  });
}

export const snapTo = (value: number, grid: number): number => grid > 0 ? Math.round(value / grid) * grid : Math.round(value);
