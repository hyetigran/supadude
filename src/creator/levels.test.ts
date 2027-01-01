import { describe, expect, it } from "vitest";
import type { LevelFile } from "../game/LevelFile";
import { newLevelId, openingFor, reorder } from "./levels";

const file = (name: string): LevelFile => ({ formatVersion: 1, name, order: 1, theme: "day", parts: [] });
const level = { id: "a", published: file("old"), draft: file("saved"), stamp: "s1" };

describe("managing levels", () => {
  it("knows whether browser work is current, newer, or in conflict with the saved file", () => {
    expect(openingFor(level, undefined)).toEqual({ type: "saved" });
    expect(openingFor(level, { file: file("saved"), baseStamp: "anything" })).toEqual({ type: "saved" });
    expect(openingFor(level, { file: file("mine"), baseStamp: "s1" })).toEqual({ type: "work" });
    expect(openingFor(level, { file: file("mine"), baseStamp: "s0" })).toEqual({ type: "conflict" });
  });
  it("makes ids the server accepts", () => {
    expect(newLevelId("  Rooftop Rush! ", [])).toBe("rooftop-rush");
    expect(newLevelId("Café", ["cafe", "cafe-2"])).toBe("cafe-3");
    expect(newLevelId("🙂", [])).toBe("level");
    expect(newLevelId("x".repeat(49) + " yz", [])).toBe("x".repeat(49));
  });
  it("moves a level and gives every level its own order number", () => {
    const levels = [{ id: "a", order: 1 }, { id: "b", order: 1 }, { id: "c", order: 3 }];
    expect([...reorder(levels, "c", -1)]).toEqual([["c", 2], ["b", 3]]);
    expect(reorder(levels, "a", -1).size).toBe(0);
    expect(reorder(levels, "c", 1).size).toBe(0);
  });
});
