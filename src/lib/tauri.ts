import { invoke } from "@tauri-apps/api/core";
import type { FileEntry, Settings, SearchResult } from "../types";

export async function scanDirectory(path: string): Promise<FileEntry[]> {
  return invoke<FileEntry[]>("scan_directory", { path });
}

export async function readFile(path: string): Promise<string> {
  return invoke<string>("read_file", { path });
}

export async function writeFile(path: string, content: string): Promise<void> {
  return invoke<void>("write_file", { path, content });
}

export async function createFile(path: string): Promise<void> {
  return invoke<void>("create_file", { path });
}

export async function deleteFile(path: string): Promise<void> {
  return invoke<void>("delete_file", { path });
}

export async function createDirectory(path: string): Promise<void> {
  return invoke<void>("create_directory", { path });
}

export async function renameEntry(oldPath: string, newPath: string): Promise<void> {
  return invoke<void>("rename_entry", { oldPath, newPath });
}

export async function loadSettings(): Promise<Settings> {
  return invoke<Settings>("load_settings");
}

export async function saveSettings(settings: Settings): Promise<void> {
  return invoke<void>("save_settings", { settings });
}

export async function searchFiles(query: string, paths: string[]): Promise<SearchResult[]> {
  return invoke<SearchResult[]>("search_files", { query, paths });
}
