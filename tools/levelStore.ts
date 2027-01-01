import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { missingRuns } from "../src/creator/qualifying";
import { parseLevelFile, serializeLevelFile, type LevelFile } from "../src/game/LevelFile";

/** A refused request, with the HTTP status that explains it. */
export class StoreError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export interface StoredLevel {
  id: string;
  published: LevelFile | null;
  draft: LevelFile | null;
  /** Identifies what is on disk now, so a save can tell whether someone else changed it. */
  stamp: string;
  /** Set when a file on disk cannot be read as a Level. */
  problem?: string;
}

const ID = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
const hash = (text: string): string => createHash("sha1").update(text).digest("hex").slice(0, 16);

/** Reads and writes Level files. Ids are checked before they become a path, so nothing outside `root` is reachable. */
export class LevelStore {
  /** `beforePublish` hears about a Published file just before it is written. */
  constructor(private readonly root: string, private readonly beforePublish: (path: string) => void = () => {}) {}

  list(): StoredLevel[] {
    const ids = (directory: string): string[] => existsSync(directory)
      ? readdirSync(directory).filter((name) => name.endsWith(".json")).map((name) => name.slice(0, -5)).filter((id) => ID.test(id)) : [];
    return [...new Set([...ids(this.root), ...ids(join(this.root, "drafts"))])].sort().map((id) => this.read(id));
  }

  read(id: string): StoredLevel {
    const problems: string[] = [];
    const load = (path: string): LevelFile | null => {
      const text = this.text(path);
      if (text === null) return null;
      try { return parseLevelFile(JSON.parse(text), path.slice(this.root.length + 1)); } catch (error) {
        problems.push((error as Error).message);
        return null;
      }
    };
    return { id, published: load(this.publishedPath(id)), draft: load(this.draftPath(id)), stamp: this.stamp(id), ...(problems.length > 0 && { problem: problems.join("\n") }) };
  }

  saveDraft(id: string, data: unknown, baseStamp: unknown): StoredLevel {
    const file = this.check(id, data);
    this.checkStamp(id, baseStamp);
    this.write(this.draftPath(id), serializeLevelFile(file));
    return this.read(id);
  }

  /** Replaces what players get, and removes the Draft that became it. */
  publish(id: string, data: unknown, baseStamp: unknown): StoredLevel {
    const file = this.check(id, data);
    this.checkStamp(id, baseStamp);
    const path = this.publishedPath(id);
    const missing = missingRuns(file, this.read(id).published);
    if (missing.length > 0) throw new StoreError(422, `${file.name} still has to be beaten on ${missing.join(" and ")}`);
    const { qualifyingRuns: _runs, ...published } = file;
    this.beforePublish(path);
    this.write(path, serializeLevelFile(published));
    if (existsSync(this.draftPath(id))) unlinkSync(this.draftPath(id));
    return this.read(id);
  }

  deleteDraft(id: string): void {
    const path = this.draftPath(id);
    if (!existsSync(path)) throw new StoreError(404, `${id} has no Draft`);
    unlinkSync(path);
  }

  private check(id: string, data: unknown): LevelFile {
    try { return parseLevelFile(data, id); } catch (error) { throw new StoreError(422, (error as Error).message); }
  }

  private checkStamp(id: string, baseStamp: unknown): void {
    if (baseStamp !== this.stamp(id)) throw new StoreError(409, `${id} changed on disk since it was opened`);
  }

  private stamp(id: string): string {
    const draft = this.text(this.draftPath(id));
    if (draft !== null) return `draft-${hash(draft)}`;
    const published = this.text(this.publishedPath(id));
    return published === null ? "new" : `published-${hash(published)}`;
  }

  private publishedPath(id: string): string { return join(this.root, `${this.checkId(id)}.json`); }
  private draftPath(id: string): string { return join(this.root, "drafts", `${this.checkId(id)}.json`); }

  private checkId(id: string): string {
    if (!ID.test(id)) throw new StoreError(400, `${JSON.stringify(id)} is not a valid Level id`);
    return id;
  }

  private text(path: string): string | null { return existsSync(path) ? readFileSync(path, "utf8") : null; }

  /** Writes beside the target first, so a crash never leaves half a Level. */
  private write(path: string, text: string): void {
    mkdirSync(join(path, ".."), { recursive: true });
    const temporary = `${path}.tmp`;
    writeFileSync(temporary, text);
    renameSync(temporary, path);
  }
}
