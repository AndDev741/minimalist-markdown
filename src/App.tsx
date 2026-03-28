import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { useSettingsStore } from "./stores/settingsStore";
import { useFileStore } from "./stores/fileStore";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useFileWatcher } from "./hooks/useFileWatcher";
import { createDirectory } from "./lib/tauri";
import { EDITOR_WIDTHS } from "./types";
import { Sidebar } from "./components/Sidebar";
import { Editor } from "./components/Editor";
import { SearchPanel } from "./components/Search";

function App() {
  const { settings, loaded, load: loadSettings } = useSettingsStore();
  const updateSettings = useSettingsStore((s) => s.update);
  const { sidebarVisible, activeFilePath, isDirty, loadLibrary } = useFileStore();
  const [showFirstLaunch, setShowFirstLaunch] = useState(false);

  useKeyboardShortcuts();
  useFileWatcher();

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (loaded && settings.library_path) {
      loadLibrary(settings.library_path);
    }
  }, [loaded, settings.library_path, loadLibrary]);

  useEffect(() => {
    if (loaded && !settings.library_path) {
      setShowFirstLaunch(true);
    }
  }, [loaded, settings.library_path]);

  if (!loaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg-primary)] text-[var(--text-muted)]">
        Loading...
      </div>
    );
  }

  if (showFirstLaunch) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <div className="text-center max-w-md">
          <h1 className="text-2xl font-semibold mb-2">Welcome to minimalist-markdown</h1>
          <p className="text-sm text-[var(--text-secondary)] mb-6">
            Choose a folder to use as your library. This is where your markdown files will live.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={async () => {
                const defaultPath = `${await import("@tauri-apps/api/path").then((m) => m.documentDir())}/minimalist-markdown`;
                try { await createDirectory(defaultPath); } catch {}
                await updateSettings({ library_path: defaultPath });
                await loadLibrary(defaultPath);
                setShowFirstLaunch(false);
              }}
              className="px-4 py-2 rounded bg-[var(--accent)] text-white text-sm hover:bg-[var(--accent-hover)] transition-colors"
            >
              Use Default
            </button>
            <button
              onClick={async () => {
                const selected = await open({ directory: true, multiple: false });
                if (selected && typeof selected === "string") {
                  await updateSettings({ library_path: selected });
                  await loadLibrary(selected);
                  setShowFirstLaunch(false);
                }
              }}
              className="px-4 py-2 rounded border border-[var(--border-color)] text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition-colors"
            >
              Choose Folder
            </button>
          </div>
        </div>
      </div>
    );
  }

  const editorMaxWidth = EDITOR_WIDTHS[settings.editor_width] || EDITOR_WIDTHS.medium;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {sidebarVisible && (
        <aside
          className="flex flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] no-select shrink-0"
          style={{ width: settings.sidebar_width }}
        >
          <Sidebar />
        </aside>
      )}

      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto">
          {activeFilePath ? (
            <div className="mx-auto py-8 px-12" style={{ maxWidth: editorMaxWidth }}>
              <div className="text-xs text-[var(--text-muted)] mb-4 flex items-center gap-2">
                <span>{activeFilePath.split("/").pop()}</span>
                {isDirty && <span className="w-2 h-2 rounded-full bg-[var(--accent)]" title="Unsaved changes" />}
              </div>
              <Editor />
            </div>
          ) : (
            <div className="flex h-full items-center justify-center text-[var(--text-muted)]">
              <div className="text-center">
                <p className="text-lg mb-2">No file open</p>
                <p className="text-sm">Select a file from the sidebar or create a new one</p>
              </div>
            </div>
          )}
        </div>
        <SearchPanel />
      </main>
    </div>
  );
}

export default App;
