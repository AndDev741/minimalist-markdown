# Minimalist Markdown — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a lightweight Typora-inspired desktop markdown editor for Linux with live WYSIWYG preview, collapsible sidebar, and mermaid rendering.

**Architecture:** Tauri v2 provides the desktop shell with a thin Rust backend for file I/O and settings. The React 19 frontend handles all UI — a collapsible sidebar for file navigation and a CodeMirror 6 editor with inline markdown rendering. Zustand manages state, Tailwind CSS handles styling with dark/light theming.

**Tech Stack:** Tauri v2, React 19, TypeScript, Vite, CodeMirror 6, mermaid.js, Zustand, Tailwind CSS, lucide-react

---

## File Map

### Rust Backend (`src-tauri/`)

| File | Responsibility |
|------|---------------|
| `src-tauri/src/main.rs` | Tauri entry point |
| `src-tauri/src/lib.rs` | App builder, command registration, plugin setup |
| `src-tauri/src/commands/mod.rs` | Re-exports all command modules |
| `src-tauri/src/commands/files.rs` | File I/O commands: scan, read, write, create, delete, rename |
| `src-tauri/src/commands/settings.rs` | Settings load/save commands |
| `src-tauri/src/commands/search.rs` | Cross-file search command |
| `src-tauri/Cargo.toml` | Rust dependencies |
| `src-tauri/tauri.conf.json` | Tauri config (window, build, identifier) |
| `src-tauri/capabilities/default.json` | Tauri v2 permissions for plugins |

### React Frontend (`src/`)

| File | Responsibility |
|------|---------------|
| `src/main.tsx` | React entry point, mounts App |
| `src/App.tsx` | Root layout: sidebar + editor, global keyboard shortcuts |
| `src/stores/settingsStore.ts` | Theme, font size, auto-save, editor width, library path |
| `src/stores/fileStore.ts` | Active file, file tree, opened folders, dirty state |
| `src/stores/searchStore.ts` | Search query, results, visibility |
| `src/components/Sidebar/index.tsx` | Sidebar container: header, tree, bottom actions |
| `src/components/Sidebar/FileTree.tsx` | Recursive file/folder tree with expand/collapse |
| `src/components/Sidebar/FileTreeItem.tsx` | Single tree item: file or folder row |
| `src/components/Sidebar/ContextMenu.tsx` | Right-click menu for file operations |
| `src/components/Editor/index.tsx` | CodeMirror 6 wrapper with markdown extensions |
| `src/components/Editor/useAutoSave.ts` | Debounced auto-save hook |
| `src/components/Editor/MermaidWidget.ts` | CodeMirror widget for inline mermaid rendering |
| `src/components/Search/index.tsx` | Cross-file search panel |
| `src/components/Search/SearchResult.tsx` | Single search result row |
| `src/components/Settings/index.tsx` | Settings modal dialog |
| `src/components/ThemeToggle.tsx` | Dark/light theme toggle button |
| `src/hooks/useFileWatcher.ts` | Tauri file watcher hook |
| `src/hooks/useKeyboardShortcuts.ts` | Global keyboard shortcut handler |
| `src/types.ts` | Shared TypeScript types (FileEntry, Settings, SearchResult) |
| `src/lib/tauri.ts` | Thin wrappers around Tauri invoke calls |
| `src/index.css` | Global styles, CSS variables for theming, Tailwind imports |

### Config Files (root)

| File | Responsibility |
|------|---------------|
| `index.html` | HTML entry point |
| `package.json` | Node dependencies and scripts |
| `vite.config.ts` | Vite config with Tauri plugin |
| `tsconfig.json` | TypeScript config |
| `tailwind.config.js` | Tailwind CSS config with dark mode |
| `postcss.config.js` | PostCSS config for Tailwind |

---

## Task 1: Project Scaffolding

**Files:**
- Create: all config files, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `index.html`
- Create: `src-tauri/` directory via `tauri init`

- [ ] **Step 1: Create Tauri v2 + React project**

```bash
cd /home/gentek/andP/minimalist-markdown
npm create vite@latest . -- --template react-ts
```

If prompted about existing files, choose to overwrite/ignore (only `.gitignore` and `docs/` exist). Then install core deps:

```bash
npm install
npm install @tauri-apps/cli@latest @tauri-apps/api@latest
```

- [ ] **Step 2: Initialize Tauri backend**

```bash
npx tauri init
```

Answer prompts:
- App name: `minimalist-markdown`
- Window title: `minimalist-markdown`
- Web assets relative path: `../dist`
- Dev server URL: `http://localhost:5173`
- Frontend dev command: `npm run dev`
- Frontend build command: `npm run build`

- [ ] **Step 3: Install all frontend dependencies**

```bash
npm install @uiw/react-codemirror @codemirror/lang-markdown @codemirror/language-data @codemirror/search
npm install zustand lucide-react mermaid
npm install @tauri-apps/plugin-fs @tauri-apps/plugin-dialog
npm install -D tailwindcss @tailwindcss/postcss postcss vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 4: Configure Tailwind CSS**

Create `postcss.config.js`:

```js
export default {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};
```

Replace contents of `src/index.css`:

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

:root {
  --bg-primary: #ffffff;
  --bg-secondary: #f8f9fa;
  --bg-sidebar: #f1f3f5;
  --bg-hover: #e9ecef;
  --bg-active: rgba(59, 130, 246, 0.1);
  --text-primary: #1a1a2e;
  --text-secondary: #495057;
  --text-muted: #868e96;
  --border-color: #dee2e6;
  --accent: #3b82f6;
  --accent-hover: #2563eb;
  --editor-bg: #ffffff;
  --code-bg: #f1f3f5;
}

.dark {
  --bg-primary: #1a1a2e;
  --bg-secondary: #16213e;
  --bg-sidebar: #0f1629;
  --bg-hover: #1e293b;
  --bg-active: rgba(59, 130, 246, 0.15);
  --text-primary: #e2e8f0;
  --text-secondary: #94a3b8;
  --text-muted: #64748b;
  --border-color: #1e293b;
  --accent: #60a5fa;
  --accent-hover: #3b82f6;
  --editor-bg: #1a1a2e;
  --code-bg: #0f1629;
}

body {
  margin: 0;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  overflow: hidden;
}

/* Prevent text selection on UI elements, allow in editor */
.no-select {
  user-select: none;
}
```

- [ ] **Step 5: Set up TypeScript types**

Create `src/types.ts`:

```typescript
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
```

- [ ] **Step 6: Create minimal App.tsx**

Replace `src/App.tsx`:

```tsx
function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <aside className="w-60 border-r border-[var(--border-color)] bg-[var(--bg-sidebar)]">
        <p className="p-4 text-sm text-[var(--text-muted)]">Sidebar</p>
      </aside>
      <main className="flex-1 overflow-auto">
        <p className="p-8 text-[var(--text-secondary)]">Editor area</p>
      </main>
    </div>
  );
}

export default App;
```

Replace `src/main.tsx`:

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 7: Add Rust dependencies to Cargo.toml**

Edit `src-tauri/Cargo.toml` — add to `[dependencies]`:

```toml
[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-opener = "2"
tauri-plugin-fs = "2"
tauri-plugin-dialog = "2"
serde = { version = "1", features = ["derive"] }
serde_json = "1"
trash = "5"
walkdir = "2"
grep-regex = "0.1"
grep-searcher = "0.1"
dirs = "6"
```

- [ ] **Step 8: Configure Tauri v2 capabilities**

Create `src-tauri/capabilities/default.json`:

```json
{
  "identifier": "default",
  "description": "Default capabilities for minimalist-markdown",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "opener:default",
    "fs:default",
    "fs:allow-read-text-file",
    "fs:allow-write-text-file",
    "fs:allow-exists",
    "fs:allow-mkdir",
    "fs:allow-remove",
    "fs:allow-rename",
    "fs:allow-read-dir",
    "fs:allow-watch",
    "fs:allow-unwatch",
    "dialog:allow-open",
    "dialog:allow-save",
    {
      "identifier": "fs:scope",
      "allow": [
        { "path": "$HOME/**" },
        { "path": "$APPCONFIG/**" }
      ]
    }
  ]
}
```

- [ ] **Step 9: Set up minimal Rust backend**

Replace `src-tauri/src/main.rs`:

```rust
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    minimalist_markdown_lib::run();
}
```

Replace `src-tauri/src/lib.rs`:

```rust
mod commands;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

Create `src-tauri/src/commands/mod.rs`:

```rust
pub mod files;
pub mod settings;
pub mod search;
```

Create `src-tauri/src/commands/files.rs`:

```rust
// File commands — implemented in Task 3
```

Create `src-tauri/src/commands/settings.rs`:

```rust
// Settings commands — implemented in Task 2
```

Create `src-tauri/src/commands/search.rs`:

```rust
// Search commands — implemented in Task 4
```

- [ ] **Step 10: Verify the project builds and runs**

```bash
npm run tauri dev
```

Expected: A window opens showing the sidebar placeholder on the left and editor placeholder on the right, with dark-themed CSS variables applied.

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "feat: scaffold Tauri v2 + React 19 + Tailwind project

Sets up project structure with Vite bundler, TypeScript config,
Tailwind CSS theming (dark/light variables), Tauri capabilities,
and placeholder App layout."
```

---

## Task 2: Rust Backend — Settings Commands

**Files:**
- Create: `src-tauri/src/commands/settings.rs`
- Modify: `src-tauri/src/lib.rs` (register commands)

- [ ] **Step 1: Write tests for settings commands**

Add to `src-tauri/src/commands/settings.rs`:

```rust
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Settings {
    pub theme: String,
    pub library_path: String,
    pub font_size: u32,
    pub auto_save: bool,
    pub editor_width: String,
    pub opened_folders: Vec<String>,
    pub sidebar_width: u32,
}

impl Default for Settings {
    fn default() -> Self {
        let library_path = dirs::document_dir()
            .unwrap_or_else(|| dirs::home_dir().unwrap_or_default())
            .join("minimalist-markdown")
            .to_string_lossy()
            .to_string();

        Settings {
            theme: "dark".to_string(),
            library_path,
            font_size: 16,
            auto_save: true,
            editor_width: "medium".to_string(),
            opened_folders: vec![],
            sidebar_width: 240,
        }
    }
}

fn get_settings_path() -> PathBuf {
    let config_dir = dirs::config_dir()
        .unwrap_or_else(|| dirs::home_dir().unwrap_or_default())
        .join("minimalist-markdown");
    config_dir.join("settings.json")
}

#[tauri::command]
pub fn load_settings() -> Result<Settings, String> {
    let path = get_settings_path();
    if !path.exists() {
        let settings = Settings::default();
        save_settings(settings.clone())?;
        return Ok(settings);
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read settings: {}", e))?;
    let settings: Settings = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse settings: {}", e))?;
    Ok(settings)
}

#[tauri::command]
pub fn save_settings(settings: Settings) -> Result<(), String> {
    let path = get_settings_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create config dir: {}", e))?;
    }
    let content = serde_json::to_string_pretty(&settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;
    fs::write(&path, content)
        .map_err(|e| format!("Failed to write settings: {}", e))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    fn with_temp_config<F: FnOnce()>(f: F) {
        let tmp = tempfile::tempdir().unwrap();
        env::set_var("XDG_CONFIG_HOME", tmp.path());
        f();
    }

    #[test]
    fn test_default_settings() {
        let settings = Settings::default();
        assert_eq!(settings.theme, "dark");
        assert_eq!(settings.font_size, 16);
        assert!(settings.auto_save);
        assert_eq!(settings.editor_width, "medium");
        assert_eq!(settings.sidebar_width, 240);
        assert!(settings.opened_folders.is_empty());
    }

    #[test]
    fn test_save_and_load_settings() {
        with_temp_config(|| {
            let mut settings = Settings::default();
            settings.theme = "light".to_string();
            settings.font_size = 20;

            save_settings(settings.clone()).unwrap();
            let loaded = load_settings().unwrap();

            assert_eq!(loaded.theme, "light");
            assert_eq!(loaded.font_size, 20);
        });
    }

    #[test]
    fn test_load_creates_default_when_missing() {
        with_temp_config(|| {
            let settings = load_settings().unwrap();
            assert_eq!(settings.theme, "dark");
            // File should now exist
            assert!(get_settings_path().exists());
        });
    }
}
```

- [ ] **Step 2: Run tests to verify they pass**

```bash
cd src-tauri && cargo test --lib commands::settings
```

Expected: 3 tests pass.

- [ ] **Step 3: Register settings commands in lib.rs**

Update `src-tauri/src/lib.rs`:

```rust
mod commands;

use commands::settings;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            settings::load_settings,
            settings::save_settings,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- [ ] **Step 4: Verify compilation**

```bash
cd src-tauri && cargo build
```

Expected: Compiles without errors.

- [ ] **Step 5: Commit**

```bash
git add src-tauri/src/commands/settings.rs src-tauri/src/lib.rs
git commit -m "feat: add settings load/save Tauri commands

JSON-based settings at ~/.config/minimalist-markdown/settings.json.
Creates default settings on first launch. Includes unit tests."
```

---

## Task 3: Rust Backend — File Commands

**Files:**
- Create: `src-tauri/src/commands/files.rs`
- Modify: `src-tauri/src/lib.rs` (register commands)

- [ ] **Step 1: Implement file commands with tests**

Replace `src-tauri/src/commands/files.rs`:

```rust
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use walkdir::WalkDir;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub children: Option<Vec<FileEntry>>,
}

fn build_tree(dir: &Path) -> Result<Vec<FileEntry>, String> {
    let mut entries: Vec<FileEntry> = Vec::new();

    let read_dir = fs::read_dir(dir)
        .map_err(|e| format!("Failed to read directory {}: {}", dir.display(), e))?;

    for entry in read_dir {
        let entry = entry.map_err(|e| format!("Failed to read entry: {}", e))?;
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();

        // Skip hidden files/dirs
        if name.starts_with('.') {
            continue;
        }

        if path.is_dir() {
            let children = build_tree(&path)?;
            // Only include dirs that contain .md files (directly or nested)
            if !children.is_empty() {
                entries.push(FileEntry {
                    name,
                    path: path.to_string_lossy().to_string(),
                    is_dir: true,
                    children: Some(children),
                });
            }
        } else if path.extension().map_or(false, |ext| ext == "md") {
            entries.push(FileEntry {
                name,
                path: path.to_string_lossy().to_string(),
                is_dir: false,
                children: None,
            });
        }
    }

    // Sort: directories first, then alphabetically
    entries.sort_by(|a, b| {
        b.is_dir.cmp(&a.is_dir).then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });

    Ok(entries)
}

#[tauri::command]
pub fn scan_directory(path: String) -> Result<Vec<FileEntry>, String> {
    let dir = Path::new(&path);
    if !dir.exists() {
        return Err(format!("Directory does not exist: {}", path));
    }
    if !dir.is_dir() {
        return Err(format!("Path is not a directory: {}", path));
    }
    build_tree(dir)
}

#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read file {}: {}", path, e))
}

#[tauri::command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    fs::write(&path, &content)
        .map_err(|e| format!("Failed to write file {}: {}", path, e))
}

#[tauri::command]
pub fn create_file(path: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    if file_path.exists() {
        return Err(format!("File already exists: {}", path));
    }
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create parent dirs: {}", e))?;
    }
    fs::write(&path, "")
        .map_err(|e| format!("Failed to create file: {}", e))
}

#[tauri::command]
pub fn delete_file(path: String) -> Result<(), String> {
    trash::delete(&path)
        .map_err(|e| format!("Failed to move to trash: {}", e))
}

#[tauri::command]
pub fn create_directory(path: String) -> Result<(), String> {
    fs::create_dir_all(&path)
        .map_err(|e| format!("Failed to create directory: {}", e))
}

#[tauri::command]
pub fn rename_entry(old_path: String, new_path: String) -> Result<(), String> {
    fs::rename(&old_path, &new_path)
        .map_err(|e| format!("Failed to rename {} to {}: {}", old_path, new_path, e))
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_scan_directory_finds_md_files() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();

        fs::write(root.join("readme.md"), "# Hello").unwrap();
        fs::write(root.join("notes.md"), "# Notes").unwrap();
        fs::write(root.join("image.png"), "binary").unwrap();

        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert_eq!(entries.len(), 2);
        assert!(entries.iter().all(|e| e.name.ends_with(".md")));
    }

    #[test]
    fn test_scan_directory_nested() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();

        let sub = root.join("subdir");
        fs::create_dir(&sub).unwrap();
        fs::write(sub.join("doc.md"), "# Doc").unwrap();
        fs::write(root.join("root.md"), "# Root").unwrap();

        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert_eq!(entries.len(), 2); // subdir + root.md
        let dir_entry = entries.iter().find(|e| e.is_dir).unwrap();
        assert_eq!(dir_entry.name, "subdir");
        assert_eq!(dir_entry.children.as_ref().unwrap().len(), 1);
    }

    #[test]
    fn test_scan_skips_hidden_files() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();

        fs::write(root.join(".hidden.md"), "# Hidden").unwrap();
        fs::write(root.join("visible.md"), "# Visible").unwrap();

        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].name, "visible.md");
    }

    #[test]
    fn test_scan_dirs_first_then_alpha() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();

        let sub = root.join("beta");
        fs::create_dir(&sub).unwrap();
        fs::write(sub.join("doc.md"), "").unwrap();
        fs::write(root.join("alpha.md"), "").unwrap();
        fs::write(root.join("zeta.md"), "").unwrap();

        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert!(entries[0].is_dir); // dirs first
        assert_eq!(entries[0].name, "beta");
        assert_eq!(entries[1].name, "alpha.md");
        assert_eq!(entries[2].name, "zeta.md");
    }

    #[test]
    fn test_read_write_file() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("test.md").to_string_lossy().to_string();

        write_file(path.clone(), "# Hello".to_string()).unwrap();
        let content = read_file(path).unwrap();
        assert_eq!(content, "# Hello");
    }

    #[test]
    fn test_create_file() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("new.md").to_string_lossy().to_string();

        create_file(path.clone()).unwrap();
        assert!(Path::new(&path).exists());
        assert_eq!(fs::read_to_string(&path).unwrap(), "");
    }

    #[test]
    fn test_create_file_already_exists() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("exists.md").to_string_lossy().to_string();

        fs::write(&path, "content").unwrap();
        let result = create_file(path);
        assert!(result.is_err());
    }

    #[test]
    fn test_create_directory() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("new_dir").to_string_lossy().to_string();

        create_directory(path.clone()).unwrap();
        assert!(Path::new(&path).is_dir());
    }

    #[test]
    fn test_rename_entry() {
        let tmp = tempdir().unwrap();
        let old = tmp.path().join("old.md").to_string_lossy().to_string();
        let new = tmp.path().join("new.md").to_string_lossy().to_string();

        fs::write(&old, "content").unwrap();
        rename_entry(old.clone(), new.clone()).unwrap();

        assert!(!Path::new(&old).exists());
        assert!(Path::new(&new).exists());
        assert_eq!(fs::read_to_string(&new).unwrap(), "content");
    }
}
```

- [ ] **Step 2: Run tests**

```bash
cd src-tauri && cargo test --lib commands::files
```

Expected: All 9 tests pass. (The `delete_file` test is skipped because `trash::delete` needs a desktop environment.)

- [ ] **Step 3: Register file commands in lib.rs**

Update `src-tauri/src/lib.rs`:

```rust
mod commands;

use commands::{files, settings};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            settings::load_settings,
            settings::save_settings,
            files::scan_directory,
            files::read_file,
            files::write_file,
            files::create_file,
            files::delete_file,
            files::create_directory,
            files::rename_entry,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

- [ ] **Step 4: Verify compilation**

```bash
cd src-tauri && cargo build
```

Expected: Compiles without errors.

- [ ] **Step 5: Commit**

```bash
git add src-tauri/src/commands/files.rs src-tauri/src/lib.rs
git commit -m "feat: add file I/O Tauri commands

scan_directory (recursive .md tree), read/write/create/delete/rename.
Delete uses system trash. Includes 9 unit tests."
```

---

## Task 4: Rust Backend — Search Command

**Files:**
- Create: `src-tauri/src/commands/search.rs`
- Modify: `src-tauri/src/lib.rs` (register command)

- [ ] **Step 1: Implement search command with tests**

Replace `src-tauri/src/commands/search.rs`:

```rust
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use walkdir::WalkDir;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SearchMatch {
    pub line_number: usize,
    pub line_content: String,
    pub match_start: usize,
    pub match_end: usize,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SearchResult {
    pub file_path: String,
    pub file_name: String,
    pub matches: Vec<SearchMatch>,
}

#[tauri::command]
pub fn search_files(query: String, paths: Vec<String>) -> Result<Vec<SearchResult>, String> {
    if query.is_empty() {
        return Ok(vec![]);
    }

    let query_lower = query.to_lowercase();
    let mut results: Vec<SearchResult> = Vec::new();

    for base_path in &paths {
        let base = Path::new(base_path);
        if !base.exists() {
            continue;
        }

        for entry in WalkDir::new(base)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| {
                e.path().extension().map_or(false, |ext| ext == "md")
                    && !e.path()
                        .components()
                        .any(|c| c.as_os_str().to_string_lossy().starts_with('.'))
            })
        {
            let path = entry.path();
            let content = match fs::read_to_string(path) {
                Ok(c) => c,
                Err(_) => continue,
            };

            let mut matches: Vec<SearchMatch> = Vec::new();

            for (line_idx, line) in content.lines().enumerate() {
                let line_lower = line.to_lowercase();
                let mut search_start = 0;

                while let Some(pos) = line_lower[search_start..].find(&query_lower) {
                    let abs_pos = search_start + pos;
                    matches.push(SearchMatch {
                        line_number: line_idx + 1,
                        line_content: line.to_string(),
                        match_start: abs_pos,
                        match_end: abs_pos + query.len(),
                    });
                    search_start = abs_pos + 1;
                }
            }

            if !matches.is_empty() {
                results.push(SearchResult {
                    file_path: path.to_string_lossy().to_string(),
                    file_name: path.file_name().unwrap_or_default().to_string_lossy().to_string(),
                    matches,
                });
            }
        }
    }

    // Sort by number of matches (most relevant first)
    results.sort_by(|a, b| b.matches.len().cmp(&a.matches.len()));

    Ok(results)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use tempfile::tempdir;

    #[test]
    fn test_search_finds_matches() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();

        fs::write(root.join("doc.md"), "# Hello World\nThis is a test\nHello again").unwrap();

        let results = search_files(
            "Hello".to_string(),
            vec![root.to_string_lossy().to_string()],
        ).unwrap();

        assert_eq!(results.len(), 1);
        assert_eq!(results[0].matches.len(), 2);
        assert_eq!(results[0].matches[0].line_number, 1);
        assert_eq!(results[0].matches[1].line_number, 3);
    }

    #[test]
    fn test_search_case_insensitive() {
        let tmp = tempdir().unwrap();
        fs::write(tmp.path().join("doc.md"), "Hello HELLO hello").unwrap();

        let results = search_files(
            "hello".to_string(),
            vec![tmp.path().to_string_lossy().to_string()],
        ).unwrap();

        assert_eq!(results[0].matches.len(), 3);
    }

    #[test]
    fn test_search_multiple_directories() {
        let tmp1 = tempdir().unwrap();
        let tmp2 = tempdir().unwrap();

        fs::write(tmp1.path().join("a.md"), "needle here").unwrap();
        fs::write(tmp2.path().join("b.md"), "needle there").unwrap();

        let results = search_files(
            "needle".to_string(),
            vec![
                tmp1.path().to_string_lossy().to_string(),
                tmp2.path().to_string_lossy().to_string(),
            ],
        ).unwrap();

        assert_eq!(results.len(), 2);
    }

    #[test]
    fn test_search_empty_query() {
        let results = search_files("".to_string(), vec!["/tmp".to_string()]).unwrap();
        assert!(results.is_empty());
    }

    #[test]
    fn test_search_no_matches() {
        let tmp = tempdir().unwrap();
        fs::write(tmp.path().join("doc.md"), "nothing relevant here").unwrap();

        let results = search_files(
            "xyz123".to_string(),
            vec![tmp.path().to_string_lossy().to_string()],
        ).unwrap();

        assert!(results.is_empty());
    }

    #[test]
    fn test_search_skips_non_md() {
        let tmp = tempdir().unwrap();
        fs::write(tmp.path().join("doc.md"), "needle").unwrap();
        fs::write(tmp.path().join("doc.txt"), "needle").unwrap();

        let results = search_files(
            "needle".to_string(),
            vec![tmp.path().to_string_lossy().to_string()],
        ).unwrap();

        assert_eq!(results.len(), 1);
        assert!(results[0].file_name.ends_with(".md"));
    }
}
```

- [ ] **Step 2: Run tests**

```bash
cd src-tauri && cargo test --lib commands::search
```

Expected: All 6 tests pass.

- [ ] **Step 3: Register search command in lib.rs**

Update the `invoke_handler` in `src-tauri/src/lib.rs` to add:

```rust
use commands::{files, search, settings};

// In the invoke_handler:
search::search_files,
```

- [ ] **Step 4: Verify full backend compiles**

```bash
cd src-tauri && cargo test && cargo build
```

Expected: All 18 tests pass, builds successfully.

- [ ] **Step 5: Commit**

```bash
git add src-tauri/src/commands/search.rs src-tauri/src/lib.rs
git commit -m "feat: add cross-file search Tauri command

Case-insensitive search across .md files in multiple directories.
Returns line numbers, content, and match positions. 6 unit tests."
```

---

## Task 5: Frontend — Tauri Wrappers & Zustand Stores

**Files:**
- Create: `src/lib/tauri.ts`, `src/stores/settingsStore.ts`, `src/stores/fileStore.ts`, `src/stores/searchStore.ts`

- [ ] **Step 1: Create Tauri invoke wrappers**

Create `src/lib/tauri.ts`:

```typescript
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
```

- [ ] **Step 2: Create settings store**

Create `src/stores/settingsStore.ts`:

```typescript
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
```

- [ ] **Step 3: Create file store**

Create `src/stores/fileStore.ts`:

```typescript
import { create } from "zustand";
import type { FileEntry } from "../types";
import { scanDirectory, readFile, writeFile } from "../lib/tauri";

interface FileState {
  // File tree
  libraryTree: FileEntry[];
  openedFolderTrees: Map<string, FileEntry[]>;

  // Active file
  activeFilePath: string | null;
  activeFileContent: string;
  isDirty: boolean;

  // Sidebar
  sidebarVisible: boolean;
  expandedPaths: Set<string>;

  // Actions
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
```

- [ ] **Step 4: Create search store**

Create `src/stores/searchStore.ts`:

```typescript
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
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/tauri.ts src/stores/ src/types.ts
git commit -m "feat: add Tauri invoke wrappers and Zustand stores

settingsStore (theme, prefs), fileStore (tree, active file, dirty state),
searchStore (query, results). Typed wrappers for all Tauri commands."
```

---

## Task 6: Frontend — App Layout & Keyboard Shortcuts

**Files:**
- Modify: `src/App.tsx`
- Create: `src/hooks/useKeyboardShortcuts.ts`, `src/components/ThemeToggle.tsx`

- [ ] **Step 1: Create keyboard shortcuts hook**

Create `src/hooks/useKeyboardShortcuts.ts`:

```typescript
import { useEffect } from "react";
import { useFileStore } from "../stores/fileStore";
import { useSearchStore } from "../stores/searchStore";

export function useKeyboardShortcuts() {
  const toggleSidebar = useFileStore((s) => s.toggleSidebar);
  const saveActiveFile = useFileStore((s) => s.saveActiveFile);
  const toggleSearch = useSearchStore((s) => s.toggleVisible);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Ctrl+S — save
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        saveActiveFile();
      }

      // Ctrl+Shift+F — global search
      if (e.ctrlKey && e.shiftKey && e.key === "F") {
        e.preventDefault();
        toggleSearch();
      }

      // Ctrl+\ — toggle sidebar (avoids Ctrl+B conflict with bold)
      if (e.ctrlKey && e.key === "\\") {
        e.preventDefault();
        toggleSidebar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar, saveActiveFile, toggleSearch]);
}
```

- [ ] **Step 2: Create theme toggle component**

Create `src/components/ThemeToggle.tsx`:

```tsx
import { Sun, Moon } from "lucide-react";
import { useSettingsStore } from "../stores/settingsStore";

export function ThemeToggle() {
  const theme = useSettingsStore((s) => s.settings.theme);
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);

  return (
    <button
      onClick={toggleTheme}
      className="flex items-center gap-2 px-2 py-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs"
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
      <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}
```

- [ ] **Step 3: Build the App layout**

Replace `src/App.tsx`:

```tsx
import { useEffect } from "react";
import { useSettingsStore } from "./stores/settingsStore";
import { useFileStore } from "./stores/fileStore";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { EDITOR_WIDTHS } from "./types";

function App() {
  const { settings, loaded, load: loadSettings } = useSettingsStore();
  const { sidebarVisible, activeFilePath, activeFileContent, isDirty, loadLibrary } = useFileStore();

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
      {/* Sidebar */}
      {sidebarVisible && (
        <aside
          className="flex flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] no-select shrink-0"
          style={{ width: settings.sidebar_width }}
        >
          <div className="p-3 text-xs uppercase tracking-wider text-[var(--text-muted)]">
            Explorer
          </div>
          <div className="flex-1 overflow-y-auto text-sm text-[var(--text-secondary)] p-2">
            {/* Sidebar component goes here — Task 7 */}
            <p className="px-2 text-[var(--text-muted)]">Sidebar tree placeholder</p>
          </div>
          <div className="border-t border-[var(--border-color)] p-2">
            {/* Bottom actions placeholder — Task 7 */}
          </div>
        </aside>
      )}

      {/* Main editor area */}
      <main className="flex-1 overflow-auto">
        {activeFilePath ? (
          <div className="mx-auto py-8 px-12" style={{ maxWidth: editorMaxWidth }}>
            <div className="text-xs text-[var(--text-muted)] mb-4 flex items-center gap-2">
              <span>{activeFilePath.split("/").pop()}</span>
              {isDirty && <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />}
            </div>
            {/* Editor component goes here — Task 8 */}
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
      </main>
    </div>
  );
}

export default App;
```

- [ ] **Step 4: Verify the app builds and runs**

```bash
npm run tauri dev
```

Expected: Window shows sidebar on the left with "Explorer" header and "Sidebar tree placeholder". Main area shows "No file open" centered. Theme loads from settings (dark by default).

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/hooks/useKeyboardShortcuts.ts src/components/ThemeToggle.tsx
git commit -m "feat: add App layout, keyboard shortcuts, and theme toggle

Collapsible sidebar + editor layout. Ctrl+S save, Ctrl+Shift+F search,
Ctrl+\ sidebar toggle. Theme toggle with dark/light persistence."
```

---

## Task 7: Frontend — Sidebar Component

**Files:**
- Create: `src/components/Sidebar/index.tsx`, `src/components/Sidebar/FileTree.tsx`, `src/components/Sidebar/FileTreeItem.tsx`, `src/components/Sidebar/ContextMenu.tsx`
- Modify: `src/App.tsx` (wire in Sidebar)

- [ ] **Step 1: Create FileTreeItem component**

Create `src/components/Sidebar/FileTreeItem.tsx`:

```tsx
import { ChevronRight, ChevronDown, File, Folder } from "lucide-react";
import type { FileEntry } from "../../types";
import { useFileStore } from "../../stores/fileStore";

interface Props {
  entry: FileEntry;
  depth: number;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
}

export function FileTreeItem({ entry, depth, onContextMenu }: Props) {
  const activeFilePath = useFileStore((s) => s.activeFilePath);
  const expandedPaths = useFileStore((s) => s.expandedPaths);
  const toggleExpanded = useFileStore((s) => s.toggleExpanded);
  const openFile = useFileStore((s) => s.openFile);

  const isExpanded = expandedPaths.has(entry.path);
  const isActive = activeFilePath === entry.path;

  function handleClick() {
    if (entry.is_dir) {
      toggleExpanded(entry.path);
    } else {
      openFile(entry.path);
    }
  }

  return (
    <>
      <div
        className={`flex items-center gap-1 py-0.5 px-2 rounded cursor-pointer text-sm transition-colors ${
          isActive
            ? "bg-[var(--bg-active)] text-[var(--text-primary)]"
            : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={handleClick}
        onContextMenu={(e) => onContextMenu(e, entry)}
      >
        {entry.is_dir ? (
          <>
            {isExpanded ? (
              <ChevronDown size={12} className="shrink-0 opacity-50" />
            ) : (
              <ChevronRight size={12} className="shrink-0 opacity-50" />
            )}
            <Folder size={14} className="shrink-0 opacity-60" />
          </>
        ) : (
          <>
            <span className="w-3 shrink-0" />
            <File size={14} className="shrink-0 opacity-60" />
          </>
        )}
        <span className="truncate">{entry.name}</span>
      </div>

      {entry.is_dir && isExpanded && entry.children?.map((child) => (
        <FileTreeItem
          key={child.path}
          entry={child}
          depth={depth + 1}
          onContextMenu={onContextMenu}
        />
      ))}
    </>
  );
}
```

- [ ] **Step 2: Create ContextMenu component**

Create `src/components/Sidebar/ContextMenu.tsx`:

```tsx
import { useEffect, useRef } from "react";
import { FilePlus, FolderPlus, Pencil, Trash2 } from "lucide-react";
import type { FileEntry } from "../../types";

interface Props {
  x: number;
  y: number;
  entry: FileEntry;
  onClose: () => void;
  onNewFile: (parentPath: string) => void;
  onNewFolder: (parentPath: string) => void;
  onRename: (entry: FileEntry) => void;
  onDelete: (entry: FileEntry) => void;
}

export function ContextMenu({ x, y, entry, onClose, onNewFile, onNewFolder, onRename, onDelete }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const parentPath = entry.is_dir ? entry.path : entry.path.substring(0, entry.path.lastIndexOf("/"));

  const items = [
    { icon: FilePlus, label: "New File", action: () => onNewFile(parentPath) },
    { icon: FolderPlus, label: "New Folder", action: () => onNewFolder(parentPath) },
    { icon: Pencil, label: "Rename", action: () => onRename(entry) },
    { icon: Trash2, label: "Delete", action: () => onDelete(entry), danger: true },
  ];

  return (
    <div
      ref={ref}
      className="fixed z-50 min-w-[160px] rounded-md border border-[var(--border-color)] bg-[var(--bg-secondary)] py-1 shadow-lg"
      style={{ left: x, top: y }}
    >
      {items.map((item) => (
        <button
          key={item.label}
          className={`flex w-full items-center gap-2 px-3 py-1.5 text-sm transition-colors ${
            item.danger
              ? "text-red-400 hover:bg-red-500/10"
              : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          }`}
          onClick={() => {
            item.action();
            onClose();
          }}
        >
          <item.icon size={14} />
          {item.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create FileTree component**

Create `src/components/Sidebar/FileTree.tsx`:

```tsx
import type { FileEntry } from "../../types";
import { FileTreeItem } from "./FileTreeItem";

interface Props {
  entries: FileEntry[];
  label: string;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
}

export function FileTree({ entries, label, onContextMenu }: Props) {
  if (entries.length === 0) {
    return (
      <div className="px-3 py-2 text-xs text-[var(--text-muted)]">
        No markdown files found
      </div>
    );
  }

  return (
    <div className="mb-2">
      {entries.map((entry) => (
        <FileTreeItem
          key={entry.path}
          entry={entry}
          depth={0}
          onContextMenu={onContextMenu}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Create Sidebar container**

Create `src/components/Sidebar/index.tsx`:

```tsx
import { useState, useCallback } from "react";
import { FolderOpen, FilePlus, FolderPlus, Settings } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { createFile, createDirectory, deleteFile, renameEntry } from "../../lib/tauri";
import { FileTree } from "./FileTree";
import { ContextMenu } from "./ContextMenu";
import { ThemeToggle } from "../ThemeToggle";
import type { FileEntry } from "../../types";

export function Sidebar() {
  const libraryTree = useFileStore((s) => s.libraryTree);
  const openedFolderTrees = useFileStore((s) => s.openedFolderTrees);
  const loadFolder = useFileStore((s) => s.loadFolder);
  const removeFolder = useFileStore((s) => s.removeFolder);
  const loadLibrary = useFileStore((s) => s.loadLibrary);
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.update);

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
      {/* Header */}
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

      {/* Tree sections */}
      <div className="flex-1 overflow-y-auto px-1">
        {/* Library */}
        {settings.library_path && (
          <div className="mb-3">
            <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Library
            </div>
            <FileTree
              entries={libraryTree}
              label="Library"
              onContextMenu={handleContextMenu}
            />
          </div>
        )}

        {/* Opened folders */}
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
            <FileTree
              entries={tree}
              label={path}
              onContextMenu={handleContextMenu}
            />
          </div>
        ))}
      </div>

      {/* Bottom actions */}
      <div className="border-t border-[var(--border-color)] p-2 space-y-0.5">
        <button
          onClick={handleOpenFolder}
          className="flex w-full items-center gap-2 px-2 py-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs"
        >
          <FolderOpen size={14} />
          Open Folder...
        </button>
        <ThemeToggle />
      </div>

      {/* Context menu */}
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
    </>
  );
}
```

- [ ] **Step 5: Wire Sidebar into App.tsx**

Update `src/App.tsx` — replace the sidebar placeholder section (the `<aside>` block) with:

```tsx
import { Sidebar } from "./components/Sidebar";

// Inside the JSX, replace the <aside> block:
{sidebarVisible && (
  <aside
    className="flex flex-col border-r border-[var(--border-color)] bg-[var(--bg-sidebar)] no-select shrink-0"
    style={{ width: settings.sidebar_width }}
  >
    <Sidebar />
  </aside>
)}
```

- [ ] **Step 6: Verify sidebar works**

```bash
npm run tauri dev
```

Expected: Sidebar renders with "Explorer" header, Library section (empty if no library path set), "Open Folder..." button, and theme toggle. Clicking "Open Folder..." opens a native folder picker. Selecting a folder loads its .md files into the sidebar tree. Clicking a .md file opens it (shows filename in editor area). Right-click shows context menu.

- [ ] **Step 7: Commit**

```bash
git add src/components/Sidebar/ src/components/ThemeToggle.tsx src/App.tsx
git commit -m "feat: add sidebar with file tree, context menu, and folder management

Recursive file tree with expand/collapse, right-click context menu
(new file, new folder, rename, delete to trash), open external folders,
Lucide icons throughout, theme toggle."
```

---

## Task 8: Frontend — Editor Component (CodeMirror 6)

**Files:**
- Create: `src/components/Editor/index.tsx`, `src/components/Editor/useAutoSave.ts`
- Modify: `src/App.tsx` (wire in Editor)

- [ ] **Step 1: Create auto-save hook**

Create `src/components/Editor/useAutoSave.ts`:

```typescript
import { useEffect, useRef } from "react";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";

export function useAutoSave() {
  const isDirty = useFileStore((s) => s.isDirty);
  const saveActiveFile = useFileStore((s) => s.saveActiveFile);
  const autoSave = useSettingsStore((s) => s.settings.auto_save);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!autoSave || !isDirty) return;

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      saveActiveFile();
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isDirty, autoSave, saveActiveFile]);
}
```

- [ ] **Step 2: Create Editor component**

Create `src/components/Editor/index.tsx`:

```tsx
import { useCallback, useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { languages } from "@codemirror/language-data";
import { search } from "@codemirror/search";
import { EditorView } from "@codemirror/view";
import { useFileStore } from "../../stores/fileStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { useAutoSave } from "./useAutoSave";

export function Editor() {
  const activeFileContent = useFileStore((s) => s.activeFileContent);
  const setContent = useFileStore((s) => s.setContent);
  const fontSize = useSettingsStore((s) => s.settings.font_size);
  const theme = useSettingsStore((s) => s.settings.theme);

  useAutoSave();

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
          // Markdown styling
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
```

- [ ] **Step 3: Wire Editor into App.tsx**

Update `src/App.tsx` — replace the editor placeholder in the `activeFilePath` branch:

```tsx
import { Editor } from "./components/Editor";

// Replace the editor placeholder section:
{activeFilePath ? (
  <div className="mx-auto py-8 px-12" style={{ maxWidth: editorMaxWidth }}>
    <div className="text-xs text-[var(--text-muted)] mb-4 flex items-center gap-2">
      <span>{activeFilePath.split("/").pop()}</span>
      {isDirty && <span className="w-2 h-2 rounded-full bg-[var(--accent)]" title="Unsaved changes" />}
    </div>
    <Editor />
  </div>
) : (
  /* ... empty state stays the same ... */
)}
```

- [ ] **Step 4: Verify editor works**

```bash
npm run tauri dev
```

Expected: Open a folder with .md files, click one — CodeMirror editor loads with markdown syntax highlighting. Typing triggers auto-save after 1 second (dirty dot appears then disappears). Ctrl+F opens search panel. Fenced code blocks have syntax highlighting.

- [ ] **Step 5: Commit**

```bash
git add src/components/Editor/ src/App.tsx
git commit -m "feat: add CodeMirror 6 markdown editor with auto-save

Markdown syntax highlighting, fenced code block language support,
debounced auto-save (1s), Ctrl+F search, custom dark/light theming,
line wrapping, dirty state indicator."
```

---

## Task 9: Frontend — Mermaid Diagram Rendering

**Files:**
- Create: `src/components/Editor/MermaidWidget.ts`
- Modify: `src/components/Editor/index.tsx` (add mermaid extension)

- [ ] **Step 1: Create MermaidWidget CodeMirror extension**

Create `src/components/Editor/MermaidWidget.ts`:

```typescript
import {
  EditorView,
  Decoration,
  DecorationSet,
  ViewPlugin,
  ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import { syntaxTree } from "@codemirror/language";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: false,
  theme: "dark",
  securityLevel: "loose",
});

let mermaidIdCounter = 0;

class MermaidWidget extends WidgetType {
  private source: string;

  constructor(source: string) {
    super();
    this.source = source;
  }

  eq(other: MermaidWidget) {
    return this.source === other.source;
  }

  toDOM() {
    const container = document.createElement("div");
    container.className = "cm-mermaid-widget";
    container.style.cssText =
      "padding: 16px; margin: 8px 0; border-radius: 8px; background: var(--code-bg); border: 1px solid var(--border-color); cursor: pointer;";
    container.title = "Click to edit source";

    const id = `mermaid-${mermaidIdCounter++}`;

    mermaid
      .render(id, this.source)
      .then(({ svg }) => {
        container.innerHTML = svg;
        const svgEl = container.querySelector("svg");
        if (svgEl) {
          svgEl.style.maxWidth = "100%";
          svgEl.style.height = "auto";
        }
      })
      .catch(() => {
        container.textContent = "⚠ Invalid mermaid diagram";
        container.style.color = "var(--text-muted)";
        container.style.fontStyle = "italic";
      });

    return container;
  }
}

function findMermaidBlocks(view: EditorView): DecorationSet {
  const decorations: { from: number; to: number; decoration: Decoration }[] = [];
  const doc = view.state.doc;
  const text = doc.toString();

  // Find ```mermaid ... ``` blocks via regex
  const regex = /^```mermaid\s*\n([\s\S]*?)^```\s*$/gm;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const from = match.index;
    const to = from + match[0].length;
    const source = match[1].trim();

    if (source) {
      // Check if cursor is inside this block
      const sel = view.state.selection.main;
      const cursorInside = sel.from >= from && sel.to <= to;

      if (!cursorInside) {
        decorations.push({
          from,
          to,
          decoration: Decoration.replace({
            widget: new MermaidWidget(source),
            block: true,
          }),
        });
      }
    }
  }

  return Decoration.set(
    decorations.map((d) => d.decoration.range(d.from, d.to)),
    true
  );
}

export const mermaidPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;

    constructor(view: EditorView) {
      this.decorations = findMermaidBlocks(view);
    }

    update(update: ViewUpdate) {
      if (update.docChanged || update.selectionSet) {
        this.decorations = findMermaidBlocks(update.view);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  }
);

export function updateMermaidTheme(isDark: boolean) {
  mermaid.initialize({
    startOnLoad: false,
    theme: isDark ? "dark" : "default",
    securityLevel: "loose",
  });
}
```

- [ ] **Step 2: Add mermaid extension to Editor**

Update `src/components/Editor/index.tsx` — add to imports and extensions:

```tsx
import { mermaidPlugin, updateMermaidTheme } from "./MermaidWidget";

// Inside the component, add a theme sync effect:
useEffect(() => {
  updateMermaidTheme(theme === "dark");
}, [theme]);

// Update extensions to include mermaidPlugin:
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
```

- [ ] **Step 3: Verify mermaid rendering**

```bash
npm run tauri dev
```

Create or open a .md file containing:

````markdown
```mermaid
graph TD
    A[Client] --> B[API]
    B --> C[Database]
```
````

Expected: When cursor is outside the mermaid block, it renders as a diagram. Clicking into the block shows the source code for editing. Moving cursor away re-renders the diagram.

- [ ] **Step 4: Commit**

```bash
git add src/components/Editor/MermaidWidget.ts src/components/Editor/index.tsx
git commit -m "feat: add inline mermaid diagram rendering

Renders mermaid code blocks as diagrams when cursor is outside.
Click to edit source. Theme-aware (dark/light). Graceful error handling."
```

---

## Task 10: Frontend — Cross-File Search Panel

**Files:**
- Create: `src/components/Search/index.tsx`, `src/components/Search/SearchResult.tsx`
- Modify: `src/App.tsx` (wire in Search panel)

- [ ] **Step 1: Create SearchResult component**

Create `src/components/Search/SearchResult.tsx`:

```tsx
import { File } from "lucide-react";
import type { SearchResult as SearchResultType } from "../../types";
import { useFileStore } from "../../stores/fileStore";

interface Props {
  result: SearchResultType;
  query: string;
}

export function SearchResultItem({ result, query }: Props) {
  const openFile = useFileStore((s) => s.openFile);

  return (
    <div className="mb-3">
      <button
        onClick={() => openFile(result.file_path)}
        className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline mb-1"
      >
        <File size={12} />
        {result.file_name}
      </button>
      <div className="space-y-0.5">
        {result.matches.slice(0, 5).map((match, i) => (
          <button
            key={i}
            onClick={() => openFile(result.file_path)}
            className="flex w-full items-start gap-2 text-xs py-0.5 px-2 rounded hover:bg-[var(--bg-hover)] text-left transition-colors"
          >
            <span className="text-[var(--text-muted)] shrink-0 w-8 text-right">
              {match.line_number}
            </span>
            <span className="text-[var(--text-secondary)] truncate">
              {match.line_content.substring(0, match.match_start)}
              <mark className="bg-yellow-500/30 text-[var(--text-primary)] rounded-sm px-0.5">
                {match.line_content.substring(match.match_start, match.match_end)}
              </mark>
              {match.line_content.substring(match.match_end)}
            </span>
          </button>
        ))}
        {result.matches.length > 5 && (
          <p className="text-[10px] text-[var(--text-muted)] px-2">
            +{result.matches.length - 5} more matches
          </p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create Search panel**

Create `src/components/Search/index.tsx`:

```tsx
import { useEffect, useRef, useCallback } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import { useSearchStore } from "../../stores/searchStore";
import { useSettingsStore } from "../../stores/settingsStore";
import { SearchResultItem } from "./SearchResult";

export function SearchPanel() {
  const { query, results, isSearching, isVisible, setQuery, search, close } = useSearchStore();
  const settings = useSettingsStore((s) => s.settings);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isVisible) {
      inputRef.current?.focus();
    }
  }, [isVisible]);

  const getAllPaths = useCallback(() => {
    const paths: string[] = [];
    if (settings.library_path) paths.push(settings.library_path);
    paths.push(...settings.opened_folders);
    return paths;
  }, [settings.library_path, settings.opened_folders]);

  function handleChange(value: string) {
    setQuery(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      search(getAllPaths());
    }, 300);
  }

  if (!isVisible) return null;

  return (
    <div className="border-t border-[var(--border-color)] bg-[var(--bg-secondary)]" style={{ maxHeight: "40vh", overflow: "auto" }}>
      {/* Search input */}
      <div className="flex items-center gap-2 p-3 border-b border-[var(--border-color)]">
        <SearchIcon size={14} className="text-[var(--text-muted)] shrink-0" />
        <input
          ref={inputRef}
          type="text"
          placeholder="Search across all files..."
          value={query}
          onChange={(e) => handleChange(e.target.value)}
          className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
        />
        <button
          onClick={close}
          className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
        >
          <X size={14} />
        </button>
      </div>

      {/* Results */}
      <div className="p-3">
        {isSearching && (
          <p className="text-xs text-[var(--text-muted)]">Searching...</p>
        )}
        {!isSearching && query && results.length === 0 && (
          <p className="text-xs text-[var(--text-muted)]">No results found</p>
        )}
        {results.map((result) => (
          <SearchResultItem key={result.file_path} result={result} query={query} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire Search into App.tsx**

Update `src/App.tsx` — add the search panel below the editor area inside `<main>`:

```tsx
import { SearchPanel } from "./components/Search";

// In the JSX, inside <main>, after the editor/empty-state div:
<main className="flex-1 flex flex-col overflow-hidden">
  <div className="flex-1 overflow-auto">
    {activeFilePath ? (
      <div className="mx-auto py-8 px-12" style={{ maxWidth: editorMaxWidth }}>
        {/* ... filename + editor ... */}
      </div>
    ) : (
      /* ... empty state ... */
    )}
  </div>
  <SearchPanel />
</main>
```

- [ ] **Step 4: Verify search works**

```bash
npm run tauri dev
```

Expected: Ctrl+Shift+F opens search panel at the bottom. Typing a query searches all .md files across library and opened folders. Results show with highlighted matches. Clicking a result opens the file.

- [ ] **Step 5: Commit**

```bash
git add src/components/Search/ src/App.tsx
git commit -m "feat: add cross-file search panel

Ctrl+Shift+F opens search. Debounced queries (300ms) across all
markdown files. Results grouped by file with highlighted matches
and line numbers. Click to open file."
```

---

## Task 11: Frontend — Settings Dialog

**Files:**
- Create: `src/components/Settings/index.tsx`
- Modify: `src/components/Sidebar/index.tsx` (add settings button handler)

- [ ] **Step 1: Create Settings modal**

Create `src/components/Settings/index.tsx`:

```tsx
import { useEffect, useRef, useState } from "react";
import { X, FolderOpen } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useSettingsStore } from "../../stores/settingsStore";
import { useFileStore } from "../../stores/fileStore";

interface Props {
  onClose: () => void;
}

export function SettingsDialog({ onClose }: Props) {
  const { settings, update } = useSettingsStore();
  const loadLibrary = useFileStore((s) => s.loadLibrary);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [libraryPath, setLibraryPath] = useState(settings.library_path);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function handleClickOutside(e: MouseEvent) {
      if (dialogRef.current && !dialogRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [onClose]);

  async function handlePickLibrary() {
    const selected = await open({ directory: true, multiple: false });
    if (selected && typeof selected === "string") {
      setLibraryPath(selected);
      await update({ library_path: selected });
      await loadLibrary(selected);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div
        ref={dialogRef}
        className="w-full max-w-md rounded-lg border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-color)] p-4">
          <h2 className="text-sm font-medium">Settings</h2>
          <button
            onClick={onClose}
            className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-5">
          {/* Library path */}
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Library Path
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={libraryPath}
                readOnly
                className="flex-1 rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
              />
              <button
                onClick={handlePickLibrary}
                className="p-2 rounded border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
              >
                <FolderOpen size={14} />
              </button>
            </div>
          </div>

          {/* Font size */}
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Font Size: {settings.font_size}px
            </label>
            <input
              type="range"
              min={12}
              max={24}
              value={settings.font_size}
              onChange={(e) => update({ font_size: Number(e.target.value) })}
              className="w-full"
            />
          </div>

          {/* Editor width */}
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
              Editor Width
            </label>
            <div className="flex gap-2">
              {(["narrow", "medium", "wide"] as const).map((w) => (
                <button
                  key={w}
                  onClick={() => update({ editor_width: w })}
                  className={`flex-1 rounded border px-3 py-1.5 text-xs capitalize transition-colors ${
                    settings.editor_width === w
                      ? "border-[var(--accent)] bg-[var(--bg-active)] text-[var(--accent)]"
                      : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          {/* Auto-save */}
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--text-muted)]">
              Auto-save
            </label>
            <button
              onClick={() => update({ auto_save: !settings.auto_save })}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                settings.auto_save ? "bg-[var(--accent)]" : "bg-[var(--bg-hover)]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  settings.auto_save ? "translate-x-4.5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* Theme */}
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--text-muted)]">
              Theme
            </label>
            <div className="flex gap-2">
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => update({ theme: t })}
                  className={`rounded border px-3 py-1 text-xs capitalize transition-colors ${
                    settings.theme === t
                      ? "border-[var(--accent)] bg-[var(--bg-active)] text-[var(--accent)]"
                      : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Add settings button to Sidebar**

Update `src/components/Sidebar/index.tsx` — add state and Settings import:

```tsx
import { SettingsDialog } from "../Settings";

// Inside the Sidebar component, add state:
const [showSettings, setShowSettings] = useState(false);

// In the bottom actions section, add a Settings button after ThemeToggle:
<button
  onClick={() => setShowSettings(true)}
  className="flex w-full items-center gap-2 px-2 py-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors text-xs"
>
  <Settings size={14} />
  Settings
</button>

{/* Add at the end, before the closing fragment */}
{showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
```

- [ ] **Step 3: Verify settings dialog**

```bash
npm run tauri dev
```

Expected: Clicking "Settings" in sidebar bottom opens a modal. Can change library path (folder picker), font size (slider), editor width, auto-save toggle, theme. Changes persist after closing and reopening the app. Escape or clicking outside closes the modal.

- [ ] **Step 4: Commit**

```bash
git add src/components/Settings/ src/components/Sidebar/index.tsx
git commit -m "feat: add settings dialog

Modal with library path picker, font size slider, editor width toggle,
auto-save switch, theme selector. All changes persist to disk."
```

---

## Task 12: Integration — File Watcher & First Launch

**Files:**
- Create: `src/hooks/useFileWatcher.ts`
- Modify: `src/App.tsx` (add watcher, first launch flow)

- [ ] **Step 1: Create file watcher hook**

Create `src/hooks/useFileWatcher.ts`:

```typescript
import { useEffect, useRef } from "react";
import { watch } from "@tauri-apps/plugin-fs";
import { useFileStore } from "../stores/fileStore";
import { useSettingsStore } from "../stores/settingsStore";

export function useFileWatcher() {
  const settings = useSettingsStore((s) => s.settings);
  const loaded = useSettingsStore((s) => s.loaded);
  const refreshTree = useFileStore((s) => s.refreshTree);
  const activeFilePath = useFileStore((s) => s.activeFilePath);
  const openFile = useFileStore((s) => s.openFile);
  const isDirty = useFileStore((s) => s.isDirty);
  const unwatchersRef = useRef<Array<() => void>>([]);

  useEffect(() => {
    if (!loaded) return;

    const paths: string[] = [];
    if (settings.library_path) paths.push(settings.library_path);
    paths.push(...settings.opened_folders);

    // Clean up previous watchers
    unwatchersRef.current.forEach((unwatch) => unwatch());
    unwatchersRef.current = [];

    for (const path of paths) {
      watch(
        path,
        (event) => {
          // Refresh the tree for any change
          refreshTree(path);

          // If the active file was modified externally, reload it
          if (
            activeFilePath &&
            !isDirty &&
            typeof event.type === "object" &&
            "modify" in event.type
          ) {
            const changedPaths = Array.isArray(event.paths)
              ? event.paths.map((p: string) => p)
              : [];
            if (changedPaths.includes(activeFilePath)) {
              openFile(activeFilePath);
            }
          }
        },
        { recursive: true, delayMs: 500 }
      ).then((unwatch) => {
        unwatchersRef.current.push(unwatch);
      }).catch((err) => {
        console.error(`Failed to watch ${path}:`, err);
      });
    }

    return () => {
      unwatchersRef.current.forEach((unwatch) => unwatch());
      unwatchersRef.current = [];
    };
  }, [loaded, settings.library_path, settings.opened_folders, refreshTree, activeFilePath, openFile, isDirty]);
}
```

- [ ] **Step 2: Add first launch flow and watcher to App.tsx**

Update `src/App.tsx` — add the file watcher and a first-launch library picker:

```tsx
import { useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { useFileWatcher } from "./hooks/useFileWatcher";
import { createDirectory } from "./lib/tauri";

// Inside the App component, add:
useFileWatcher();
const updateSettings = useSettingsStore((s) => s.update);
const [showFirstLaunch, setShowFirstLaunch] = useState(false);

// After settings load, check for first launch:
useEffect(() => {
  if (loaded && !settings.library_path) {
    setShowFirstLaunch(true);
  }
}, [loaded, settings.library_path]);

// Add first launch dialog before the main layout return:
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
```

- [ ] **Step 3: Verify complete integration**

```bash
npm run tauri dev
```

Expected:
1. First launch shows welcome screen with library picker
2. After choosing a library, sidebar populates with .md files
3. Editing externally (e.g. `echo "# test" > file.md`) triggers tree refresh
4. If active file changes externally and has no unsaved edits, it reloads
5. All features work together: sidebar, editor, mermaid, search, settings, theme toggle

- [ ] **Step 4: Commit**

```bash
git add src/hooks/useFileWatcher.ts src/App.tsx
git commit -m "feat: add file watcher and first-launch library setup

Watches library and opened folders for external changes, auto-refreshes
sidebar tree, reloads active file if modified externally. First launch
prompts for library folder selection."
```

---

## Task 13: Final Polish — Window Config & .gitignore

**Files:**
- Modify: `src-tauri/tauri.conf.json` (window settings)
- Modify: `.gitignore` (add node_modules, dist, target)

- [ ] **Step 1: Configure Tauri window**

Update `src-tauri/tauri.conf.json` — set the window properties:

```json
{
  "app": {
    "windows": [
      {
        "title": "minimalist-markdown",
        "width": 1200,
        "height": 800,
        "minWidth": 600,
        "minHeight": 400,
        "resizable": true,
        "decorations": true,
        "center": true
      }
    ]
  }
}
```

- [ ] **Step 2: Update .gitignore**

Append to `.gitignore`:

```
node_modules/
dist/
src-tauri/target/
.superpowers/
```

- [ ] **Step 3: Run full build to verify everything compiles**

```bash
npm run tauri build
```

Expected: Build completes. Binary produced in `src-tauri/target/release/bundle/`.

- [ ] **Step 4: Commit**

```bash
git add .gitignore src-tauri/tauri.conf.json
git commit -m "chore: configure window size and update gitignore

Window: 1200x800 default, 600x400 min, centered on launch.
Gitignore: node_modules, dist, target, superpowers."
```

---

## Spec Coverage Check

| Spec Requirement | Task |
|-----------------|------|
| Tauri v2 + React 19 + TypeScript | Task 1 |
| Settings persistence (JSON) | Task 2 |
| File operations (scan, read, write, create, delete, rename) | Task 3 |
| Cross-file search | Task 4 |
| Zustand stores | Task 5 |
| App layout (sidebar + editor) | Task 6 |
| Sidebar file tree, context menu, open folder | Task 7 |
| CodeMirror 6 WYSIWYG editor with auto-save | Task 8 |
| Mermaid diagram rendering | Task 9 |
| Cross-file search panel UI | Task 10 |
| Settings dialog | Task 11 |
| File watcher, first launch | Task 12 |
| Window config, build | Task 13 |
| Lucide icons (no emojis) | Task 7 (all components use lucide-react) |
| Dark/light theme toggle | Task 5, 6 |
| Keyboard shortcuts | Task 6 |
| Tailwind CSS | Task 1 |
