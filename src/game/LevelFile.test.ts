import { describe, expect, it } from "vitest";
import { automaticFinishX, levelFromFile, loadLevel, parseLevelFile } from "./LevelFile";

const levelFiles = import.meta.glob("../levels/*.json", { eager: true, import: "default" });

const bush = { id: "a", kind: "bush", x: 600, units: 2 };
const file = (parts: unknown[] = [bush], extra: object = {}) =>
  ({ formatVersion: 1, name: "Test", order: 1, theme: "day", parts, ...extra });
const load = (data: unknown) => () => loadLevel(data, "test.json");

describe("level files in the repo", () => {
  it("has at least one", () => expect(Object.keys(levelFiles).length).toBeGreaterThan(0));

  it.each(Object.entries(levelFiles))("%s is valid", (path, data) => {
    expect(() => parseLevelFile(data, path)).not.toThrow();
  });
});

describe("loading a level file", () => {
  it("gives every Part kind its fixed size and stored settings", () => {
    const level = loadLevel(file([
      bush,
      { id: "pit", kind: "constructionPit", x: 700, units: 1 },
      { id: "tree", kind: "tree", x: 900 },
      { id: "car", kind: "car", x: 1100, power: "water" },
      { id: "van", kind: "van", x: 1300, power: "none" },
      { id: "coin", kind: "coin", x: 1300, altitude: 126 },
      { id: "orb", kind: "jumpOrb", x: 1400, altitude: 90 },
      { id: "pad", kind: "flightPad", x: 1500 },
      { id: "fight", kind: "robberBattle", x: 1600, robberCount: 4, difficulty: "easy" },
    ]), "test.json");

    expect(level.hazards).toEqual([
      { id: "a", kind: "bush", x: 600, bottom: 0, width: 60, height: 30 },
      { id: "pit", kind: "constructionPit", x: 700, bottom: 0, width: 30, height: 8 },
      { id: "tree", kind: "tree", x: 900, bottom: 44, width: 110, height: 92 },
    ]);
    expect(level.solids).toEqual([
      { id: "car", kind: "car", x: 1100, width: 96, height: 48, power: "water" },
      { id: "van", kind: "car", x: 1300, width: 128, height: 72, power: undefined },
    ]);
    expect(level.coins).toEqual([{ id: "coin", x: 1300, altitude: 126 }]);
    expect(level.totalCoins).toBe(1);
    expect(level.powers).toEqual([
      { id: "orb", kind: "jumpOrb", x: 1400, altitude: 90 },
      { id: "pad", kind: "flightPad", x: 1500, altitude: 12 },
    ]);
    expect(level.battles).toEqual([{ id: "fight", x: 1600, robberCount: 4, difficulty: "easy" }]);
  });

  it("puts the finish 360 px after the furthest Part edge, whatever the file order", () => {
    const parts = [{ id: "van", kind: "van", x: 1000, power: "none" }, bush];
    expect(loadLevel(file(parts), "test.json").length).toBe(1000 + 64 + 360);
  });

  it("accepts a finish at the closest allowed position or further, and rejects a closer one", () => {
    const closest = automaticFinishX(parseLevelFile(file(), "test.json").parts);
    expect(closest).toBe(990);
    expect(loadLevel(file([bush], { finishX: 990 }), "test.json").length).toBe(990);
    expect(levelFromFile(parseLevelFile(file([bush], { finishX: 5000 }), "test.json")).length).toBe(5000);
    expect(load(file([bush], { finishX: 989 }))).toThrow(/finishX must be at least 990/);
  });

  it.each([
    ["an unknown kind", { ...bush, kind: "spike" }, /parts\[0\] "a": kind "spike" is not a known Part kind/],
    ["an inherited property name as a kind", { ...bush, kind: "toString" }, /kind "toString" is not a known/],
    ["an unsupported width", { ...bush, units: 4 }, /parts\[0\] "a": units must be one of 1, 2, 3, got 4/],
    ["a free size", { ...bush, width: 75 }, /width is not a known field/],
    ["a missing car power", { id: "a", kind: "car", x: 600 }, /power must be one of none, fire, water, electricity, got nothing/],
    ["too many robbers", { id: "a", kind: "robberBattle", x: 600, robberCount: 51, difficulty: "medium" }, /robberCount must be a whole number from 1 to 50/],
    ["a position that is not a number", { ...bush, x: "600" }, /x must be a number above 0/],
    ["a missing id", { kind: "bush", x: 600, units: 2 }, /parts\[0\]: id must be non-empty text/],
    ["a Part that is not an object", null, /parts\[0\] must be an object/],
  ])("rejects %s", (_name, part, message) => expect(load(file([part]))).toThrow(message));

  it("rejects duplicate ids", () => {
    expect(load(file([bush, { ...bush, x: 800 }]))).toThrow(/parts\[1\] "a": id is already used/);
  });

  it("rejects bad file fields and other format versions", () => {
    expect(load(null)).toThrow(/test\.json is not a valid level file/);
    expect(load(file([bush], { formatVersion: 2 }))).toThrow(/formatVersion must be one of 1, got 2/);
    expect(load(file([bush], { theme: "space" }))).toThrow(/theme must be one of day, sunset, night/);
    expect(load({ ...file(), parts: undefined })).toThrow(/parts must be a list/);
  });

  it("reports every problem at once", () => {
    expect(load(file([{ ...bush, units: 0 }], { name: "" }))).toThrow(/name must be[\s\S]*units must be/);
  });
});
