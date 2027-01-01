import { describe, expect, it } from "vitest";
import { PUBLISHED_LEVELS, readPublishedLevels } from "./PublishedLevels";

const file = (name: string, order: number) =>
  ({ formatVersion: 1, name, order, theme: "day", parts: [{ id: "a", kind: "bush", x: 600, units: 1 }] });

describe("published levels", () => {
  it("lists levels in their set order, then by id", () => {
    const levels = readPublishedLevels({ "../levels/b.json": file("B", 2), "../levels/z.json": file("Z", 1), "../levels/a.json": file("A", 2) });
    expect(levels.map(({ id, name }) => [id, name])).toEqual([["z", "Z"], ["a", "A"], ["b", "B"]]);
    expect(levels[0].level.hazards).toHaveLength(1);
  });

  it("names the file when a level is invalid", () => {
    expect(() => readPublishedLevels({ "../levels/bad.json": {} })).toThrow(/bad\.json is not a valid level file/);
  });

  it("ships at least one level", () => expect(PUBLISHED_LEVELS.length).toBeGreaterThan(0));
});
