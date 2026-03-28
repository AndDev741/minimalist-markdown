import { create } from "zustand";
import type { SearchResult } from "../types";
import { searchFiles } from "../lib/tauri";

interface SearchState {
  query: string;
  results: SearchResult[];
  isSearching: boolean;
  isVisible: boolean;

  setQuery: (query: string) => void;
  search: (paths: string[]) => Promise<void>;
  toggleVisible: () => void;
  close: () => void;
}

export const useSearchStore = create<SearchState>((set, get) => ({
  query: "",
  results: [],
  isSearching: false,
  isVisible: false,

  setQuery: (query) => set({ query }),

  search: async (paths) => {
    const { query } = get();
    if (!query.trim()) {
      set({ results: [] });
      return;
    }
    set({ isSearching: true });
    try {
      const results = await searchFiles(query, paths);
      set({ results, isSearching: false });
    } catch (err) {
      console.error("Search failed:", err);
      set({ results: [], isSearching: false });
    }
  },

  toggleVisible: () => set((s) => ({ isVisible: !s.isVisible })),
  close: () => set({ isVisible: false, query: "", results: [] }),
}));
