import { useEffect } from "react";
import { useSettingsStore } from "./stores/settingsStore";
import { useFileStore } from "./stores/fileStore";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { EDITOR_WIDTHS } from "./types";

function App() {
  const { settings, loaded, load: loadSettings } = useSettingsStore();
  const { sidebarVisible, activeFilePath, isDirty, loadLibrary } = useFileStore();

  useKeyboardShortcuts();

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (loaded && settings.library_path) {
      loadLibrary(settings.library_path);
    }
  }, [loaded, settings.library_path, loadLibrary]);

  if (!loaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--bg-primary)] text-[var(--text-muted)]">
        Loading...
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
          <div className="p-3 text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Explorer
          </div>
          <div className="flex-1 overflow-y-auto text-sm text-[var(--text-secondary)] p-2">
            <p className="px-2 text-[var(--text-muted)]">Sidebar tree placeholder</p>
          </div>
          <div className="border-t border-[var(--border-color)] p-2">
          </div>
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
              <p className="text-[var(--text-secondary)]">Editor placeholder</p>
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
      </main>
    </div>
  );
}

export default App;
