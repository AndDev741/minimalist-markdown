export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  children?: FileEntry[];
}

export interface Settings {
  theme: "dark" | "light";
  library_path: string;
  font_size: number;
  auto_save: boolean;
  editor_width: "narrow" | "medium" | "wide";
  opened_folders: string[];
  sidebar_width: number;
}

export interface SearchResult {
  file_path: string;
  file_name: string;
  matches: SearchMatch[];
}

export interface SearchMatch {
  line_number: number;
  line_content: string;
  match_start: number;
  match_end: number;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "dark",
  library_path: "",
  font_size: 16,
  auto_save: true,
  editor_width: "medium",
  opened_folders: [],
  sidebar_width: 240,
};

export const EDITOR_WIDTHS = {
  narrow: 600,
  medium: 720,
  wide: 900,
} as const;
