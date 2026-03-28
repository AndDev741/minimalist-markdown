import { useCallback, useEffect, useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { search } from "@codemirror/search";
import { EditorView } from "@codemirror/view";
import { Eye, Pencil } from "lucide-react";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useAutoSave } from "./useAutoSave";
import { mermaidPlugin, updateMermaidTheme } from "./MermaidWidget";
import { MarkdownPreview } from "./MarkdownPreview";

export function Editor() {
  const activeFileContent = useFileStore((s) => s.activeFileContent);
  const activeFilePath = useFileStore((s) => s.activeFilePath);
  const setContent = useFileStore((s) => s.setContent);
  const fontSize = useSettingsStore((s) => s.settings.font_size);
  const theme = useSettingsStore((s) => s.settings.theme);
  const [mode, setMode] = useState<"preview" | "edit">("preview");

  useAutoSave();

  useEffect(() => {
    updateMermaidTheme(theme === "dark");
  }, [theme]);

  // Reset to preview mode when switching files
  useEffect(() => {
    setMode("preview");
  }, [activeFilePath]);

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
              "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
            lineHeight: "1.8",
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
          // Markdown token styling
          ".tok-heading": {
            fontWeight: "700",
            color: "var(--text-primary)",
          },
          ".tok-heading.tok-heading1": {
            fontSize: "1.8em",
          },
          ".tok-heading.tok-heading2": {
            fontSize: "1.5em",
          },
          ".tok-heading.tok-heading3": {
            fontSize: "1.25em",
          },
          ".tok-strong": {
            fontWeight: "700",
          },
          ".tok-emphasis": {
            fontStyle: "italic",
          },
          ".tok-link": {
            color: "var(--accent)",
            textDecoration: "underline",
          },
          ".tok-meta": {
            color: "var(--text-muted)",
            opacity: "0.6",
          },
          ".tok-monospace": {
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            backgroundColor: "var(--code-bg)",
            borderRadius: "3px",
            padding: "1px 4px",
            fontSize: "0.9em",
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
    <div>
      {/* Mode toggle */}
      <div className="flex items-center gap-1 mb-4">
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

      {mode === "preview" ? (
        <MarkdownPreview
          content={activeFileContent}
          onEdit={() => setMode("edit")}
        />
      ) : (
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
      )}
    </div>
  );
}
