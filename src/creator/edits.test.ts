import { describe, expect, it } from "vitest";
import level1 from "../levels/level-1.json?raw";
import { parseLevelFile, serializeLevelFile, type LevelFile, type Part } from "../game/LevelFile";
import { CreatorDocument } from "./CreatorDocument";
import { addParts, changeParts, copyParts, insertSpace, moveParts, nextId, removeParts, removeSpace, snapTo, withFinish, withSettings } from "./edits";
import { PALETTE, newPart, partAt, partEvents } from "./parts";

const bush: Part = { id: "bush-1", kind: "bush", x: 600, units: 2 };
const coin: Part = { id: "coin-1", kind: "coin", x: 700, altitude: 90 };
const file: LevelFile = { formatVersion: 1, name: "Test", order: 1, theme: "day", parts: [bush, coin] };
const ids = (...list: string[]) => new Set(list);

describe("level file text", () => {
  it("writes Level 1 back exactly as it was read", () => {
    expect(serializeLevelFile(parseLevelFile(JSON.parse(level1), "level-1.json"))).toBe(level1);
  });
  it("writes an empty Level that loads again", () => {
    const empty = { ...file, parts: [] };
    expect(parseLevelFile(JSON.parse(serializeLevelFile(empty)), "empty")).toEqual(empty);
  });
});

describe("parts", () => {
  it.each(PALETTE.flatMap(([, kinds]) => kinds))("creates a %s that the game accepts", (kind) => {
    const part = newPart(kind, "new", 800, 100);
    expect(() => parseLevelFile({ ...file, parts: [part] }, "test")).not.toThrow();
    const { hazards, solids, coins, powers, battles } = partEvents(part);
    expect([...hazards, ...solids, ...coins, ...powers ?? [], ...battles ?? []]).toHaveLength(1);
  });
  it("picks the smallest Part under the cursor", () => {
    const car: Part = { id: "car", kind: "car", x: 700, power: "none" };
    const low: Part = { ...coin, altitude: 15 };
    expect(partAt([car, low], 700, 15, 0)).toBe(low);
    expect(partAt([car, low], 670, 15, 0)).toBe(car);
    expect(partAt([car, low], 800, 15, 0)).toBeUndefined();
  });
});

describe("edits", () => {
  it("adds, changes, and removes Parts without touching the original", () => {
    const id = nextId(file.parts, "bush");
    expect(id).toBe("bush-2");
    const added = addParts(file, [newPart("bush", id, 900, 0)]);
    expect(added.parts).toHaveLength(3);
    const changed = changeParts(added, ids(id), (part) => ({ ...part, units: 3 }) as Part);
    expect(changed.parts[2]).toMatchObject({ id, units: 3 });
    expect(removeParts(changed, ids("bush-1", id)).parts).toEqual([coin]);
    expect(file.parts).toEqual([bush, coin]);
  });
  it("returns the same file when nothing changes", () => {
    expect(moveParts(file, ids("bush-1"), 0, 50)).toBe(file);
    expect(removeParts(file, ids("missing"))).toBe(file);
    expect(withFinish(file, undefined)).toBe(file);
    expect(withSettings(file, { name: "Test" })).toBe(file);
  });
  it("keeps spacing when a group reaches the start, and keeps heights in reach", () => {
    const moved = moveParts(file, ids("bush-1", "coin-1"), -5000, -5000);
    expect(moved.parts[1].x - moved.parts[0].x).toBe(100);
    expect(moved.parts[0].x).toBe(30);
    expect(moved.parts[1]).toMatchObject({ altitude: 10 });
    expect(moveParts(file, ids("coin-1"), 0, 5000).parts[1]).toMatchObject({ x: 700, altitude: 262 });
  });
  it("only stores a finish further out than the automatic one", () => {
    expect(withFinish(file, 900)).toBe(file);
    const far = withFinish(file, 3000);
    expect(far.finishX).toBe(3000);
    expect("finishX" in withFinish(far, undefined)).toBe(false);
    // A Part pushed past the stored finish makes it automatic again.
    expect("finishX" in moveParts(far, ids("bush-1"), 5000, 0)).toBe(false);
  });
  it("snaps to the grid, or to whole pixels when snapping is off", () => {
    expect([snapTo(536.4, 10), snapTo(536.4, 0)]).toEqual([540, 536]);
  });
});

describe("undo history", () => {
  it("undoes and redoes each edit, and a drag is one step", () => {
    const doc = new CreatorDocument(file);
    for (const dx of [10, 20, 30]) doc.preview((base) => moveParts(base, ids("bush-1"), dx, 0));
    expect(doc.file.parts[0].x).toBe(630);
    expect(doc.canUndo).toBe(false);
    expect(doc.commitPreview()).toBe(true);
    doc.apply((current) => removeParts(current, ids("coin-1")));
    expect(doc.undo() && doc.file.parts.length).toBe(2);
    expect(doc.undo() && doc.file).toBe(file);
    expect(doc.undo()).toBe(false);
    expect(doc.redo() && doc.file.parts[0].x).toBe(630);
    doc.apply((current) => removeParts(current, ids("bush-1")));
    expect(doc.canRedo).toBe(false);
  });
  it("adds no step for a cancelled drag or an edit that changes nothing", () => {
    const doc = new CreatorDocument(file);
    doc.preview((base) => moveParts(base, ids("bush-1"), 50, 0));
    doc.cancelPreview();
    expect(doc.file).toBe(file);
    expect(doc.apply((current) => current)).toBe(false);
    expect(doc.canUndo).toBe(false);
  });
});

describe("whole sections", () => {
  const fight: Part = { id: "robberBattle-1", kind: "robberBattle", x: 1_000, robberCount: 2, difficulty: "easy" };
  const long: LevelFile = { ...file, finishX: 3_000, parts: [bush, coin, fight] };
  const xs = ({ parts }: LevelFile) => parts.map(({ x }) => x);

  it("moves a group as one, stopping together at the start, the ceiling, and the ground", () => {
    expect(xs(moveParts(file, ids("bush-1", "coin-1"), -5_000, 0))).toEqual([30, 130]);
    const coins: LevelFile = { ...file, parts: [coin, { ...coin, id: "coin-2", altitude: 200 }] };
    const altitudes = (moved: LevelFile) => moved.parts.map((part) => "altitude" in part ? part.altitude : null);
    expect(altitudes(moveParts(coins, ids("coin-1", "coin-2"), 0, 999))).toEqual([152, 262]);
    expect(altitudes(moveParts(coins, ids("coin-1", "coin-2"), 0, -999))).toEqual([10, 120]);
  });

  it("copies with new ids and the same spacing, also into another Level", () => {
    const copies = copyParts(long, [bush, coin, { ...coin, id: "x", x: 720 }], 500);
    expect(copies.map(({ id, x }) => [id, x])).toEqual([["bush-2", 1_100], ["coin-2", 1_200], ["coin-3", 1_220]]);
    expect(copyParts({ ...file, parts: [] }, [bush], 0)[0].id).toBe("bush-1");
    expect(copyParts(file, [bush, coin], -5_000).map(({ x }) => x)).toEqual([30, 130]);
    expect(() => parseLevelFile(addParts(long, copies), "test")).not.toThrow();
  });

  it("inserts space before everything after a point", () => {
    const wider = insertSpace(long, 650, 200);
    expect(xs(wider)).toEqual([600, 900, 1_200]);
    expect(wider.finishX).toBe(3_200);
    expect(insertSpace(file, 5_000, 200)).toBe(file);
  });

  it("removes empty space, and refuses when a Part is in it", () => {
    const shorter = removeSpace(long, 740, 200);
    expect(xs(shorter)).toEqual([600, 700, 800]);
    expect(shorter.finishX).toBe(2_800);
    expect(removeSpace(long, 620, 200)).toBe(long);
    expect(removeSpace(long, 740, 300)).toBe(long);
    expect(xs(removeSpace(insertSpace(long, 650, 200), 650, 200))).toEqual(xs(long));
  });

  it("makes each one undo step", () => {
    const doc = new CreatorDocument(long);
    doc.apply((current) => insertSpace(current, 650, 200));
    doc.apply((current) => addParts(current, copyParts(current, [bush, coin], 500)));
    doc.undo();
    doc.undo();
    expect(doc.file).toBe(long);
    expect(doc.canUndo).toBe(false);
  });
});
