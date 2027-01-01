import { describe, expect, it } from "vitest";
import { parseLevelFile, serializeLevelFile, type LevelFile } from "../game/LevelFile";
import { Creator } from "./Creator";
import { addParts, moveParts, withFinish, withSettings } from "./edits";
import { gameplayFingerprint, missingRuns, runsIn, withRuns } from "./qualifying";

const file: LevelFile = { formatVersion: 1, name: "A", order: 1, theme: "day", parts: [
  { id: "a", kind: "bush", x: 600, units: 1 }, { id: "b", kind: "coin", x: 700, altitude: 50 },
] };
const beaten = (of: LevelFile) => (["normal", "hard"] as const).map((difficulty) => ({ difficulty, fingerprint: gameplayFingerprint(of) }));

describe("qualifying runs", () => {
  it("fingerprints gameplay only", () => {
    const same = gameplayFingerprint(file);
    expect(gameplayFingerprint(withSettings(file, { name: "B", order: 9, theme: "night" }))).toBe(same);
    expect(gameplayFingerprint({ ...file, parts: [...file.parts].reverse().map((part, index) => ({ ...part, id: `new-${index}` })) })).toBe(same);
    expect(gameplayFingerprint(moveParts(file, new Set(["a"]), 1, 0))).not.toBe(same);
    expect(gameplayFingerprint(moveParts(file, new Set(["b"]), 0, 1))).not.toBe(same);
    expect(gameplayFingerprint(withFinish(file, 2_000))).not.toBe(same);
  });

  it("needs both difficulties, on exactly this gameplay", () => {
    expect(missingRuns(file, null)).toEqual(["normal", "hard"]);
    expect(missingRuns(withRuns(file, beaten(file).slice(0, 1), null), null)).toEqual(["hard"]);
    const done = withRuns(file, beaten(file), null);
    expect(missingRuns(done, null)).toEqual([]);
    expect(missingRuns(addParts(done, [{ id: "c", kind: "bush", x: 900, units: 1 }]), null)).toEqual(["normal", "hard"]);
  });

  it("needs no runs for gameplay that is already published, until it changes", () => {
    const renamed = withSettings(file, { name: "New name" });
    expect(missingRuns(renamed, file)).toEqual([]);
    expect(missingRuns(moveParts(renamed, new Set(["a"]), 10, 0), file)).toEqual(["normal", "hard"]);
  });

  it("survives a save and load", () => {
    const done = withRuns(file, beaten(file), null);
    expect(runsIn(parseLevelFile(JSON.parse(serializeLevelFile(done)), "test"))).toEqual(beaten(file));
  });

  it("discards runs on an edit and restores them on undo", () => {
    const creator = new Creator("a", file, { file, stamp: "s", published: null });
    creator.recordRun(file, "normal");
    creator.recordRun(file, "hard");
    expect(creator.missing).toEqual([]);
    expect(creator.unsaved).toBe(true);
    creator.edit((current) => moveParts(current, new Set(["a"]), 10, 0));
    expect(creator.missing).toEqual(["normal", "hard"]);
    creator.edit((current) => withSettings(current, { name: "B" }));
    creator.undo();
    creator.undo();
    expect(creator.missing).toEqual([]);
  });
});
