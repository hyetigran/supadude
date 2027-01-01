import type Phaser from "phaser";
import { BOSS_DIFFICULTIES, CAR_POWERS, LEVEL_THEMES, UNITS, type Part } from "../game/LevelFile";
import type { Difficulty } from "../game/Difficulty";
import { MAX_ROBBERS } from "../game/RobberBattle";
import { THEMES } from "../game/Themes";
import { VIEWPORT } from "../game/Viewport";
import { countParts, type Creator, type Tool } from "./Creator";
import { h } from "./dom";
import { partsInside, span, withFinish, withSettings } from "./edits";
import { MAX_ALTITUDE, PALETTE, PART_NAMES, finishX, hasAltitude, hasUnits, isVehicle, partBox, type PartKind } from "./parts";
import "./creator.css";

const ART = import.meta.glob<string>("../../assets/art/{objects,traffic,robber}/{bush,trashcan,hydrant,fallen-tree,pit-left-lip,tree-overhead,basketball-hoop,car-silver,van-silver,coin,trampoline,jump-orb,money-bag}.png",
  { eager: true, query: "?url", import: "default" });
const ICONS: Record<PartKind, string> = {
  bush: "objects/bush", trashCan: "objects/trashcan", fireHydrant: "objects/hydrant", fallenTree: "objects/fallen-tree", constructionPit: "objects/pit-left-lip",
  tree: "objects/tree-overhead", basketballHoop: "objects/basketball-hoop", car: "traffic/car-silver", van: "traffic/van-silver",
  coin: "objects/coin", flightPad: "objects/trampoline", jumpOrb: "objects/jump-orb", robberBattle: "robber/money-bag",
};
const MAP_COLORS: Record<PartKind, string> = {
  bush: "#4ade80", trashCan: "#4ade80", fireHydrant: "#4ade80", fallenTree: "#4ade80", constructionPit: "#4ade80",
  tree: "#a78bfa", basketballHoop: "#a78bfa", car: "#94a3b8", van: "#94a3b8", coin: "#facc15", flightPad: "#38bdf8", jumpOrb: "#fb923c", robberBattle: "#ef4444",
};

/** Toolbar, palette, settings, and overview around the street. */
export class CreatorPanel {
  private readonly abort = new AbortController();
  private readonly bar = h("header", { className: "creator-bar" });
  private readonly palette = h("nav", { className: "creator-palette", "aria-label": "Parts" });
  private readonly inspector = h("aside", { className: "creator-inspector", "aria-label": "Settings" });
  private readonly ruler = h("div", { className: "creator-ruler" });
  private readonly mapText = h("span");
  private readonly map = h("canvas", { "aria-label": "Level overview" });
  private readonly root = h("div", { className: "creator" }, this.ruler, this.palette, this.inspector, h("footer", { className: "creator-map" }, this.mapText, this.map), this.bar);
  private readonly resize: ResizeObserver;
  private readonly stop: () => void;

  constructor(private readonly game: Phaser.Game, private readonly creator: Creator, private readonly actions: { exit: () => void; showLevels: () => void; playFrom: (x: number) => void; playFull: (difficulty: Difficulty) => void; publish: () => Promise<void> }) {
    document.body.classList.add("creating");
    document.body.append(this.root);
    const host = document.getElementById("game")!;
    // The canvas shrinks to fit between the panels; Phaser only notices window resizes by itself.
    this.resize = new ResizeObserver(() => { this.fitCanvas(); this.renderView(); });
    this.resize.observe(host);

    let navigating = false;
    const navigate = (event: PointerEvent): void => {
      const rect = this.map.getBoundingClientRect();
      creator.centerOn((event.clientX - rect.left) / rect.width * this.mapLength());
    };
    const on = (type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", handler: (event: PointerEvent) => void): void =>
      this.map.addEventListener(type, handler, { signal: this.abort.signal });
    on("pointerdown", (event) => { navigating = true; this.map.setPointerCapture(event.pointerId); navigate(event); });
    on("pointermove", (event) => { if (navigating) navigate(event); });
    on("pointerup", () => { navigating = false; });
    on("pointercancel", () => { navigating = false; });

    this.stop = creator.onChange(() => this.render());
    this.render();
  }

  destroy(): void {
    this.stop();
    this.abort.abort();
    this.resize.disconnect();
    this.root.remove();
    document.body.classList.remove("creating");
    requestAnimationFrame(() => this.fitCanvas());
  }

  private fitCanvas(): void {
    this.game.scale.getParentBounds();
    this.game.scale.refresh();
  }

  private render(): void {
    // Rebuilding replaces the focused control, so its successor gets the focus back.
    const name = this.root.contains(document.activeElement) ? document.activeElement?.getAttribute("name") : null;
    this.renderBar();
    this.renderPalette();
    this.renderInspector();
    this.renderView();
    if (name) this.root.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
  }

  private button(label: string, onclick: () => void, props: Record<string, unknown> = {}, text = label): HTMLButtonElement {
    return h("button", { type: "button", onclick, name: `button-${label}`, ...props }, text);
  }

  private renderBar(): void {
    const { creator } = this;
    this.bar.replaceChildren(
      this.button("Levels", () => this.actions.showLevels()),
      h("strong", { title: creator.file.name }, creator.file.name),
      h("span", { className: "creator-gap", "aria-live": "polite", title: creator.message }, creator.message || (creator.unsaved ? "Unsaved changes, kept in this browser" : "Saved")),
      ...(creator.warnings.length > 0 ? [this.button("Warnings", () => creator.set({ selection: new Set(), tool: "select" }),
        { className: "warning", title: "Show the warnings" }, `⚠ ${creator.warnings.length}`)] : []),
      this.button("Undo", () => creator.undo(), { disabled: !creator.doc.canUndo, title: "Cmd/Ctrl+Z" }),
      this.button("Redo", () => creator.redo(), { disabled: !creator.doc.canRedo, title: "Shift+Cmd/Ctrl+Z" }),
      this.button("Snap", () => creator.set({ snap: !creator.snap }), { "aria-pressed": creator.snap, title: "Snap to a 10 px grid (G). Hold Alt while dragging to switch it for that drag." }),
      this.button("−", () => creator.zoomAt(0.8), { "aria-label": "Zoom out", title: "Zoom out (-)" }),
      h("span", {}, `${Math.round(creator.view.zoom * 100)}%`),
      this.button("+", () => creator.zoomAt(1.25), { "aria-label": "Zoom in", title: "Zoom in (=)" }),
      this.button("Save", () => void creator.save(), { className: "primary", disabled: !creator.unsaved, title: "Write the Draft file (Cmd/Ctrl+S)" }),
      this.button("Exit", () => this.actions.exit()),
    );
  }

  private renderPalette(): void {
    const { scrollTop } = this.palette;
    const tool = (value: Tool, label: string, icon?: string): HTMLButtonElement => h("button", {
      type: "button", name: `tool-${value}`, "aria-pressed": this.creator.tool === value, onclick: () => this.creator.set({ tool: value }),
    }, icon ? h("img", { src: ART[`../../assets/art/${icon}.png`], alt: "", draggable: false }) : undefined, label);
    this.palette.replaceChildren(
      tool("select", "Select and move (V)"),
      tool("space", "Add or remove space"),
      h("h3", {}, "Test"),
      tool("play", "Play From Here (P)"),
      tool("jump", "Jump arc (J)"),
      h("div", { className: "creator-toggle" }, ...(["normal", "hard"] as const).map((difficulty) => h("button", {
        type: "button", name: `difficulty-${difficulty}`, "aria-pressed": this.creator.difficulty === difficulty, onclick: () => this.creator.set({ difficulty }),
      }, difficulty === "normal" ? "Normal" : "Hard"))),
      ...PALETTE.flatMap(([title, kinds]) => [h("h3", {}, title), ...kinds.map((kind) => tool(kind, PART_NAMES[kind], ICONS[kind]))]),
    );
    this.palette.scrollTop = scrollTop;
  }

  private renderInspector(): void {
    const { selectedParts: parts, tool } = this.creator;
    this.inspector.replaceChildren(...(tool === "space" ? this.spaceSettings() : tool === "play" || tool === "jump" ? this.testSettings(tool) : parts.length > 1 ? this.groupSettings(parts) : parts.length === 1 ? this.partSettings(parts[0]) : this.levelSettings()));
  }

  private number(label: string, name: string, value: number, min: number, max: number | undefined, change: (value: number) => void): HTMLElement {
    return h("label", {}, label, h("input", { type: "number", name, value: String(value), min: String(min), max: max === undefined ? "" : String(max), step: "1",
      onchange: (event) => {
        const input = event.target as HTMLInputElement;
        // An empty or invalid entry goes back to the current value.
        if (input.value === "" || !Number.isFinite(input.valueAsNumber)) { input.value = String(value); return; }
        change(Math.min(max ?? Infinity, Math.max(min, Math.round(input.valueAsNumber))));
      } }));
  }

  private choice<T extends string | number>(label: string, name: string, value: T, options: readonly (readonly [T, string])[], change: (value: T) => void): HTMLElement {
    const select = h("select", { name, onchange: () => change(options[select.selectedIndex][0]) },
      ...options.map(([option, text]) => h("option", { value: String(option), selected: option === value }, text)));
    return h("label", {}, label, select);
  }

  private partSettings(part: Part): HTMLElement[] {
    const { creator } = this;
    const change = (fields: object): void => creator.changeSelected((current) => ({ ...current, ...fields }) as Part);
    const capital = (text: string): string => text[0].toUpperCase() + text.slice(1);
    const rows: HTMLElement[] = [
      h("h2", {}, PART_NAMES[part.kind]),
      h("p", {}, `${this.percent(part.x)}% of the Level`),
      ...creator.warnings.filter(({ partIds }) => partIds.includes(part.id)).map(({ message }) => h("p", { className: "creator-warning" }, `⚠ ${message}`)),
      this.number("Position (px)", "x", part.x, 0, undefined, (x) => change({ x })),
    ];
    if (hasUnits(part)) rows.push(this.choice("Width", "units", part.units, UNITS.map((units) => [units, `${units} ${units === 1 ? "unit" : "units"} (${units * 30} px)`]), (units) => change({ units })));
    if (isVehicle(part)) rows.push(this.choice("Car Power", "power", part.power, CAR_POWERS.map((power) => [power, capital(power)]), (power) => change({ power })));
    if (hasAltitude(part)) rows.push(this.number("Height (px)", "altitude", part.altitude, 10, MAX_ALTITUDE, (altitude) => change({ altitude })));
    if (part.kind === "robberBattle") rows.push(
      this.number("Robbers", "robberCount", part.robberCount, 1, MAX_ROBBERS, (robberCount) => change({ robberCount })),
      this.choice("Boss Difficulty", "difficulty", part.difficulty, BOSS_DIFFICULTIES.map((difficulty) => [difficulty, capital(difficulty)]), (difficulty) => change({ difficulty })),
    );
    if (isVehicle(part)) rows.push(h("p", {}, "Shown where it will be when Supa Dude reaches it."));
    const before = part.kind === "robberBattle" ? 200 : 350;
    rows.push(this.button(part.kind === "robberBattle" ? "Play this fight" : "Play from just before", () => this.actions.playFrom(part.x - before)));
    rows.push(this.button("Duplicate", () => creator.duplicateSelected(), { title: "Cmd/Ctrl+D" }));
    rows.push(this.button("Delete", () => creator.deleteSelected(), { className: "danger", title: "Delete or Backspace" }));
    return rows;
  }

  private groupSettings(parts: readonly Part[]): HTMLElement[] {
    const { creator } = this;
    const { left, right } = span(parts);
    return [
      h("h2", {}, `${parts.length} Parts selected`),
      h("p", {}, `${this.percent(left)}–${this.percent(right)}% of the Level, ${Math.round(right - left)} px long`),
      this.button("Duplicate", () => creator.duplicateSelected(), { title: "Cmd/Ctrl+D" }),
      this.button("Copy", () => creator.copySelected(), { title: "Cmd/Ctrl+C" }),
      this.button("Delete", () => creator.deleteSelected(), { className: "danger", title: "Delete or Backspace" }),
      h("p", {}, "Drag any of them to move them all. Paste with Cmd or Ctrl+V at the pointer, here or in another Level."),
    ];
  }

  private spaceSettings(): HTMLElement[] {
    const { creator } = this;
    const { file, spaceX, spaceAmount } = creator;
    const title = h("h2", {}, "Add or remove space");
    if (spaceX === null) return [title, h("p", {}, "Click the street where the space should start.")];
    const inside = partsInside(file, spaceX, spaceX + spaceAmount).length;
    const nothing = file.parts.every(({ x }) => x < spaceX) && (file.finishX ?? 0) < spaceX;
    return [
      title,
      this.number("From (px)", "space-x", spaceX, 0, undefined, (x) => creator.set({ spaceX: x })),
      this.number("Amount (px)", "space-amount", spaceAmount, 10, 10_000, (amount) => creator.set({ spaceAmount: amount })),
      this.button("Insert space", () => creator.insertSpace(), { disabled: nothing }),
      this.button("Remove space", () => creator.removeSpace(), { disabled: nothing || inside > 0 }),
      h("p", {}, nothing ? "There is nothing after this point to move."
        : inside > 0 ? `Space cannot be removed here: ${countParts(inside)} ${inside === 1 ? "is" : "are"} in the shaded stretch.`
        : "Everything after the line moves, including fights and a finish line set by hand."),
    ];
  }

  private testSettings(tool: "play" | "jump"): HTMLElement[] {
    const { creator } = this;
    const difficulty = creator.difficulty === "normal" ? "Normal" : "Hard";
    if (tool === "play") return [
      h("h2", {}, "Play From Here"),
      h("p", {}, `Click the street to start running there on ${difficulty}. Every retry starts there too, and earlier fights count as won.`),
      h("p", {}, "If something is in the way, the run starts a little earlier. Press P at any time to play from the pointer."),
    ];
    return [
      h("h2", {}, "Jump arc"),
      h("p", {}, `Shows one jump on ${difficulty} from the ground, or from the roof of a car under the pointer. Click to leave it on the street while you edit.`),
      h("p", {}, "Green lands, red crashes, and blue starts a flight."),
      this.button("Remove the arc", () => creator.set({ arcX: null }), { disabled: creator.arcX === null }),
    ];
  }

  private levelSettings(): HTMLElement[] {
    const { creator } = this;
    const { file } = creator;
    const finish = finishX(file);
    return [
      h("h2", {}, "Level settings"),
      h("label", {}, "Name", h("input", { name: "level-name", value: file.name, maxLength: 60, onchange: (event) => {
        const input = event.target as HTMLInputElement;
        const name = input.value.trim();
        if (name) creator.edit((current) => withSettings(current, { name }));
        else input.value = file.name;
      } })),
      this.choice("Theme", "theme", file.theme, LEVEL_THEMES.map((theme) => [theme, THEMES[theme].label]), (theme) => creator.edit((current) => withSettings(current, { theme }))),
      h("p", {}, `${countParts(file.parts.length)} · ${Math.round(finish / 260)} seconds on Normal`),
      ...(creator.warnings.length === 0 ? [] : [
        h("h3", {}, `Warnings (${creator.warnings.length})`),
        ...creator.warnings.map(({ message, partIds }, index) => this.button(`warning-${index}`, () => creator.reveal(partIds[0]), { className: "warning" }, `⚠ ${message}`)),
      ]),
      h("h3", {}, "Finish line"),
      h("p", {}, file.finishX === undefined ? "Automatic: 360 px after the last Part. Drag the gate to move it further out." : `Set by hand at ${finish} px.`),
      this.button("Use automatic finish", () => creator.edit((current) => withFinish(current, undefined)), { disabled: file.finishX === undefined }),
      ...this.publishSettings(),
      h("h3", {}, "Getting around"),
      h("p", {}, "Scroll to move along the street. Hold Cmd or Ctrl while scrolling to zoom. Hold Space and drag to pan. Drag over empty street or Shift-click to select several Parts. Arrow keys move them."),
    ];
  }

  private publishSettings(): HTMLElement[] {
    const { creator } = this;
    const { missing, isPublished } = creator;
    const names: Record<Difficulty, string> = { normal: "Normal", hard: "Hard" };
    return [
      h("h3", {}, "Publish"),
      h("p", {}, isPublished ? "Players have this version."
        : missing.length > 0 ? `To publish, play the whole Level from 0% and beat it on ${missing.map((difficulty) => names[difficulty]).join(" and ")}. Changing a Part or the finish means beating it again.`
        : "Ready to publish. Players get this version the next time the game is built."),
      ...(["normal", "hard"] as const).map((difficulty) => this.button(`${isPublished || !missing.includes(difficulty) ? "✓ " : ""}Play all on ${names[difficulty]}`,
        () => this.actions.playFull(difficulty), { name: `full-${difficulty}` })),
      this.button("Publish", () => void this.actions.publish(), { className: "primary", disabled: isPublished || missing.length > 0 }),
    ];
  }

  private percent(x: number): number { return Math.round(x / finishX(this.creator.file) * 1000) / 10; }
  private mapLength(): number { return finishX(this.creator.file) + 200; }

  /** The ruler and overview follow every scroll, so they update without rebuilding controls. */
  private renderView(): void {
    const canvas = this.game.canvas.getBoundingClientRect();
    Object.assign(this.ruler.style, { left: `${canvas.left}px`, top: `${canvas.top}px`, width: `${canvas.width}px` });
    const { file, view, viewWidth } = this.creator;
    const length = finishX(file);
    const step = [1, 2, 5, 10, 20, 50].find((percent) => percent / 100 * length * view.zoom / VIEWPORT.width * canvas.width >= 60) ?? 100;
    const marks: HTMLElement[] = [];
    for (let percent = Math.max(0, Math.ceil(view.x / length * 100 / step) * step); percent <= 100 && percent / 100 * length < view.x + viewWidth; percent += step) {
      marks.push(h("span", { style: `left:${(percent / 100 * length - view.x) / viewWidth * 100}%` }, `${percent}%`));
    }
    this.ruler.replaceChildren(...marks);

    this.mapText.textContent = `Overview · showing ${Math.max(0, Math.floor(this.percent(view.x)))}–${Math.min(100, Math.ceil(this.percent(view.x + viewWidth)))}%`;
    const { clientWidth: width, clientHeight: height } = this.map;
    const ratio = window.devicePixelRatio || 1;
    this.map.width = width * ratio;
    this.map.height = height * ratio;
    const ctx = this.map.getContext("2d")!;
    ctx.scale(ratio, ratio);
    const scale = width / this.mapLength();
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, width, height);
    for (const part of file.parts) {
      const box = partBox(part);
      const color = isVehicle(part) && part.power !== "none" ? { fire: "#f87171", water: "#60a5fa", electricity: "#fde047" }[part.power] : MAP_COLORS[part.kind];
      ctx.fillStyle = this.creator.selection.has(part.id) ? "#ffffff" : color;
      const tall = part.kind === "robberBattle";
      const top = tall ? 0 : height - 8 - box.top / 150 * (height - 12);
      ctx.fillRect(box.left * scale, top, Math.max(2, (box.right - box.left) * scale), tall ? height : Math.max(4, (box.top - Math.max(0, box.bottom)) / 150 * (height - 12)));
    }
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(length * scale, 0, 2, height);
    ctx.strokeStyle = "#a5e3ee";
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.max(1, view.x * scale), 1, Math.max(6, viewWidth * scale), height - 2);
  }
}
