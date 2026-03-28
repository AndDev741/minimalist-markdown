import { useCallback, useEffect, useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { search } from "@codemirror/search";
import { EditorView } from "@codemirror/view";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useAutoSave } from "./useAutoSave";
import { mermaidPlugin, updateMermaidTheme } from "./MermaidWidget";

export function Editor() {
  const activeFileContent = useFileStore((s) => s.activeFileContent);
  const setContent = useFileStore((s) => s.setContent);
  const fontSize = useSettingsStore((s) => s.settings.font_size);
  const theme = useSettingsStore((s) => s.settings.theme);

  useAutoSave();

  useEffect(() => {
    updateMermaidTheme(theme === "dark");
  }, [theme]);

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
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
            lineHeight: "1.7",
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
            padding: "0",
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
    <CodeMirror
      value={activeFileContent}
      onChange={onChange}
      extensions={extensions}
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
    />
  );
}
