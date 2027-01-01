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
