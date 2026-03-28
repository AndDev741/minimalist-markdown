import {
  EditorView,
  Decoration,
  ViewPlugin,
  ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import type { DecorationSet } from "@codemirror/view";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  securityLevel: "loose",
});

let mermaidIdCounter = 0;

class MermaidWidget extends WidgetType {
  private source: string;

  constructor(source: string) {
    super();
    this.source = source;
  }

  eq(other: MermaidWidget) {
    return this.source === other.source;
  }

  toDOM() {
    const container = document.createElement("div");
    container.className = "cm-mermaid-widget";
    container.style.cssText =
      "padding: 16px; margin: 8px 0; border-radius: 8px; background: var(--code-bg); border: 1px solid var(--border-color); cursor: pointer;";
    container.title = "Click to edit source";

    const id = `mermaid-${mermaidIdCounter++}`;

    mermaid
      .render(id, this.source)
      .then(({ svg }) => {
        container.innerHTML = svg;
        const svgEl = container.querySelector("svg");
        if (svgEl) {
          svgEl.style.maxWidth = "100%";
          svgEl.style.height = "auto";
        }
      })
      .catch(() => {
        container.textContent = "Invalid mermaid diagram";
        container.style.color = "var(--text-muted)";
        container.style.fontStyle = "italic";
      });

    return container;
  }
}

function findMermaidBlocks(view: EditorView): DecorationSet {
  const doc = view.state.doc;
  const text = doc.toString();
  const regex = /^```mermaid\s*\n([\s\S]*?)^```\s*$/gm;
  let match;
  const ranges: {from: number; to: number; widget: MermaidWidget}[] = [];

  while ((match = regex.exec(text)) !== null) {
    const from = match.index;
    const to = from + match[0].length;
    const source = match[1].trim();

    if (source) {
      const sel = view.state.selection.main;
      const cursorInside = sel.from >= from && sel.to <= to;

      if (!cursorInside) {
        ranges.push({ from, to, widget: new MermaidWidget(source) });
      }
    }
  }

  return Decoration.set(
    ranges.map((r) => Decoration.replace({ widget: r.widget, block: true }).range(r.from, r.to)),
    true
  );
}

export const mermaidPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = findMermaidBlocks(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.selectionSet) {
        this.decorations = findMermaidBlocks(update.view);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  }
);

export function updateMermaidTheme(isDark: boolean) {
  mermaid.initialize({
    startOnLoad: false,
    theme: isDark ? "dark" : "default",
    securityLevel: "loose",
  });
}
