import { describe, expect, it } from "vitest";
import { defaultQASettings, forNewLevel, qaLevel, qaTuning } from "./QASettings";
import { FROZEN_COURSE } from "./testing/frozenCourse";
import { tuningForDifficulty } from "./Difficulty";

describe("QA settings", () => {
  it("preserves the authored course and difficulty at defaults", () => {
    expect(qaLevel(defaultQASettings(), FROZEN_COURSE)).toEqual(FROZEN_COURSE);
    expect(qaTuning(defaultQASettings(), "hard")).toEqual(tuningForDifficulty("hard"));
  });
  it("replaces only the chosen battle's robber count and keeps positions in proportion", () => {
    const level = qaLevel({ ...defaultQASettings(), robberCounts: { "battle-1": 7 }, frequency: 2 }, FROZEN_COURSE);
    expect(level.battles?.map(({ x, robberCount }) => [x / level.length, robberCount])).toEqual([[0.5, 2], [0.9, 7]]);
    expect(qaLevel({ ...defaultQASettings(), robberCounts: { "battle-0": 99 } }, FROZEN_COURSE).battles?.[0].robberCount).toBe(50);
    expect(qaLevel({ ...defaultQASettings(), robbers: false }, FROZEN_COURSE).battles).toEqual([]);
  });
  it("drops robber counts but keeps other settings when the Level changes", () => {
    const settings = { ...defaultQASettings(), speed: 0.5, robberCounts: { "battle-1": 7 } };
    expect(forNewLevel(settings)).toEqual({ ...settings, robberCounts: {} });
  });
  it("keeps each battle's own difficulty unless one is chosen", () => {
    const source = { ...FROZEN_COURSE, battles: [
      { id: "a", x: 1000, robberCount: 1, difficulty: "easy" as const }, { id: "b", x: 2000, robberCount: 1, difficulty: "medium" as const },
    ] };
    const difficulties = (bossDifficulty: "authored" | "easy" | "medium") =>
      qaLevel({ ...defaultQASettings(), bossDifficulty }, source).battles?.map(({ difficulty }) => difficulty);
    expect(difficulties("authored")).toEqual(["easy", "medium"]);
    expect(difficulties("easy")).toEqual(["easy", "easy"]);
    expect(difficulties("medium")).toEqual(["medium", "medium"]);
  });

  it("filters obstacle types and power objects without mutating the authored course", () => {
    const level = qaLevel({ ...defaultQASettings(), hazards: ["fireHydrant"], cars: false, flightPads: false, jumpOrbs: false }, FROZEN_COURSE);
    expect(level.hazards.length).toBeGreaterThan(0);
    expect(level.hazards.every(({ kind }) => kind === "fireHydrant")).toBe(true);
    expect(level.solids).toEqual([]);
    expect(level.powers).toEqual([]);
    expect(FROZEN_COURSE.solids.length).toBeGreaterThan(0);
  });
  it("scales all course positions together for reproducible frequency changes", () => {
    const level = qaLevel({ ...defaultQASettings(), frequency: 2 }, FROZEN_COURSE);
    expect(level.length).toBe(FROZEN_COURSE.length / 2);
    expect(level.hazards[0].x).toBe(FROZEN_COURSE.hazards[0].x / 2);
    expect(level.solids[0].x).toBe(FROZEN_COURSE.solids[0].x / 2);
    expect(level.coins[0].x).toBe(FROZEN_COURSE.coins[0].x / 2);
    expect(level.powers?.[0].x).toBe(FROZEN_COURSE.powers![0].x / 2);
  });
  it("adjusts jump height independently of gravity and multiplies difficulty speed", () => {
    const base = tuningForDifficulty("hard");
    const tuning = qaTuning({ ...defaultQASettings(), jumpHeight: 2, gravity: 1.5, speed: 0.5 }, "hard");
    expect(tuning.runSpeed).toBe(base.runSpeed / 2);
    expect(tuning.jumpVelocity ** 2 / (2 * tuning.gravity)).toBeCloseTo(2 * base.jumpVelocity ** 2 / (2 * base.gravity));
  });
});
