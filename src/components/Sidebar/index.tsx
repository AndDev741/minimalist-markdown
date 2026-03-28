import { useState, useCallback } from "react";
import { FolderOpen, FilePlus, FolderPlus, Settings } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { createFile, createDirectory, deleteFile, renameEntry } from "../../lib/tauri";
import { FileTree } from "./FileTree";
import { ContextMenu } from "./ContextMenu";
import { ThemeToggle } from "../ThemeToggle";
import { SettingsDialog } from "../Settings";
import type { FileEntry } from "../../types";

export function Sidebar() {
  const libraryTree = useFileStore((s) => s.libraryTree);
  const openedFolderTrees = useFileStore((s) => s.openedFolderTrees);
  const loadFolder = useFileStore((s) => s.loadFolder);
  const removeFolder = useFileStore((s) => s.removeFolder);
  const loadLibrary = useFileStore((s) => s.loadLibrary);
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.update);

  const [showSettings, setShowSettings] = useState(false);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    entry: FileEntry;
  } | null>(null);

  const handleContextMenu = useCallback((e: React.MouseEvent, entry: FileEntry) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, entry });
  }, []);

  async function handleOpenFolder() {
    const selected = await open({ directory: true, multiple: false });
    if (selected && typeof selected === "string") {
      await loadFolder(selected);
      await updateSettings({
        opened_folders: [...settings.opened_folders, selected],
      });
    }
  }

  async function handleNewFile(parentPath: string) {
    const name = prompt("File name:", "untitled.md");
    if (!name) return;
    const path = `${parentPath}/${name.endsWith(".md") ? name : name + ".md"}`;
    try {
      await createFile(path);
      await refreshAll();
    } catch (err) {
      console.error("Failed to create file:", err);
    }
  }

  async function handleNewFolder(parentPath: string) {
    const name = prompt("Folder name:");
    if (!name) return;
    try {
      await createDirectory(`${parentPath}/${name}`);
      await refreshAll();
    } catch (err) {
      console.error("Failed to create folder:", err);
    }
  }

  async function handleRename(entry: FileEntry) {
    const newName = prompt("New name:", entry.name);
    if (!newName || newName === entry.name) return;
    const parentPath = entry.path.substring(0, entry.path.lastIndexOf("/"));
    try {
      await renameEntry(entry.path, `${parentPath}/${newName}`);
      await refreshAll();
    } catch (err) {
      console.error("Failed to rename:", err);
    }
  }

  async function handleDelete(entry: FileEntry) {
    const confirmed = confirm(`Move "${entry.name}" to trash?`);
    if (!confirmed) return;
    try {
      await deleteFile(entry.path);
      await refreshAll();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  }

  async function refreshAll() {
    if (settings.library_path) {
      await loadLibrary(settings.library_path);
    }
    for (const path of settings.opened_folders) {
      await loadFolder(path);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between p-3">
        <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
          Explorer
        </span>
        <div className="flex gap-1">
          <button
            onClick={() => settings.library_path && handleNewFile(settings.library_path)}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            title="New file"
          >
            <FilePlus size={14} />
          </button>
          <button
            onClick={() => settings.library_path && handleNewFolder(settings.library_path)}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors"
            title="New folder"
          >
            <FolderPlus size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-1">
        {settings.library_path && (
          <div className="mb-3">
            <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Library
            </div>
            <FileTree entries={libraryTree} label="Library" onContextMenu={handleContextMenu} />
          </div>
        )}

        {Array.from(openedFolderTrees.entries()).map(([path, tree]) => (
          <div key={path} className="mb-3">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] truncate">
                {path.split("/").pop()}
              </span>
              <button
                onClick={() => {
                  removeFolder(path);
                  updateSettings({
                    opened_folders: settings.opened_folders.filter((p) => p !== path),
                  });
                }}
                className="text-[var(--text-muted)] hover:text-red-400 text-xs"
                title="Close folder"
              >
                ×
              </button>
            </div>
            <FileTree entries={tree} label={path} onContextMenu={handleContextMenu} />
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--border-color)] p-2 space-y-0.5">
        <button
          onClick={handleOpenFolder}
          className="flex w-full items-center gap-2 px-2 py-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs"
        >
          <FolderOpen size={14} />
          Open Folder...
        </button>
        <ThemeToggle />
        <button onClick={() => setShowSettings(true)}
          className="flex w-full items-center gap-2 px-2 py-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs">
          <Settings size={14} />
          Settings
        </button>
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          entry={contextMenu.entry}
          onClose={() => setContextMenu(null)}
          onNewFile={handleNewFile}
          onNewFolder={handleNewFolder}
          onRename={handleRename}
          onDelete={handleDelete}
        />
      )}
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
    </>
  );
}
