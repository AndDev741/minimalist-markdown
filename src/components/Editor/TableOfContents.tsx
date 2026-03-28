import { useEffect, useMemo, useState } from "react";

interface Heading {
  level: number;
  text: string;
  id: string;
}

interface Props {
  content: string;
  scrollContainer: HTMLElement | null;
}

export function TableOfContents({ content, scrollContainer }: Props) {
  const [activeId, setActiveId] = useState<string>("");
  const [hovered, setHovered] = useState(false);

  const headings = useMemo(() => {
    const result: Heading[] = [];
    const lines = content.split("\n");
    const counts = new Map<string, number>();
    let inCodeBlock = false;

    for (const line of lines) {
      if (line.trimStart().startsWith("```")) {
        inCodeBlock = !inCodeBlock;
        continue;
      }
      if (inCodeBlock) continue;

      const match = line.match(/^(#{1,6})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        const text = match[2].replace(/[*_`~\[\]]/g, "").trim();
        let slug = text
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .trim();

        const count = counts.get(slug) || 0;
        counts.set(slug, count + 1);
        if (count > 0) slug = `${slug}-${count}`;

        result.push({ level, text, id: slug });
      }
    }
    return result;
  }, [content]);

  // Track which heading is currently visible
  useEffect(() => {
    if (!scrollContainer || headings.length === 0) return;

    function onScroll() {
      const headingEls = scrollContainer!.querySelectorAll(
        "h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]"
      );

      let currentId = "";
      for (const el of headingEls) {
        const rect = el.getBoundingClientRect();
        const containerRect = scrollContainer!.getBoundingClientRect();
        if (rect.top <= containerRect.top + containerRect.height * 0.25) {
          currentId = el.id;
        } else {
          break;
        }
      }

      if (currentId) setActiveId(currentId);
    }

    scrollContainer.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => scrollContainer.removeEventListener("scroll", onScroll);
  }, [scrollContainer, headings]);

  // Reset active heading on content change
  useEffect(() => {
    setActiveId("");
  }, [content]);

  if (headings.length === 0) return null;

  const minLevel = Math.min(...headings.map((h) => h.level));
  const lineWidths = [28, 22, 18, 14, 10, 8];

  function handleClick(id: string) {
    if (!scrollContainer) return;
    const el = scrollContainer.querySelector(`#${CSS.escape(id)}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div
      className="h-full relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Collapsed: lines — own scroll, no scrollbar visible */}
      <div
        className="absolute inset-0 overflow-hidden transition-opacity duration-200"
        style={{ opacity: hovered ? 0 : 1, pointerEvents: hovered ? "none" : "auto" }}
      >
        <div className="flex flex-col items-end gap-[5px] pr-1 pt-2">
          {headings.map((heading, i) => (
            <button
              key={`line-${heading.id}-${i}`}
              onClick={() => handleClick(heading.id)}
              className="block rounded-full transition-colors shrink-0"
              style={{
                width: `${lineWidths[heading.level - 1] || 8}px`,
                height: "2px",
                backgroundColor:
                  activeId === heading.id ? "var(--accent)" : "var(--text-muted)",
                opacity: activeId === heading.id ? 1 : 0.3,
              }}
            />
          ))}
        </div>
      </div>

      {/* Expanded: full headings — own independent scroll */}
      <div
        className="absolute inset-0 overflow-y-auto transition-opacity duration-200"
        style={{ opacity: hovered ? 1 : 0, pointerEvents: hovered ? "auto" : "none" }}
      >
        <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-2 px-2 font-semibold">
          On this page
        </div>
        <div className="space-y-0.5">
          {headings.map((heading, i) => {
            const indent = (heading.level - minLevel) * 12;
            const isActive = activeId === heading.id;

            return (
              <button
                key={`text-${heading.id}-${i}`}
                onClick={() => handleClick(heading.id)}
                className={`block w-full text-left text-xs py-1 px-2 rounded transition-colors truncate ${
                  isActive
                    ? "text-[var(--accent)] bg-[var(--bg-active)] font-medium"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                }`}
                style={{ paddingLeft: `${indent + 8}px` }}
                title={heading.text}
              >
                {heading.text}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
