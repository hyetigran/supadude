import type { LevelFile, Part } from "../game/LevelFile";
import { PART_NAMES, partBox } from "./parts";

/** Road kept clear so players can settle in before the first jump. */
export const START_CLEARANCE = 520;
/** One screen, so a fight never begins with the last one still in view. */
export const BATTLE_SPACING = 800;

export interface Warning { message: string; /** The Part to show, and any other Part involved. */ partIds: readonly string[] }

/** Likely mistakes, in street order. They never stop a Level from being saved or published. */
export function findWarnings(file: LevelFile): Warning[] {
  const parts = [...file.parts].sort((a, b) => partBox(a).left - partBox(b).left);
  const found: (Warning & { x: number })[] = [];
  const warn = (part: Part, message: string, ...others: Part[]): void => {
    found.push({ message, partIds: [part, ...others].map(({ id }) => id), x: part.x });
  };
  const open: Part[] = [];
  let lastBattle: Part | undefined;

  for (const part of parts) {
    const isBattle = part.kind === "robberBattle";
    const left = isBattle ? part.x : partBox(part).left;
    if (left < START_CLEARANCE) warn(part, `${PART_NAMES[part.kind]} is ${Math.round(left)} px from the start. Leave at least ${START_CLEARANCE} px.`);
    if (isBattle) {
      if (lastBattle && part.x - lastBattle.x < BATTLE_SPACING) {
        warn(part, `Robber Battle starts ${Math.round(part.x - lastBattle.x)} px after the one before. Leave at least ${BATTLE_SPACING} px.`, lastBattle);
      }
      lastBattle = part;
      continue;
    }
    const box = partBox(part);
    for (let index = open.length - 1; index >= 0; index--) {
      const other = partBox(open[index]);
      // Nothing later starts further left, so this one is done. Touching edges are fine.
      if (other.right <= box.left) { open.splice(index, 1); continue; }
      if (other.top > box.bottom && other.bottom < box.top) warn(part, `${PART_NAMES[part.kind]} overlaps a ${PART_NAMES[open[index].kind]}.`, open[index]);
    }
    open.push(part);
  }
  return found.sort((a, b) => a.x - b.x).map(({ message, partIds }) => ({ message, partIds }));
}
