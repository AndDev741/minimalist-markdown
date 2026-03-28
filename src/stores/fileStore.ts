import { create } from "zustand";
import type { FileEntry } from "../types";
import { scanDirectory, readFile, writeFile } from "../lib/tauri";

interface FileState {
  libraryTree: FileEntry[];
  openedFolderTrees: Map<string, FileEntry[]>;
  activeFilePath: string | null;
  activeFileContent: string;
  isDirty: boolean;
  sidebarVisible: boolean;
  expandedPaths: Set<string>;

  loadLibrary: (path: string) => Promise<void>;
  loadFolder: (path: string) => Promise<void>;
  removeFolder: (path: string) => void;
  openFile: (path: string) => Promise<void>;
  setContent: (content: string) => void;
  saveActiveFile: () => Promise<void>;
  refreshTree: (path: string) => Promise<void>;
  toggleSidebar: () => void;
  toggleExpanded: (path: string) => void;
}

export const useFileStore = create<FileState>((set, get) => ({
  libraryTree: [],
  openedFolderTrees: new Map(),
  activeFilePath: null,
  activeFileContent: "",
  isDirty: false,
  sidebarVisible: true,
  expandedPaths: new Set(),

  loadLibrary: async (path) => {
    try {
      const tree = await scanDirectory(path);
      set({ libraryTree: tree });
    } catch (err) {
      console.error("Failed to load library:", err);
    }
  },

  loadFolder: async (path) => {
    try {
      const tree = await scanDirectory(path);
      set((state) => {
        const updated = new Map(state.openedFolderTrees);
        updated.set(path, tree);
        return { openedFolderTrees: updated };
      });
    } catch (err) {
      console.error("Failed to load folder:", err);
    }
  },

  removeFolder: (path) => {
    set((state) => {
      const updated = new Map(state.openedFolderTrees);
      updated.delete(path);
      return { openedFolderTrees: updated };
    });
  },

  openFile: async (path) => {
    const state = get();
    if (state.isDirty && state.activeFilePath) {
      await get().saveActiveFile();
    }
    try {
      const content = await readFile(path);
      set({ activeFilePath: path, activeFileContent: content, isDirty: false });
    } catch (err) {
      console.error("Failed to open file:", err);
    }
  },

  setContent: (content) => {
    set({ activeFileContent: content, isDirty: true });
  },

  saveActiveFile: async () => {
    const { activeFilePath, activeFileContent } = get();
    if (!activeFilePath) return;
    try {
      await writeFile(activeFilePath, activeFileContent);
      set({ isDirty: false });
    } catch (err) {
      console.error("Failed to save file:", err);
    }
  },

  refreshTree: async (path) => {
    try {
      const tree = await scanDirectory(path);
      set((state) => {
        if (state.openedFolderTrees.has(path)) {
          const updated = new Map(state.openedFolderTrees);
          updated.set(path, tree);
          return { openedFolderTrees: updated };
        }
        return { libraryTree: tree };
      });
    } catch (err) {
      console.error("Failed to refresh tree:", err);
    }
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarVisible: !state.sidebarVisible }));
  },

  toggleExpanded: (path) => {
    set((state) => {
      const updated = new Set(state.expandedPaths);
      if (updated.has(path)) {
        updated.delete(path);
      } else {
        updated.add(path);
      }
      return { expandedPaths: updated };
    });
  },
}));
