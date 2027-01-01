import type { LevelFile, Part } from "../game/LevelFile";
import type { Difficulty } from "../game/Difficulty";
import { VIEWPORT } from "../game/Viewport";
import { CreatorDocument } from "./CreatorDocument";
import { addParts, changeParts, moveParts, nextId, removeParts, snapTo, withFinish } from "./edits";
import { finishX, newPart, type PartKind } from "./parts";
import { ApiError, fetchLevels, saveDraft } from "./api";
import { ask } from "./dom";
import { sameFile, savedFile } from "./levels";
import { clearWork, writeWork } from "./storage";

export type Tool = "select" | "play" | "jump" | PartKind;

export const GRID = 10;
export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2;
/** Street shown before the start and after the finish. */
const MARGIN_LEFT = 120;
const MARGIN_RIGHT = 1_200;

/** Everything the Level Creator knows. The scene draws it, the panel controls it, and it outlives both. */
export class Creator {
  readonly doc: CreatorDocument;
  selection: ReadonlySet<string> = new Set();
  tool: Tool = "select";
  snap = true;
  /** World x of the left edge, and screen pixels per world pixel. */
  view = { x: -MARGIN_LEFT, zoom: 1 };
  /** Used for test play and for the jump arc. */
  difficulty: Difficulty = "normal";
  /** Takeoff point of the jump arc left on the street. */
  arcX: number | null = null;
  message = "";
  private readonly listeners = new Set<() => void>();

  private saving = false;

  /** `base` is what is saved on disk, and the stamp that proves it has not changed since. */
  constructor(readonly id: string, file: LevelFile, private base: { file: LevelFile; stamp: string }) {
    this.doc = new CreatorDocument(file);
  }

  get unsaved(): boolean { return !sameFile(this.file, this.base.file); }

  get file(): LevelFile { return this.doc.file; }
  get selectedParts(): Part[] { return this.file.parts.filter(({ id }) => this.selection.has(id)); }
  get grid(): number { return this.snap ? GRID : 0; }
  get viewWidth(): number { return VIEWPORT.width / this.view.zoom; }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Changes anything that is not part of the Level, such as the tool or the selection. */
  set(change: Partial<Pick<Creator, "selection" | "tool" | "snap" | "message" | "difficulty" | "arcX">>): void {
    Object.assign(this, change);
    this.notify();
  }

  edit(edit: (file: LevelFile) => LevelFile, selection?: ReadonlySet<string>): void {
    if (this.doc.apply(edit)) this.keep();
    if (selection) this.selection = selection;
    this.notify();
  }

  place(kind: PartKind, x: number, altitude: number): void {
    const part = newPart(kind, nextId(this.file.parts, kind), snapTo(x, this.grid), snapTo(altitude, this.grid));
    this.edit((file) => addParts(file, [part]), new Set([part.id]));
  }

  changeSelected(change: (part: Part) => Part): void {
    this.edit((file) => changeParts(file, this.selection, change));
  }

  nudge(dx: number, dAltitude: number): void {
    this.edit((file) => moveParts(file, this.selection, dx, dAltitude));
  }

  deleteSelected(): void {
    this.edit((file) => removeParts(file, this.selection), new Set());
  }

  /** `anchor` is the Part under the cursor: it lands on the grid and the rest keep their spacing. */
  dragParts(anchor: Part, dx: number, dAltitude: number, snap: boolean): void {
    const grid = snap ? GRID : 0;
    const x = dx === 0 ? 0 : snapTo(anchor.x + dx, grid) - anchor.x;
    const from = "altitude" in anchor ? anchor.altitude : 0;
    const altitude = dAltitude === 0 ? 0 : snapTo(from + dAltitude, grid) - from;
    this.doc.preview((file) => moveParts(file, this.selection, x, altitude));
    this.notify();
  }

  dragFinish(x: number, snap: boolean): void {
    this.doc.preview((file) => withFinish(file, snapTo(x, snap ? GRID : 0)));
    this.notify();
  }

  endDrag(): void {
    if (this.doc.commitPreview()) this.keep();
    this.notify();
  }

  cancelDrag(): void {
    this.doc.cancelPreview();
    this.notify();
  }

  undo(): void { if (this.doc.undo()) this.afterHistory(); }
  redo(): void { if (this.doc.redo()) this.afterHistory(); }

  setView(x: number, zoom = this.view.zoom): void {
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
    const width = VIEWPORT.width / nextZoom;
    const furthest = Math.max(-MARGIN_LEFT, finishX(this.file) + MARGIN_RIGHT - width);
    this.view = { x: Math.min(furthest, Math.max(-MARGIN_LEFT, x)), zoom: nextZoom };
    this.notify();
  }

  /** Zooms while keeping the street at `worldX` in the same place on screen. */
  zoomAt(factor: number, worldX = this.view.x + this.viewWidth / 2): void {
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, this.view.zoom * factor));
    this.setView(worldX - (worldX - this.view.x) * this.view.zoom / zoom, zoom);
  }

  centerOn(x: number): void { this.setView(x - this.viewWidth / 2); }

  /** Writes the Draft file. Returns whether the Level on disk now matches the one on screen. */
  async save(): Promise<boolean> {
    if (this.saving) return false;
    if (!this.unsaved) { this.set({ message: "Already saved" }); return true; }
    this.saving = true;
    const { file } = this;
    try {
      const level = await saveDraft(this.id, file, this.base.stamp);
      this.base = { file: savedFile(level)!, stamp: level.stamp };
      if (this.unsaved) this.keep(); else clearWork(this.id);
      this.message = "Saved";
      return !this.unsaved;
    } catch (error) {
      this.message = `Not saved: ${(error as Error).message}`;
      if (error instanceof ApiError && error.status === 409) await this.resolveConflict();
      return false;
    } finally {
      this.saving = false;
      this.notify();
    }
  }

  private async resolveConflict(): Promise<void> {
    const level = (await fetchLevels()).find(({ id }) => id === this.id);
    const saved = level && savedFile(level);
    const answer = await ask({
      title: `${this.file.name} changed on disk`,
      message: saved ? "The saved file is newer than the one you opened. Nothing has been overwritten." : "The saved file is gone. Save again to write it back.",
      choices: [{ id: "mine", label: "Keep my version", className: "primary" }, ...(saved ? [{ id: "saved", label: "Use the saved file", className: "danger" }] : [])],
    });
    if (!answer) return;
    this.base = { file: saved ?? this.base.file, stamp: level?.stamp ?? "new" };
    if (answer.choice === "saved" && saved) {
      this.edit(() => saved, new Set());
      clearWork(this.id);
      this.message = "Loaded the saved file. Undo brings your version back.";
    } else {
      this.keep();
      this.message = "Your version is kept. Save again to replace the file.";
    }
  }

  private afterHistory(): void {
    const ids = new Set(this.file.parts.map(({ id }) => id));
    this.selection = new Set([...this.selection].filter((id) => ids.has(id)));
    this.keep();
    this.notify();
  }

  private keep(): void {
    this.message = writeWork(this.id, { file: this.file, baseStamp: this.base.stamp }) ? "" : "This browser is out of storage, so your work is not being kept.";
  }

  private notify(): void { for (const listener of [...this.listeners]) listener(); }
}
