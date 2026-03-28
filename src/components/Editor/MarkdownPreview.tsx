import { useMemo, useEffect, useRef, useCallback } from "react";
import MarkdownIt from "markdown-it";
import hljs from "highlight.js";
import mermaid from "mermaid";
import { useSettingsStore } from "../../stores/settingsStore";

function createMarkdownRenderer(): MarkdownIt {
  const renderer = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: true,
    highlight(str: string, lang: string): string {
      // Skip mermaid — handled separately
      if (lang === "mermaid") return "";

      const escapedCode = (code: string) => renderer.utils.escapeHtml(code);
      const encodedStr = encodeURIComponent(str);

      if (lang && hljs.getLanguage(lang)) {
        try {
          const highlighted = hljs.highlight(str, { language: lang, ignoreIllegals: true }).value;
          return `<div class="code-block-wrapper"><div class="code-block-header"><span class="code-lang">${escapedCode(lang)}</span><button class="code-copy-btn" data-code="${encodedStr}">Copy</button></div><pre class="code-block-pre"><code class="hljs">${highlighted}</code></pre></div>`;
        } catch {
          // fallback below
        }
      }

      // No language or unrecognized
      const escaped = escapedCode(str);
      const langLabel = lang
        ? `<span class="code-lang">${escapedCode(lang)}</span>`
        : "";
      return `<div class="code-block-wrapper"><div class="code-block-header">${langLabel}<button class="code-copy-btn" data-code="${encodedStr}">Copy</button></div><pre class="code-block-pre"><code>${escaped}</code></pre></div>`;
    },
  });

  // Override fence to use our custom wrapper directly
  const originalFence = renderer.renderer.rules.fence;
  renderer.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const info = token.info ? token.info.trim() : "";
    const lang = info.split(/\s+/)[0];

    if (renderer.options.highlight) {
      const highlighted = renderer.options.highlight(token.content, lang, "");
      if (highlighted && highlighted.startsWith('<div class="code-block-wrapper">')) {
        return highlighted;
      }
    }

    if (originalFence) {
      return originalFence(tokens, idx, options, env, self);
    }
    return self.renderToken(tokens, idx, options);
  };

  // Add IDs to headings for TOC linking
  const slugCounts = new Map<string, number>();
  renderer.renderer.rules.heading_open = (tokens, idx, options, _env, self) => {
    const content = tokens[idx + 1]?.children
      ?.map((t) => t.content)
      .join("") || "";
    let slug = content
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();

    const count = slugCounts.get(slug) || 0;
    slugCounts.set(slug, count + 1);
    if (count > 0) slug = `${slug}-${count}`;

    tokens[idx].attrSet("id", slug);
    return self.renderToken(tokens, idx, options);
  };

  // Reset slug counts on each render (via a wrapper)
  const originalRender = renderer.render.bind(renderer);
  renderer.render = (src: string, env?: unknown) => {
    slugCounts.clear();
    return originalRender(src, env);
  };

  return renderer;
}

const md = createMarkdownRenderer();

interface Props {
  content: string;
  onEdit?: () => void;
  className?: string;
}

export function MarkdownPreview({ content, onEdit, className = "" }: Props) {
  const fontSize = useSettingsStore((s) => s.settings.font_size);
  const containerRef = useRef<HTMLDivElement>(null);

  const html = useMemo(() => md.render(content), [content]);

  // Handle copy button clicks
  const handleClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.classList.contains("code-copy-btn")) {
      e.stopPropagation();
      const code = decodeURIComponent(target.dataset.code || "");
      navigator.clipboard.writeText(code).then(() => {
        target.textContent = "Copied!";
        setTimeout(() => {
          target.textContent = "Copy";
        }, 1500);
      });
    }
  }, []);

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
      className={`markdown-preview ${className}`}
      style={{ fontSize: `${fontSize}px` }}
      onDoubleClick={onEdit}
      onClick={handleClick}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
