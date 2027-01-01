type Child = Node | string | false | undefined;
type Props = { [key: string]: unknown; onclick?: (event: MouseEvent) => void; onchange?: (event: Event) => void };

/** Creates an element; `data-*` and `aria-*` keys become attributes and the rest are properties. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (key.includes("-")) element.setAttribute(key, String(value));
    else Object.assign(element, { [key]: value });
  }
  element.append(...children.filter((child): child is Node | string => child !== false && child !== undefined));
  return element;
}

interface AskOptions {
  title: string;
  message?: string;
  /** Adds a text field with this starting value. */
  text?: string;
  choices: readonly { id: string; label: string; className?: string }[];
}

/** A small question dialog. Resolves with the chosen id, or null when dismissed. */
export function ask({ title, message, text, choices }: AskOptions): Promise<{ choice: string; text: string } | null> {
  return new Promise((done) => {
    const input = text === undefined ? undefined : h("input", { value: text, maxLength: 60, required: true, "aria-label": title });
    const dialog = h("dialog", { className: "creator-dialog", "aria-label": title }, h("form", { method: "dialog" },
      h("h2", {}, title), message ? h("p", {}, message) : undefined, input,
      h("div", { className: "creator-actions" },
        ...choices.map(({ id, label, className = "" }) => h("button", { value: id, className }, label)),
        h("button", { type: "button", onclick: () => dialog.close() }, "Cancel"))));
    dialog.addEventListener("close", () => {
      dialog.remove();
      const value = input?.value.trim() ?? "";
      done(dialog.returnValue && (input === undefined || value) ? { choice: dialog.returnValue, text: value } : null);
    });
    document.body.append(dialog);
    dialog.showModal();
    input?.select();
  });
}
