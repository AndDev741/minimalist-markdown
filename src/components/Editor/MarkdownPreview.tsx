import { useMemo, useEffect, useRef } from "react";
import MarkdownIt from "markdown-it";
import mermaid from "mermaid";
import { useSettingsStore } from "../../stores/settingsStore";

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: false,
});

interface Props {
  content: string;
  onEdit: () => void;
}

export function MarkdownPreview({ content, onEdit }: Props) {
  const fontSize = useSettingsStore((s) => s.settings.font_size);
  const containerRef = useRef<HTMLDivElement>(null);

  const html = useMemo(() => md.render(content), [content]);

  // Render mermaid blocks after HTML is set
  useEffect(() => {
    if (!containerRef.current) return;

    const codeBlocks = containerRef.current.querySelectorAll(
      "pre code.language-mermaid"
    );

    codeBlocks.forEach(async (block, i) => {
      const source = block.textContent || "";
      const pre = block.parentElement;
      if (!pre || !source.trim()) return;

      try {
        const id = `preview-mermaid-${Date.now()}-${i}`;
        const { svg } = await mermaid.render(id, source);
        const wrapper = document.createElement("div");
        wrapper.className = "mermaid-diagram";
        wrapper.innerHTML = svg;
        pre.replaceWith(wrapper);
      } catch {
        // Leave as code block on error
      }
    });
  }, [html]);

  return (
    <div
      ref={containerRef}
      className="markdown-preview"
      style={{ fontSize: `${fontSize}px` }}
      onDoubleClick={onEdit}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
