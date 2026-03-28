import { create } from "zustand";
import type { Settings } from "../types";
import { DEFAULT_SETTINGS } from "../types";
import { loadSettings, saveSettings } from "../lib/tauri";

interface SettingsState {
  settings: Settings;
  loaded: boolean;
  load: () => Promise<void>;
  update: (partial: Partial<Settings>) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  load: async () => {
    try {
      const settings = await loadSettings();
      set({ settings, loaded: true });
      applyTheme(settings.theme);
    } catch (err) {
      console.error("Failed to load settings:", err);
      set({ loaded: true });
      applyTheme(DEFAULT_SETTINGS.theme);
    }
  },

  update: async (partial) => {
    const current = get().settings;
    const updated = { ...current, ...partial };
    set({ settings: updated });
    if (partial.theme) {
      applyTheme(updated.theme);
    }
    try {
      await saveSettings(updated);
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  },

  toggleTheme: async () => {
    const current = get().settings;
    const newTheme = current.theme === "dark" ? "light" : "dark";
    await get().update({ theme: newTheme });
  },
}));

function applyTheme(theme: string) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}
