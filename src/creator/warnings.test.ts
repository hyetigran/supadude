import { describe, expect, it } from "vitest";
import frozen from "../game/testing/frozen-course.json";
import { parseLevelFile, type LevelFile, type Part } from "../game/LevelFile";
import { PUBLISHED_LEVELS } from "../game/PublishedLevels";
import { findWarnings } from "./warnings";

const file = (...parts: Part[]): LevelFile => ({ formatVersion: 1, name: "Test", order: 1, theme: "day", parts });
const bush = (id: string, x: number): Part => ({ id, kind: "bush", x, units: 1 });
const battle = (id: string, x: number): Part => ({ id, kind: "robberBattle", x, robberCount: 1, difficulty: "easy" });
const warnings = (...parts: Part[]) => findWarnings(file(...parts)).map(({ message, partIds }) => [message, ...partIds]);

describe("warnings", () => {
  it("finds overlapping Parts, but not ones that only touch", () => {
    expect(warnings(bush("a", 1_000), bush("b", 1_029))).toEqual([["Bush overlaps a Bush.", "b", "a"]]);
    expect(warnings(bush("a", 1_000), bush("b", 1_030))).toEqual([]);
    expect(warnings({ id: "car", kind: "car", x: 1_000, power: "none" }, { id: "van", kind: "van", x: 1_112, power: "none" })).toEqual([]);
  });
  it("looks past small Parts inside a wide one", () => {
    const wide: Part = { id: "wide", kind: "van", x: 1_000, power: "none" };
    expect(warnings(wide, { id: "coin", kind: "coin", x: 950, altitude: 200 }, bush("b", 1_040))).toEqual([["Bush overlaps a Van.", "b", "wide"]]);
  });
  it("allows Parts above each other, and anything around a fight", () => {
    expect(warnings(bush("a", 1_000), { id: "coin", kind: "coin", x: 1_000, altitude: 90 }, battle("b", 1_000))).toEqual([]);
  });
  it("finds Parts too close to the start", () => {
    expect(warnings(bush("a", 535))).toEqual([]);
    expect(warnings(bush("a", 534))).toEqual([["Bush is 519 px from the start. Leave at least 520 px.", "a"]]);
    expect(warnings(battle("a", 519))).toHaveLength(1);
  });
  it("finds fights less than a screen apart", () => {
    expect(warnings(battle("a", 1_000), battle("b", 1_800))).toEqual([]);
    expect(warnings(battle("b", 1_799), battle("a", 1_000))).toEqual([["Robber Battle starts 799 px after the one before. Leave at least 800 px.", "b", "a"]]);
  });
  it("has nothing to say about the original course", () => {
    expect(findWarnings(parseLevelFile(frozen, "frozen"))).toEqual([]);
    expect(findWarnings(PUBLISHED_LEVELS.find(({ id }) => id === "level-1")!.file)).toEqual([]);
  });
});
