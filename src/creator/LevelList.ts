import { ApiError, deleteDraft, fetchLevels, saveDraft, type StoredLevel } from "./api";
import { ask, h } from "./dom";
import { withSettings } from "./edits";
import { newLevelId, reorder, sameFile, savedFile } from "./levels";
import type { LevelFile } from "../game/LevelFile";
import { clearWork, readWork } from "./storage";

interface Entry { level: StoredLevel; file: LevelFile; unsaved: boolean }

/** Lists every Level. Renaming and reordering save the Level's Draft, including any unsaved work on it. */
export class LevelList {
  private readonly body = h("div");
  private readonly status = h("p", { role: "status" });
  private readonly dialog = h("dialog", { className: "creator-dialog creator-levels", "aria-label": "Levels" },
    h("h2", {}, "Levels"), this.body, this.status,
    h("div", { className: "creator-actions" },
      h("button", { type: "button", className: "primary", onclick: () => void this.run(() => this.create()) }, "New level"),
      h("button", { type: "button", onclick: () => this.dialog.close() }, "Close")));
  private entries: Entry[] = [];
  private broken: StoredLevel[] = [];
  private changed = false;

  /** `open` also reopens the current Level after the list changed it. */
  constructor(private readonly currentId: string, private readonly open: (id: string) => void) {
    this.dialog.addEventListener("close", () => {
      this.dialog.remove();
      if (this.changed) open(this.entries.some(({ level }) => level.id === currentId) ? currentId : this.entries[0].level.id);
    });
    document.body.append(this.dialog);
    this.dialog.showModal();
    void this.run(async () => {});
  }

  /** Runs one action, then shows the list as it is on disk. */
  private async run(action: () => Promise<void>): Promise<void> {
    this.status.textContent = "";
    for (const button of this.body.querySelectorAll("button")) button.disabled = true;
    try { await action(); } catch (error) {
      this.status.textContent = error instanceof ApiError && error.status === 409
        ? "That Level changed on disk. Open it to choose which version to keep." : (error as Error).message;
    }
    try { await this.load(); } catch (error) { this.status.textContent = (error as Error).message; }
    if (this.dialog.isConnected) this.render();
  }

  private async load(): Promise<void> {
    const levels = await fetchLevels();
    this.entries = levels.flatMap((level) => {
      const saved = savedFile(level);
      const file = readWork(level.id)?.file ?? saved;
      return file ? [{ level, file, unsaved: !sameFile(file, saved) }] : [];
    }).sort((a, b) => a.file.order - b.file.order || a.level.id.localeCompare(b.level.id));
    this.broken = levels.filter(({ problem }) => problem);
  }

  private render(): void {
    this.body.replaceChildren(
      ...this.entries.map((entry, index) => this.row(entry, index)),
      ...this.broken.map(({ id, problem }) => h("p", { className: "creator-problem" }, `${id}: ${problem}`)),
    );
  }

  private row(entry: Entry, index: number): HTMLElement {
    const { level, file, unsaved } = entry;
    const action = (label: string, run: () => Promise<void>, props: Record<string, unknown> = {}): HTMLElement =>
      h("button", { type: "button", onclick: () => void this.run(run), ...props }, label);
    const state = [
      !level.published ? "Draft only" : level.draft && !sameFile(level.draft, level.published) ? "Published, with a newer Draft" : "Published",
      unsaved && "unsaved work in this browser",
    ].filter(Boolean).join(" · ");
    return h("div", { className: "creator-row" },
      h("div", {}, h("strong", {}, file.name), h("small", {}, state)),
      h("button", { type: "button", className: level.id === this.currentId ? "" : "primary", onclick: () => this.leave(level.id) }, level.id === this.currentId ? "Back to editing" : "Open"),
      action("↑", () => this.move(level.id, -1), { disabled: index === 0, "aria-label": `Move ${file.name} up` }),
      action("↓", () => this.move(level.id, 1), { disabled: index === this.entries.length - 1, "aria-label": `Move ${file.name} down` }),
      action("Rename", () => this.rename(entry)),
      action("Duplicate", () => this.duplicate(entry)),
      action("Delete Draft", () => this.remove(entry), { className: "danger", disabled: !level.draft }),
    );
  }

  private leave(id: string): void {
    const reopen = this.changed || id !== this.currentId;
    this.changed = false;
    this.dialog.close();
    if (reopen) this.open(id);
  }

  /** Saves new settings on top of the newest work, so nothing unsaved is lost. */
  private async save({ level, file }: Entry, settings: Parameters<typeof withSettings>[1]): Promise<void> {
    await saveDraft(level.id, withSettings(file, settings), readWork(level.id)?.baseStamp ?? level.stamp);
    clearWork(level.id);
    if (level.id === this.currentId) this.changed = true;
  }

  private async move(id: string, step: -1 | 1): Promise<void> {
    const orders = reorder(this.entries.map(({ level, file }) => ({ id: level.id, order: file.order })), id, step);
    for (const entry of this.entries) {
      const order = orders.get(entry.level.id);
      if (order !== undefined) await this.save(entry, { order });
    }
  }

  private async rename(entry: Entry): Promise<void> {
    const answer = await ask({ title: "Rename level", text: entry.file.name, choices: [{ id: "ok", label: "Rename", className: "primary" }] });
    if (answer) await this.save(entry, { name: answer.text });
  }

  private async create(): Promise<void> {
    const answer = await ask({ title: "Name the new level", text: `Level ${this.entries.length + 1}`, choices: [{ id: "ok", label: "Create", className: "primary" }] });
    if (answer) await this.add({ formatVersion: 1, name: answer.text, order: 0, theme: "day", parts: [] });
  }

  private async duplicate({ file }: Entry): Promise<void> {
    const answer = await ask({ title: "Name the copy", text: `${file.name} copy`, choices: [{ id: "ok", label: "Duplicate", className: "primary" }] });
    if (answer) await this.add({ ...file, name: answer.text });
  }

  private async add(file: LevelFile): Promise<void> {
    const taken = [...this.entries.map(({ level }) => level.id), ...this.broken.map(({ id }) => id)];
    const id = newLevelId(file.name, taken);
    const order = Math.max(0, ...this.entries.map((entry) => entry.file.order)) + 1;
    clearWork(id);
    await saveDraft(id, { ...file, order }, "new");
    this.leave(id);
  }

  private async remove({ level, file }: Entry): Promise<void> {
    const answer = await ask({
      title: `Delete the Draft of ${file.name}?`,
      message: level.published ? "The Published version stays as it is. Changes made since it was published are lost."
        : "This Level was never published, so deleting its Draft removes it completely.",
      choices: [{ id: "delete", label: "Delete Draft", className: "danger" }],
    });
    if (!answer) return;
    await deleteDraft(level.id);
    clearWork(level.id);
    if (level.id === this.currentId) this.changed = true;
  }
}
