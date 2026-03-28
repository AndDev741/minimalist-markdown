import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { search } from "@codemirror/search";
import { EditorView } from "@codemirror/view";
import { Eye, Pencil } from "lucide-react";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { EDITOR_WIDTHS } from "../../types";
import { useAutoSave } from "./useAutoSave";
import { mermaidPlugin, updateMermaidTheme } from "./MermaidWidget";
import { MarkdownPreview } from "./MarkdownPreview";
import { TableOfContents } from "./TableOfContents";

export function Editor() {
  const activeFileContent = useFileStore((s) => s.activeFileContent);
  const activeFilePath = useFileStore((s) => s.activeFilePath);
  const setContent = useFileStore((s) => s.setContent);
  const fontSize = useSettingsStore((s) => s.settings.font_size);
  const theme = useSettingsStore((s) => s.settings.theme);
  const editorWidth = useSettingsStore((s) => s.settings.editor_width);
  const [mode, setMode] = useState<"preview" | "edit">("preview");
  const editorPaneRef = useRef<HTMLDivElement>(null);
  const previewPaneRef = useRef<HTMLDivElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const hoveredPaneRef = useRef<"editor" | "preview" | null>(null);
  const [previewScrollEl, setPreviewScrollEl] = useState<HTMLElement | null>(null);

  useAutoSave();

  useEffect(() => {
    updateMermaidTheme(theme === "dark");
  }, [theme]);

  // Reset to preview mode when switching files
  useEffect(() => {
    setMode("preview");
  }, [activeFilePath]);

  const handleScroll = useCallback((source: "editor" | "preview") => {
    // Only sync from the pane the user is actually hovering over
    if (hoveredPaneRef.current !== source) return;

    const sourceEl = source === "editor" ? editorPaneRef.current : previewPaneRef.current;
    const targetEl = source === "editor" ? previewPaneRef.current : editorPaneRef.current;
    if (!sourceEl || !targetEl) return;

    const maxScroll = sourceEl.scrollHeight - sourceEl.clientHeight;
    if (maxScroll <= 0) return;

    const scrollPercent = sourceEl.scrollTop / maxScroll;
    targetEl.scrollTop = scrollPercent * (targetEl.scrollHeight - targetEl.clientHeight);
  }, []);

  const onChange = useCallback(
    (value: string) => {
      setContent(value);
    },
    [setContent]
  );

  const editorTheme = useMemo(
    () =>
      EditorView.theme(
        {
          "&": {
            fontSize: `${fontSize}px`,
            backgroundColor: "var(--editor-bg)",
            color: "var(--text-primary)",
          },
          ".cm-content": {
            fontFamily:
              "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
            lineHeight: "1.6",
            padding: "8px 0",
            caretColor: "var(--accent)",
          },
          ".cm-cursor": {
            borderLeftColor: "var(--accent)",
          },
          ".cm-gutters": {
            display: "none",
          },
          ".cm-activeLine": {
            backgroundColor: "var(--bg-hover)",
          },
          ".cm-selectionBackground": {
            backgroundColor: "rgba(59, 130, 246, 0.2) !important",
          },
          ".cm-line": {
            padding: "2px 0",
          },
          "&.cm-focused .cm-selectionBackground": {
            backgroundColor: "rgba(59, 130, 246, 0.3) !important",
          },
          ".cm-search.cm-panel": {
            backgroundColor: "var(--bg-secondary)",
            border: "1px solid var(--border-color)",
            borderRadius: "6px",
            padding: "8px",
          },
          ".cm-search.cm-panel input": {
            backgroundColor: "var(--bg-primary)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-color)",
            borderRadius: "4px",
          },
          ".cm-search.cm-panel button": {
            backgroundColor: "var(--bg-hover)",
            color: "var(--text-secondary)",
            borderRadius: "4px",
          },
          ".tok-heading": {
            fontWeight: "700",
            color: "var(--text-primary)",
          },
          ".tok-strong": {
            fontWeight: "700",
          },
          ".tok-emphasis": {
            fontStyle: "italic",
          },
          ".tok-link": {
            color: "var(--accent)",
          },
          ".tok-meta": {
            color: "var(--text-muted)",
            opacity: "0.5",
          },
        },
        { dark: theme === "dark" }
      ),
    [fontSize, theme]
  );

  const extensions = useMemo(
    () => [
      markdown({
        base: markdownLanguage,
        codeLanguages: languages,
      }),
      search({ top: true }),
      editorTheme,
      EditorView.lineWrapping,
      mermaidPlugin,
    ],
    [editorTheme]
  );

  return (
    <div className="h-full flex flex-col">
      {/* Mode toggle */}
      <div className="flex items-center gap-1 mb-3 shrink-0">
        <button
          onClick={() => setMode("preview")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors ${
            mode === "preview"
              ? "bg-[var(--bg-active)] text-[var(--accent)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          }`}
        >
          <Eye size={13} />
          Preview
        </button>
        <button
          onClick={() => setMode("edit")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-colors ${
            mode === "edit"
              ? "bg-[var(--bg-active)] text-[var(--accent)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          }`}
        >
          <Pencil size={13} />
          Edit
        </button>
      </div>

      {/* Content area */}
      {mode === "preview" ? (
        <div className="flex flex-1 min-h-0">
          {/* Preview content */}
          <div
            ref={(el) => { previewScrollRef.current = el; setPreviewScrollEl(el); }}
            className="flex-1 overflow-auto"
          >
            <div className="mx-auto px-4" style={{ maxWidth: EDITOR_WIDTHS[editorWidth] || EDITOR_WIDTHS.medium }}>
              <MarkdownPreview
                content={activeFileContent}
                onEdit={() => setMode("edit")}
              />
            </div>
          </div>
          {/* Table of Contents */}
          <div className="shrink-0 overflow-hidden hover:overflow-y-auto py-4 px-1 hidden lg:block hover:w-56 w-12 transition-all duration-200 group">
            <TableOfContents
              content={activeFileContent}
              scrollContainer={previewScrollEl}
            />
          </div>
        </div>
      ) : (
        <div className="flex gap-0 flex-1 min-h-0">
          {/* Editor pane */}
          <div
            ref={editorPaneRef}
            className="flex-1 overflow-auto border-r border-[var(--border-color)]"
            onScroll={() => handleScroll("editor")}
            onMouseEnter={() => { hoveredPaneRef.current = "editor"; }}
          >
            <div className="p-4">
              <CodeMirror
                value={activeFileContent}
                onChange={onChange}
                extensions={extensions}
                theme={theme === "dark" ? "dark" : "light"}
                basicSetup={{
                  lineNumbers: false,
                  foldGutter: false,
                  highlightActiveLineGutter: false,
                  highlightActiveLine: true,
                  bracketMatching: true,
                  closeBrackets: true,
                  autocompletion: false,
                  indentOnInput: true,
                  tabSize: 2,
                  searchKeymap: true,
                }}
                className="min-h-[80vh]"
                autoFocus
              />
            </div>
          </div>

          {/* Live preview pane */}
          <div
            ref={previewPaneRef}
            className="flex-1 overflow-auto"
            onScroll={() => handleScroll("preview")}
            onMouseEnter={() => { hoveredPaneRef.current = "preview"; }}
          >
            <div className="p-6">
              <MarkdownPreview
                content={activeFileContent}
                className="text-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
