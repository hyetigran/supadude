import { automaticFinishX, type LevelFile } from "../game/LevelFile";
import type { Difficulty } from "../game/Difficulty";

/** A full Attempt completed on exactly the gameplay its fingerprint describes. */
export interface QualifyingRun { difficulty: Difficulty; fingerprint: string }

const DIFFICULTIES: readonly Difficulty[] = ["normal", "hard"];

/** 53-bit string hash (cyrb53). It spots changed content; it does not protect against forgery. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    a = Math.imul(a ^ code, 2_654_435_761);
    b = Math.imul(b ^ code, 1_597_334_677);
  }
  a = Math.imul(a ^ (a >>> 16), 2_246_822_507) ^ Math.imul(b ^ (b >>> 13), 3_266_489_909);
  b = Math.imul(b ^ (b >>> 16), 2_246_822_507) ^ Math.imul(a ^ (a >>> 13), 3_266_489_909);
  return (4_294_967_296 * (2_097_151 & b) + (a >>> 0)).toString(36);
}

/** Changes with any Part or the finish position, and with nothing else. Ids and file order do not matter. */
export function gameplayFingerprint(file: LevelFile): string {
  const parts = file.parts.map(({ id: _id, ...part }) => JSON.stringify(Object.entries(part).sort(([a], [b]) => a < b ? -1 : 1))).sort();
  return hash(JSON.stringify([file.finishX ?? automaticFinishX(file.parts), parts]));
}

/** The file as it is saved: with the runs that count for its current gameplay, and none when they are not needed. */
export function withRuns(file: LevelFile, runs: readonly QualifyingRun[], published: LevelFile | null): LevelFile {
  const { qualifyingRuns: _old, ...rest } = file;
  const fingerprint = gameplayFingerprint(file);
  if (published && gameplayFingerprint(published) === fingerprint) return rest;
  const beaten = DIFFICULTIES.filter((difficulty) => runs.some((run) => run.difficulty === difficulty && run.fingerprint === fingerprint));
  return beaten.length === 0 ? rest : { ...rest, qualifyingRuns: Object.fromEntries(beaten.map((difficulty) => [difficulty, fingerprint])) };
}

export const runsIn = (file: LevelFile): QualifyingRun[] =>
  DIFFICULTIES.flatMap((difficulty) => file.qualifyingRuns?.[difficulty] ? [{ difficulty, fingerprint: file.qualifyingRuns[difficulty] }] : []);

/** Difficulties still to beat before publishing. Gameplay that is already Published needs none. */
export function missingRuns(file: LevelFile, published: LevelFile | null): Difficulty[] {
  const fingerprint = gameplayFingerprint(file);
  if (published && gameplayFingerprint(published) === fingerprint) return [];
  return DIFFICULTIES.filter((difficulty) => file.qualifyingRuns?.[difficulty] !== fingerprint);
}
