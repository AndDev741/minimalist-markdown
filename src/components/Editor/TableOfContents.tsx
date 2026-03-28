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

  const headings = useMemo(() => {
    const result: Heading[] = [];
    const lines = content.split("\n");
    const counts = new Map<string, number>();

    for (const line of lines) {
      const match = line.match(/^(#{1,6})\s+(.+)$/);
      if (match) {
        const level = match[1].length;
        const text = match[2].replace(/[*_`~\[\]]/g, "").trim();
        // Create a slug from the text
        let slug = text
          .toLowerCase()
          .replace(/[^\w\s-]/g, "")
          .replace(/\s+/g, "-")
          .replace(/-+/g, "-")
          .trim();

        // Handle duplicate slugs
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
        // Heading is at or above the top quarter of the container
        if (rect.top <= containerRect.top + containerRect.height * 0.25) {
          currentId = el.id;
        } else {
          break;
        }
      }

      if (currentId) setActiveId(currentId);
    }

    scrollContainer.addEventListener("scroll", onScroll, { passive: true });
    // Initial check
    onScroll();

    return () => scrollContainer.removeEventListener("scroll", onScroll);
  }, [scrollContainer, headings]);

  if (headings.length === 0) return null;

  const minLevel = Math.min(...headings.map((h) => h.level));

  function handleClick(id: string) {
    if (!scrollContainer) return;
    const el = scrollContainer.querySelector(`#${CSS.escape(id)}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <nav className="toc-nav">
      <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] mb-2 px-2 font-semibold">
        On this page
      </div>
      <div className="space-y-0.5">
        {headings.map((heading, i) => {
          const indent = (heading.level - minLevel) * 12;
          const isActive = activeId === heading.id;

          return (
            <button
              key={`${heading.id}-${i}`}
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
    </nav>
  );
}
