import type { PublishedLevel } from "../game/PublishedLevels";

const STYLE = {
  root: "position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:5",
  panel: "box-sizing:border-box;width:min(420px,64vw);max-height:78vh;overflow:auto;pointer-events:auto;background:#172033f5;color:#f8fafc;border:2px solid #f8fafc3d;border-radius:10px;padding:20px 24px;font:16px Arial,sans-serif;text-align:center",
  button: "display:block;width:100%;margin-top:10px;padding:13px 16px;border:2px solid #f8fafcb3;border-radius:6px;background:#256b78;color:#fff;font:bold 16px Arial,sans-serif;cursor:pointer",
};

/** Lists every Published Level. Native buttons keep it usable by mouse, touch, and keyboard, and scroll when there are many. */
export class LevelSelect {
  private root?: HTMLElement;
  private abort?: AbortController;

  show(levels: readonly PublishedLevel[], selectedId: string, choose: (level: PublishedLevel) => void): void {
    this.destroy();
    this.abort = new AbortController();
    const root = this.root = document.createElement("div");
    root.style.cssText = STYLE.root;
    const panel = document.createElement("section");
    panel.style.cssText = STYLE.panel;
    panel.setAttribute("aria-label", "Level Select");
    const title = document.createElement("h1");
    title.style.cssText = "margin:0;font-size:30px";
    title.textContent = "SUPA DUDE";
    const hint = document.createElement("p");
    hint.style.cssText = "margin:8px 0 6px;color:#dbeafe";
    hint.textContent = "Choose a level";
    panel.append(title, hint);

    const buttons = levels.map((level) => {
      const button = document.createElement("button");
      button.type = "button";
      button.style.cssText = STYLE.button;
      button.textContent = level.name;
      button.addEventListener("click", () => { this.destroy(); choose(level); });
      panel.append(button);
      return button;
    });
    root.append(panel);
    document.body.append(root);

    let current = Math.max(0, levels.findIndex(({ id }) => id === selectedId));
    buttons[current].focus();
    window.addEventListener("keydown", (event) => {
      // The QA dialog handles its own keys while it is open.
      if (document.querySelector("dialog[open]")) return;
      const step = ["ArrowDown", "ArrowRight"].includes(event.code) ? 1 : ["ArrowUp", "ArrowLeft"].includes(event.code) ? -1 : 0;
      const focused = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (focused >= 0) current = focused;
      if (step !== 0) current = (current + step + buttons.length) % buttons.length;
      else if (focused >= 0 || !["Enter", "Space"].includes(event.code)) return;
      event.preventDefault();
      buttons[current].focus();
    }, { signal: this.abort.signal });
  }

  destroy(): void {
    this.abort?.abort();
    this.root?.remove();
    this.root = this.abort = undefined;
  }
}
