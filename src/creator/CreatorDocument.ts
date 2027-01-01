import type { LevelFile } from "../game/LevelFile";

const HISTORY_LIMIT = 300;

/** The Level being edited, with undo and redo. */
export class CreatorDocument {
  private past: LevelFile[] = [];
  private future: LevelFile[] = [];
  private previewed: LevelFile | null = null;

  constructor(private committed: LevelFile) {}

  /** What to draw: a drag in progress, or the last finished edit. */
  get file(): LevelFile { return this.previewed ?? this.committed; }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }

  /** Shows an unfinished edit, such as a drag, without adding an undo step. Edits start from `base`. */
  preview(edit: (base: LevelFile) => LevelFile): void { this.previewed = edit(this.committed); }

  cancelPreview(): void { this.previewed = null; }

  /** Turns the preview into one undo step. */
  commitPreview(): boolean {
    const file = this.previewed;
    this.previewed = null;
    return file !== null && this.apply(() => file);
  }

  /** Returns whether anything changed. */
  apply(edit: (file: LevelFile) => LevelFile): boolean {
    this.previewed = null;
    const next = edit(this.committed);
    if (next === this.committed) return false;
    this.past.push(this.committed);
    if (this.past.length > HISTORY_LIMIT) this.past.shift();
    this.future = [];
    this.committed = next;
    return true;
  }

  undo(): boolean { return this.step(this.past, this.future); }
  redo(): boolean { return this.step(this.future, this.past); }

  private step(from: LevelFile[], to: LevelFile[]): boolean {
    this.previewed = null;
    const file = from.pop();
    if (!file) return false;
    to.push(this.committed);
    this.committed = file;
    return true;
  }
}
