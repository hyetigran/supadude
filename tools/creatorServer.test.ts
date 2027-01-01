import { createServer, type Server } from "node:http";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCreatorHandler, isSameOrigin } from "./creatorServer";
import type { LevelFile } from "../src/game/LevelFile";
import { gameplayFingerprint, withRuns } from "../src/creator/qualifying";
import { LevelStore } from "./levelStore";

const file = (name = "Test") => ({ formatVersion: 1, name, order: 1, theme: "day", parts: [{ id: "a", kind: "bush", x: 600, units: 1 }] });
let root: string, server: Server, origin: string;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "levels-"));
  writeFileSync(join(root, "one.json"), JSON.stringify(file("One")));
  server = createServer(createCreatorHandler(new LevelStore(root)));
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
});
afterEach(async () => {
  await new Promise((done) => server.close(done));
  rmSync(root, { recursive: true });
});

const call = async (method: string, path: string, body?: unknown, headers: Record<string, string> = { origin }) => {
  const response = await fetch(origin + path, { method, headers, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
};
const level = async (id: string) => (await call("GET", "/levels")).body.find((entry: { id: string }) => entry.id === id);

describe("Level Creator server", () => {
  it("saves a Draft beside the Published file and reads the same Level back", async () => {
    const { stamp } = await level("one");
    const saved = await call("PUT", "/levels/one/draft", { file: file("Renamed"), baseStamp: stamp });
    expect(saved.status).toBe(200);
    expect(await level("one")).toEqual(saved.body);
    expect(saved.body).toMatchObject({ draft: file("Renamed"), published: file("One") });
    expect(readFileSync(join(root, "drafts/one.json"), "utf8")).toContain('\n    { "id": "a", "kind": "bush", "x": 600, "units": 1 }\n');
    expect(readdirSync(join(root, "drafts"))).toEqual(["one.json"]);
  });

  it("creates a new Level only when the id is still free", async () => {
    expect((await call("PUT", "/levels/two/draft", { file: file(), baseStamp: "new" })).status).toBe(200);
    expect((await call("PUT", "/levels/two/draft", { file: file(), baseStamp: "new" })).status).toBe(409);
  });

  it("refuses to overwrite a file that changed on disk", async () => {
    const { stamp } = await level("one");
    writeFileSync(join(root, "one.json"), JSON.stringify(file("Edited by hand")));
    const refused = await call("PUT", "/levels/one/draft", { file: file(), baseStamp: stamp });
    expect(refused).toMatchObject({ status: 409, body: { error: expect.stringContaining("changed on disk") } });
    expect(existsSync(join(root, "drafts/one.json"))).toBe(false);
  });

  it("deletes only the Draft", async () => {
    await call("PUT", "/levels/one/draft", { file: file(), baseStamp: (await level("one")).stamp });
    expect((await call("DELETE", "/levels/one/draft")).status).toBe(200);
    expect(await level("one")).toMatchObject({ draft: null, published: file("One") });
    expect((await call("DELETE", "/levels/one/draft")).status).toBe(404);
  });

  it("publishes a beaten Level, drops its runs and Draft, and leaves players' version alone until then", async () => {
    const edited = { ...file("Edited"), parts: [{ id: "a", kind: "bush", x: 700, units: 1 }] } as LevelFile;
    const draft = await call("PUT", "/levels/one/draft", { file: edited, baseStamp: (await level("one")).stamp });
    const before = readFileSync(join(root, "one.json"), "utf8");
    const refused = await call("PUT", "/levels/one/publish", { file: edited, baseStamp: draft.body.stamp });
    expect(refused).toMatchObject({ status: 422, body: { error: "Edited still has to be beaten on normal and hard" } });
    expect(readFileSync(join(root, "one.json"), "utf8")).toBe(before);

    const fingerprint = gameplayFingerprint(edited);
    const beaten = withRuns(edited, [{ difficulty: "normal", fingerprint }, { difficulty: "hard", fingerprint }], null);
    expect((await call("PUT", "/levels/one/publish", { file: beaten, baseStamp: "old" })).status).toBe(409);
    const published = await call("PUT", "/levels/one/publish", { file: beaten, baseStamp: draft.body.stamp });
    expect(published).toMatchObject({ status: 200, body: { draft: null } });
    expect(published.body.published).toEqual(edited);
    expect(readdirSync(join(root, "drafts"))).toEqual([]);
  });

  it("publishes a rename of shipped gameplay without new runs", async () => {
    const { stamp } = await level("one");
    expect((await call("PUT", "/levels/one/publish", { file: file("New name"), baseStamp: stamp })).body.published.name).toBe("New name");
  });

  it("refuses requests from anywhere but its own page", async () => {
    const { stamp } = await level("one");
    for (const headers of [{}, { origin: "http://evil.example" }, { origin: "http://127.0.0.1:1" }, { origin: "null" }] as Record<string, string>[]) {
      expect((await call("PUT", "/levels/one/draft", { file: file(), baseStamp: stamp }, headers)).status).toBe(403);
      expect((await call("DELETE", "/levels/one/draft", undefined, headers)).status).toBe(403);
    }
    expect(isSameOrigin({ origin: "http://evil.example", host: "evil.example" })).toBe(false);
    expect(isSameOrigin({ origin: "http://localhost:4173", host: "localhost:4173" })).toBe(true);
  });

  it("cannot be pointed outside the levels folder", async () => {
    for (const id of ["..%2Fescape", "..%2F..%2Fpackage", "a%2Fb", "%00", "A", "a.b", "-a", "%E0%A4%A"]) {
      expect((await call("PUT", `/levels/${id}/draft`, { file: file(), baseStamp: "new" })).status, id).toBe(400);
    }
    expect(readdirSync(root)).toEqual(["one.json"]);
  });

  it("rejects invalid Levels and bodies with the reason", async () => {
    const { stamp } = await level("one");
    expect(await call("PUT", "/levels/one/draft", { file: { ...file(), theme: "space" }, baseStamp: stamp }))
      .toMatchObject({ status: 422, body: { error: expect.stringContaining("theme must be one of") } });
    expect((await call("PUT", "/levels/one/draft", "nope")).status).toBe(400);
    expect((await call("POST", "/levels/one/other", {})).status).toBe(404);
  });

  it("still lists a Level whose file is broken, and says why", async () => {
    writeFileSync(join(root, "broken.json"), "{");
    expect(await level("broken")).toMatchObject({ published: null, problem: expect.any(String) });
  });
});
