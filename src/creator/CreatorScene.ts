import Phaser from "phaser";
import { Backdrop } from "../game/Backdrop";
import { createRobberImage } from "../game/BattleField";
import { levelFromFile, type LevelTheme, type Part } from "../game/LevelFile";
import { createCoinArt, createFinishArt, createHazardArt, createPowerArt, createSolidArt } from "../game/TrackArt";
import { RUNNER_TUNING } from "../game/Runner";
import { RENDER_SCALE, VIEWPORT } from "../game/Viewport";
import { DEPTH_HUD, DEPTH_TRACK, groundYForViewport } from "../game/VisualScale";
import { MIN_ZOOM, type Creator } from "./Creator";
import { snapTo } from "./edits";
import { jumpArc, type ArcEnd } from "./testPlay";
import { finishX, newPart, partAt, partBox, partEvents, type Box } from "./parts";

const GROUND_Y = groundYForViewport(VIEWPORT.height);
/** Screen pixels the pointer moves along an axis before a drag affects it, so a click never nudges a Part. */
const DRAG_THRESHOLD = 4;
const SELECTED_COLOR = 0x2563eb;
const WARNING_COLOR = 0xd97706;
const HOVER_COLOR = 0x0f172a;
const FINISH_HALF_WIDTH = 50;
const ARC_COLORS: Record<ArcEnd, number> = { landed: 0x15803d, crashed: 0xdc2626, flying: 0x0284c7, other: 0x15803d };

const SPACE_COLOR = 0x7c3aed;

type Point = { x: number; altitude: number };
type Drag =
  | { type: "pan"; clientX: number; viewX: number }
  | { type: "finish"; from: Point; x: number }
  | { type: "box"; from: Point; to: Point; keep: ReadonlySet<string> }
  | { type: "parts"; from: Point; anchor: Part; clientX: number; clientY: number; movedX: boolean; movedY: boolean };

const boxBetween = (a: Point, b: Point): Box => ({
  left: Math.min(a.x, b.x), right: Math.max(a.x, b.x), bottom: Math.min(a.altitude, b.altitude), top: Math.max(a.altitude, b.altitude),
});

/** Draws the Level with the game's own art and turns pointer and key input into edits. */
export class CreatorScene extends Phaser.Scene {
  private creator!: Creator;
  private playFrom!: (x: number) => void;
  private backdrop?: Backdrop;
  private theme?: LevelTheme;
  private finish!: Phaser.GameObjects.Container;
  private overlay!: Phaser.GameObjects.Graphics;
  private ghost?: { key: string; object: Phaser.GameObjects.Container };
  private readonly drawn = new Map<string, { part: Part; object: Phaser.GameObjects.Container }>();
  private drag?: Drag;
  private pointer?: Point;
  private spaceHeld = false;

  constructor() { super("CreatorScene"); }

  create(data: { creator: Creator; playFrom: (x: number) => void }): void {
    this.creator = data.creator;
    this.playFrom = data.playFrom;
    this.drawn.clear();
    this.drag = this.pointer = this.ghost = undefined;
    this.spaceHeld = false;
    this.cameras.main.setOrigin(0, 0);
    this.theme = undefined;
    this.finish = createFinishArt(this, GROUND_Y);
    this.overlay = this.add.graphics().setDepth(DEPTH_HUD);

    const abort = new AbortController();
    const canvas = this.game.canvas;
    const on = <K extends keyof HTMLElementEventMap>(target: HTMLElement | Window, type: K, handler: (event: HTMLElementEventMap[K]) => void): void =>
      target.addEventListener(type, handler as EventListener, { signal: abort.signal, passive: false });
    on(canvas, "pointerdown", (event) => this.pointerDown(event));
    on(canvas, "pointermove", (event) => this.pointerMove(event));
    on(canvas, "pointerup", () => this.pointerUp());
    on(canvas, "pointercancel", () => this.cancelDrag());
    on(canvas, "pointerleave", () => { this.pointer = undefined; this.draw(); });
    on(canvas, "wheel", (event) => this.wheel(event));
    on(canvas, "contextmenu", (event) => event.preventDefault());
    on(window, "keydown", (event) => this.keyDown(event));
    on(window, "keyup", (event) => { if (event.code === "Space") this.spaceHeld = false; });
    const stop = this.creator.onChange(() => this.draw());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { abort.abort(); stop(); canvas.style.cursor = ""; });
    this.draw();
  }

  /** The street point under a pointer event. */
  private pointAt(event: { clientX: number; clientY: number }): Point {
    const rect = this.game.canvas.getBoundingClientRect();
    const { x, zoom } = this.creator.view;
    return {
      x: x + (event.clientX - rect.left) / rect.width * VIEWPORT.width / zoom,
      altitude: (GROUND_Y - (event.clientY - rect.top) / rect.height * VIEWPORT.height) / zoom,
    };
  }

  private partUnder(point: Point): Part | undefined {
    return partAt(this.creator.file.parts, point.x, point.altitude, 3 / this.creator.view.zoom);
  }

  private overFinish(point: Point): boolean {
    return Math.abs(point.x - finishX(this.creator.file)) < FINISH_HALF_WIDTH && point.altitude > 0 && point.altitude < 150;
  }

  private pointerDown(event: PointerEvent): void {
    (document.activeElement as HTMLElement | null)?.blur();
    event.preventDefault();
    this.game.canvas.setPointerCapture(event.pointerId);
    const point = this.pointAt(event);
    if (event.button === 1 || (event.button === 0 && this.spaceHeld)) {
      this.drag = { type: "pan", clientX: event.clientX, viewX: this.creator.view.x };
      return;
    }
    if (event.button !== 0) return;
    const { tool } = this.creator;
    if (tool === "play") { this.playFrom(point.x); return; }
    if (tool === "jump") { this.creator.set({ arcX: Math.max(0, Math.round(point.x)) }); return; }
    if (tool === "space") { this.creator.set({ spaceX: Math.max(0, snapTo(point.x, this.creator.grid)) }); return; }
    if (tool !== "select") {
      this.creator.place(tool, point.x, point.altitude);
      return;
    }
    const part = this.partUnder(point);
    const { selection } = this.creator;
    if (part && event.shiftKey) {
      const next = new Set(selection);
      if (!next.delete(part.id)) next.add(part.id);
      this.creator.set({ selection: next });
      return;
    }
    if (part) {
      if (!this.creator.selection.has(part.id)) this.creator.set({ selection: new Set([part.id]) });
      this.drag = { type: "parts", from: point, anchor: part, clientX: event.clientX, clientY: event.clientY, movedX: false, movedY: false };
      return;
    }
    const keep: ReadonlySet<string> = event.shiftKey ? selection : new Set();
    this.drag = this.overFinish(point) ? { type: "finish", from: point, x: finishX(this.creator.file) } : { type: "box", from: point, to: point, keep };
    this.creator.set({ selection: keep });
  }

  private pointerMove(event: PointerEvent): void {
    const point = this.pointer = this.pointAt(event);
    const { drag } = this;
    const snap = this.creator.snap !== event.altKey;
    if (drag?.type === "pan") {
      const scale = VIEWPORT.width / this.game.canvas.getBoundingClientRect().width / this.creator.view.zoom;
      this.creator.setView(drag.viewX - (event.clientX - drag.clientX) * scale);
    } else if (drag?.type === "finish") {
      this.creator.dragFinish(drag.x + point.x - drag.from.x, snap);
    } else if (drag?.type === "box") {
      drag.to = point;
      const area = boxBetween(drag.from, point);
      const inside = this.creator.file.parts.filter((part) => {
        const box = partBox(part);
        return box.right > area.left && box.left < area.right && box.top > area.bottom && box.bottom < area.top;
      });
      this.creator.set({ selection: new Set([...drag.keep, ...inside.map(({ id }) => id)]) });
    } else if (drag?.type === "parts") {
      drag.movedX ||= Math.abs(event.clientX - drag.clientX) >= DRAG_THRESHOLD;
      drag.movedY ||= Math.abs(event.clientY - drag.clientY) >= DRAG_THRESHOLD;
      this.creator.dragParts(drag.anchor, drag.movedX ? point.x - drag.from.x : 0, drag.movedY ? point.altitude - drag.from.altitude : 0, snap);
    } else this.draw();
  }

  private pointerUp(): void {
    const { drag } = this;
    this.drag = undefined;
    if (drag?.type === "parts" || drag?.type === "finish") this.creator.endDrag();
    else this.draw();
  }

  private cancelDrag(): void {
    this.drag = undefined;
    this.creator.cancelDrag();
  }

  private wheel(event: WheelEvent): void {
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) this.creator.zoomAt(Math.exp(-event.deltaY * 0.01), this.pointAt(event).x);
    else this.creator.setView(this.creator.view.x + (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) / this.creator.view.zoom);
  }

  private keyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.("input, select, textarea, dialog") || document.querySelector("dialog[open]")) return;
    const { creator } = this;
    const command = event.metaKey || event.ctrlKey;
    const step = event.shiftKey ? 50 : event.altKey || !creator.snap ? 1 : 10;
    const act = (action: () => void): void => { event.preventDefault(); action(); };

    if (command && event.code === "KeyZ") return act(() => event.shiftKey ? creator.redo() : creator.undo());
    if (command && event.code === "KeyY") return act(() => creator.redo());
    if (command && event.code === "KeyS") return act(() => void creator.save());
    if (command && event.code === "KeyA") return act(() => creator.selectAll());
    if (command && event.code === "KeyC") return act(() => creator.copySelected());
    if (command && event.code === "KeyX") return act(() => creator.cutSelected());
    if (command && event.code === "KeyD") return act(() => creator.duplicateSelected());
    if (command && event.code === "KeyV") return act(() => creator.paste(this.pointer?.x ?? creator.view.x + creator.viewWidth / 2));
    if (command) return;
    switch (event.code) {
      // A focused button still gets its own Space press.
      case "Space": if (!target?.closest?.("button")) act(() => { this.spaceHeld = true; }); return;
      case "Escape": return act(() => this.drag ? this.cancelDrag() : creator.tool === "select" ? creator.set({ selection: new Set() }) : creator.set({ tool: "select" }));
      case "Delete": case "Backspace": return act(() => creator.deleteSelected());
      case "KeyP": return act(() => this.pointer ? this.playFrom(this.pointer.x) : creator.set({ tool: "play" }));
      case "KeyJ": return act(() => creator.set({ tool: "jump" }));
      case "KeyV": return act(() => creator.set({ tool: "select" }));
      case "KeyG": return act(() => creator.set({ snap: !creator.snap }));
      case "Equal": return act(() => creator.zoomAt(1.25));
      case "Minus": return act(() => creator.zoomAt(0.8));
      case "Home": return act(() => creator.setView(-Infinity));
      case "End": return act(() => creator.centerOn(finishX(creator.file)));
      case "ArrowLeft": return act(() => creator.selection.size ? creator.nudge(-step, 0) : creator.setView(creator.view.x - 200));
      case "ArrowRight": return act(() => creator.selection.size ? creator.nudge(step, 0) : creator.setView(creator.view.x + 200));
      case "ArrowUp": return act(() => creator.nudge(0, step));
      case "ArrowDown": return act(() => creator.nudge(0, -step));
    }
  }

  private draw(): void {
    const { creator } = this;
    const { x, zoom } = creator.view;
    this.cameras.main.setZoom(RENDER_SCALE * zoom).setScroll(x, GROUND_Y - GROUND_Y / zoom);
    if (this.theme !== creator.file.theme) {
      if (this.theme) this.backdrop?.destroy();
      this.theme = creator.file.theme;
      this.backdrop = new Backdrop(this, GROUND_Y, this.theme, VIEWPORT.width / MIN_ZOOM);
    }
    this.backdrop!.show(x, creator.viewWidth);
    this.syncParts();
    this.finish.setPosition(finishX(creator.file), this.finish.y);
    this.drawGhost();
    this.drawOverlay();
    const over = this.pointer && creator.tool === "select" && this.partUnder(this.pointer);
    this.game.canvas.style.cursor = this.drag?.type === "pan" ? "grabbing" : creator.tool !== "select" ? "crosshair" : over ? "move"
      : this.pointer && this.overFinish(this.pointer) ? "ew-resize" : "default";
  }

  private syncParts(): void {
    const { creator } = this;
    const seen = new Set<string>();
    for (const part of creator.file.parts) {
      seen.add(part.id);
      const current = this.drawn.get(part.id);
      // Parts are replaced when edited, so the same object means the same art.
      if (current?.part !== part) {
        current?.object.destroy();
        this.drawn.set(part.id, { part, object: this.createPart(part) });
      }
      const { object } = this.drawn.get(part.id)!;
      object.setVisible(part.x > creator.view.x - 200 && part.x < creator.view.x + creator.viewWidth + 200);
    }
    for (const [id, { object }] of this.drawn) {
      if (!seen.has(id)) { object.destroy(); this.drawn.delete(id); }
    }
  }

  private createPart(part: Part): Phaser.GameObjects.Container {
    const { hazards: [hazard], solids: [solid], coins: [coin], powers, battles } = partEvents(part);
    const object = hazard ? createHazardArt(this, GROUND_Y, hazard)
      : solid ? createSolidArt(this, GROUND_Y, solid).object
      : coin ? createCoinArt(this, GROUND_Y, coin.altitude)
      : powers?.[0] ? createPowerArt(this, GROUND_Y, powers[0]).object
      : this.createBattle(battles![0]);
    return object.setX(part.x);
  }

  private createBattle({ robberCount, difficulty }: { robberCount: number; difficulty?: string }): Phaser.GameObjects.Container {
    const line = this.add.graphics();
    line.lineStyle(2, 0x7f1d1d, 0.8);
    for (let y = -250; y < 0; y += 12) line.lineBetween(0, y, 0, y + 7);
    const label = this.add.text(0, -262, `FIGHT · ${robberCount} ${robberCount === 1 ? "ROBBER" : "ROBBERS"} · ${difficulty?.toUpperCase()}`, {
      fontFamily: "Arial, sans-serif", fontSize: "11px", fontStyle: "bold", color: "#ffffff", backgroundColor: "#7f1d1d", padding: { x: 7, y: 4 }, resolution: RENDER_SCALE,
    }).setOrigin(0.5);
    return this.add.container(0, GROUND_Y, [line, createRobberImage(this), label]).setDepth(DEPTH_TRACK + 1.2);
  }

  /** A see-through preview of the Part about to be placed. */
  private drawGhost(): void {
    const { tool, grid } = this.creator;
    if (tool === "select" || tool === "play" || tool === "jump" || tool === "space" || !this.pointer || this.drag) { this.ghost?.object.setVisible(false); return; }
    const snap = (value: number): number => grid ? Math.round(value / grid) * grid : value;
    const part = newPart(tool, "ghost", snap(this.pointer.x), Math.max(10, snap(this.pointer.altitude)));
    const key = JSON.stringify({ ...part, x: 0 });
    if (this.ghost?.key !== key) {
      this.ghost?.object.destroy();
      this.ghost = { key, object: this.createPart(part).setAlpha(0.55) };
    }
    this.ghost.object.setVisible(true).setX(part.x);
  }

  private drawOverlay(): void {
    const { creator, overlay: g } = this;
    const { x, zoom } = creator.view;
    g.clear();
    if (creator.snap) {
      // Lines every 100 px are enough to judge spacing; finer ones would hide the street.
      g.lineStyle(1 / zoom, 0xffffff, 0.16);
      for (let line = Math.ceil(x / 100) * 100; line < x + creator.viewWidth; line += 100) g.lineBetween(line, GROUND_Y + 4, line, GROUND_Y + 40);
    }
    const outline = (part: Part, color: number, width: number): void => {
      const box = partBox(part);
      const pad = 3;
      g.lineStyle(width / zoom, color, 1);
      g.strokeRect(box.left - pad, GROUND_Y - box.top - pad, box.right - box.left + 2 * pad, box.top - box.bottom + 2 * pad);
    };
    const hovered = this.pointer && !this.drag && creator.tool === "select" ? this.partUnder(this.pointer) : undefined;
    if (hovered && !creator.selection.has(hovered.id)) outline(hovered, HOVER_COLOR, 1);
    const warned = new Set(creator.warnings.flatMap(({ partIds }) => partIds));
    for (const part of creator.file.parts) if (warned.has(part.id)) outline(part, WARNING_COLOR, 1.5);
    for (const part of creator.selectedParts) outline(part, SELECTED_COLOR, 2.5);
    if (this.drag?.type === "box") {
      const { left, right, top, bottom } = boxBetween(this.drag.from, this.drag.to);
      g.fillStyle(SELECTED_COLOR, 0.12).fillRect(left, GROUND_Y - top, right - left, top - bottom);
      g.lineStyle(1 / zoom, SELECTED_COLOR, 1).strokeRect(left, GROUND_Y - top, right - left, top - bottom);
    }
    if (creator.tool === "space") {
      const line = (at: number, alpha: number): void => { g.lineStyle(3 / zoom, SPACE_COLOR, alpha).lineBetween(at, GROUND_Y - 280, at, GROUND_Y + 60); };
      if (this.pointer) line(this.pointer.x, 0.4);
      if (creator.spaceX !== null) {
        line(creator.spaceX, 1);
        g.fillStyle(SPACE_COLOR, 0.16).fillRect(creator.spaceX, GROUND_Y - 280, creator.spaceAmount, 340);
      }
    }
    if (creator.arcX !== null) this.drawArc(creator.arcX, 1);
    if (!this.pointer || this.pointer.x < 0) return;
    if (creator.tool === "jump") this.drawArc(this.pointer.x, 0.55);
    if (creator.tool === "play") {
      g.lineStyle(3 / zoom, ARC_COLORS.landed, 1).lineBetween(this.pointer.x, GROUND_Y - 130, this.pointer.x, GROUND_Y);
    }
  }

  /** The path of Supa Dude's body through a jump, and where it ends. */
  private drawArc(x: number, alpha: number): void {
    const { overlay: g, creator } = this;
    const { points, end } = jumpArc(levelFromFile(creator.file), x, creator.difficulty);
    const { playerWidth: width, playerHeight: height } = RUNNER_TUNING;
    const color = ARC_COLORS[end];
    g.fillStyle(color, 0.16 * alpha);
    // Boxes every few steps show the space the body needs, not just its path.
    for (let index = 0; index < points.length; index += 8) g.fillRect(points[index].x - width / 2, GROUND_Y - points[index].altitude - height, width, height);
    g.lineStyle(3 / creator.view.zoom, color, alpha);
    g.strokePoints(points.map((point) => ({ x: point.x, y: GROUND_Y - point.altitude - height / 2 }) as Phaser.Math.Vector2));
    for (const point of [points[0], points[points.length - 1]]) g.strokeRect(point.x - width / 2, GROUND_Y - point.altitude - height, width, height);
  }
}
