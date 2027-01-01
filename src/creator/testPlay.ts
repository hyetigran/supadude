import { tuningForDifficulty, type Difficulty } from "../game/Difficulty";
import type { Level } from "../game/Level";
import { Runner } from "../game/Runner";

export type ArcEnd = "landed" | "crashed" | "flying" | "other";
export interface JumpArc { points: { x: number; altitude: number }[]; end: ArcEnd }

const LONGEST_JUMP_MS = 4_000;
/** Clear running needed after a start, so a retry never begins with an unavoidable Crash. */
const CLEAR_MS = 400;
const STEP_BACK = 20;

/** Plays one real jump from `x`, off a car roof when there is one. */
export function jumpArc(level: Level, x: number, difficulty: Difficulty): JumpArc {
  const tuning = tuningForDifficulty(difficulty);
  const runner = new Runner({ ...level, battles: [] }, tuning, { x: Math.max(0, x), surface: "roof" });
  let frame = runner.step(0, { jumpHeld: false });
  const points = [{ x: frame.distance, altitude: frame.altitude }];
  const stepMs = tuning.fixedStepSeconds * 1_000;
  for (let elapsed = 0; elapsed < LONGEST_JUMP_MS; elapsed += stepMs) {
    frame = runner.step(stepMs, { jumpHeld: false, jumpPressed: elapsed === 0 });
    points.push({ x: frame.distance, altitude: frame.altitude });
    if (frame.phase === "dead") return { points, end: "crashed" };
    if (frame.flightRemainingMs > 0) return { points, end: "flying" };
    if (frame.events.some(({ type }) => type === "landed")) return { points, end: "landed" };
    if (frame.phase !== "running") break;
  }
  return { points, end: "other" };
}

/** The nearest point at or before `x` where Supa Dude can start running on the ground without crashing at once. */
export function safeStart(level: Level, x: number, difficulty: Difficulty): number {
  const tuning = tuningForDifficulty(difficulty);
  const crashesFrom = (start: number): boolean => {
    const runner = new Runner(level, tuning, { x: start });
    for (let elapsed = 0; elapsed < CLEAR_MS; elapsed += 50) {
      if (runner.step(50, { jumpHeld: false }).phase === "dead") return true;
    }
    return false;
  };
  let start = Math.max(0, Math.min(Math.round(x), level.length - 1));
  while (start > 0 && crashesFrom(start)) start = Math.max(0, start - STEP_BACK);
  return start;
}
