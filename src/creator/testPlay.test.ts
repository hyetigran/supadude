import { describe, expect, it } from "vitest";
import { tuningForDifficulty, type Difficulty } from "../game/Difficulty";
import { solidWorldX, type Level } from "../game/Level";
import { Runner, type RunnerFrame } from "../game/Runner";
import { jumpArc, safeStart } from "./testPlay";

const STEP_MS = 1_000 / 120;
const level = (parts: Partial<Level>): Level => ({ hazards: [], solids: [], coins: [], length: 6_000, totalCoins: 0, ...parts });
const car = { id: "car", x: 1_000, width: 96, height: 48, kind: "car" as const };
const bush = { id: "bush", x: 1_000, width: 30, height: 30, bottom: 0, kind: "bush" as const };

/** Runs a full Attempt from 0%, jumping at the given step numbers, and returns every frame. */
function play(course: Level, difficulty: Difficulty, jumps: number[], steps: number): RunnerFrame[] {
  const runner = new Runner(course, tuningForDifficulty(difficulty));
  return Array.from({ length: steps }, (_, step) => runner.step(STEP_MS, { jumpHeld: false, jumpPressed: jumps.includes(step) }));
}

describe.each(["normal", "hard"] as const)("jump arc on %s", (difficulty) => {
  const expectSamePath = (course: Level, frames: RunnerFrame[], takeoff: number): void => {
    const arc = jumpArc(course, frames[takeoff - 1].distance, difficulty);
    expect(arc.end).toBe("landed");
    expect(arc.points.length).toBeGreaterThan(20);
    for (const [index, point] of arc.points.entries()) {
      expect(point.x).toBeCloseTo(frames[takeoff - 1 + index].distance, 6);
      expect(point.altitude).toBeCloseTo(frames[takeoff - 1 + index].altitude, 6);
    }
  };

  it("matches a real jump from the ground", () => {
    const course = level({});
    expectSamePath(course, play(course, difficulty, [200], 400), 200);
  });

  it("matches a real jump from the roof of a moving car", () => {
    const course = level({ solids: [car] });
    const speed = tuningForDifficulty(difficulty).runSpeed / 120;
    const first = Math.round((car.x - 30 - 78 * speed) / speed);
    const landed = play(course, difficulty, [first], 1_000).findIndex(({ events }) => events.some(({ type }) => type === "landed"));
    const takeoff = landed + 4;
    const frames = play(course, difficulty, [first, takeoff], 1_000);
    expect(frames[takeoff - 1]).toMatchObject({ grounded: true, altitude: 24 });
    expectSamePath(course, frames, takeoff);
  });

  it("shows a jump that crashes", () => {
    expect(jumpArc(level({ hazards: [bush] }), 970, difficulty).end).toBe("crashed");
  });
});

describe("starting partway", () => {
  const battles = [{ id: "early", x: 500, robberCount: 1 }, { id: "late", x: 2_000, robberCount: 1 }];

  it("returns to the start point after a Crash, with earlier battles won", () => {
    const runner = new Runner(level({ hazards: [bush], battles }), undefined, { x: 800 });
    const frames = Array.from({ length: 200 }, () => runner.step(STEP_MS, { jumpHeld: false }));
    const restarted = frames.findIndex(({ events }) => events.some(({ type }) => type === "restarted"));
    expect(restarted).toBeGreaterThan(0);
    expect(frames[restarted]).toMatchObject({ distance: 800, altitude: 0, grounded: true, attempt: 2, battle: null, carPower: null });
    expect(frames.every(({ battle }) => battle === null)).toBe(true);
  });

  it("meets the next battle when started just before it", () => {
    const runner = new Runner(level({ battles }), undefined, { x: 1_900 });
    const frames = Array.from({ length: 120 }, () => runner.step(STEP_MS, { jumpHeld: false }));
    expect(frames[0].battle).toBeNull();
    expect(frames[119].battle).not.toBeNull();
  });

  it("puts Traffic where a full Attempt has it at the same distance", () => {
    const course = level({ solids: [{ ...car, x: 1_500 }] });
    const full = play(course, "normal", [], 500).find(({ distance }) => distance >= 1_000)!;
    const runner = new Runner(course, undefined, { x: full.distance });
    const partial = runner.step(0, { jumpHeld: false });
    expect(solidWorldX(course.solids[0], partial.distance)).toBe(solidWorldX(course.solids[0], full.distance));
    // Both then crash into the car at the same place.
    const crash = (frames: RunnerFrame[]): number => frames.find(({ phase }) => phase === "dead")!.distance;
    expect(crash(Array.from({ length: 400 }, () => runner.step(STEP_MS, { jumpHeld: false })))).toBeCloseTo(crash(play(course, "normal", [], 900)), 6);
  });

  it("steps back from anything that would crash at once", () => {
    const course = level({ hazards: [bush], solids: [{ ...car, x: 2_000 }] });
    expect(safeStart(course, 700, "normal")).toBe(700);
    expect(safeStart(course, 990, "normal")).toBeLessThan(900);
    expect(safeStart(course, 2_000, "hard")).toBeLessThan(1_900);
    expect(safeStart(course, -50, "normal")).toBe(0);
    expect(safeStart(course, 99_999, "normal")).toBeLessThan(course.length);
  });
});
