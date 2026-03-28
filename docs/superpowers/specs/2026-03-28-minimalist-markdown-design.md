# Minimalist Markdown — Design Spec

## Overview

A lightweight desktop markdown editor for Linux, inspired by Typora. Focused on reading and writing markdown files with a clean, distraction-free interface. Built with Tauri v2 (Rust backend) and React 19 (TypeScript frontend).

## Goals

- **Primary use case:** Reading markdown files (especially AI-generated ones), with solid writing support for notes and technical docs
- **Minimalist:** No cloud sync, no plugins, no collaboration, no tabs — just a focused local tool
- **Typora-like:** Live WYSIWYG preview, clean UI, collapsible sidebar for file navigation

## Tech Stack

| Layer | Choice |
|-------|--------|
| Desktop shell | Tauri v2 |
| Frontend | React 19 + TypeScript |
| Bundler | Vite |
| Editor engine | CodeMirror 6 |
| Markdown parser | markdown-it |
| Diagram rendering | mermaid.js |
| Icons | lucide-react |
| Styling | Tailwind CSS |
| State management | Zustand |
| File watching | Tauri notify plugin (`@tauri-apps/plugin-fs`) |

## Architecture

```
┌─────────────────────────────────────────────┐
│                   Tauri Shell                │
│  ┌──────────────┐  ┌──────────────────────┐ │
│  │  Rust Backend │  │   React Frontend     │ │
│  │              │  │                      │ │
│  │  • File I/O  │◄─►│  • Sidebar (tree)    │ │
│  │  • Watch FS  │  │  • Editor (CM6)      │ │
│  │  • Settings  │  │  • Mermaid render    │ │
│  │  • Window    │  │  • Theme toggle      │ │
│  └──────────────┘  └──────────────────────┘ │
└─────────────────────────────────────────────┘
```

### Rust Backend (Tauri Commands)

Thin layer exposing these commands to the frontend:

- **`scan_directory(path) -> FileTree`** — Recursively lists `.md` files in a directory, returns a tree structure
- **`read_file(path) -> String`** — Reads file content
- **`write_file(path, content)`** — Writes content to disk
- **`create_file(path)`** — Creates a new `.md` file
- **`delete_file(path)`** — Moves file to system trash
- **`create_directory(path)`** — Creates a new folder
- **`rename_entry(old_path, new_path)`** — Renames a file or folder
- **`load_settings() -> Settings`** — Reads settings from JSON config
- **`save_settings(settings)`** — Persists settings to JSON config
- **`search_files(query, paths) -> SearchResults`** — Searches file contents across directories

File watcher is set up via Tauri's notify plugin — emits events to the frontend when files change on disk.

### React Frontend

All UI logic and state lives here.

**Components:**

- **`App`** — Root layout: sidebar + editor, manages global keyboard shortcuts
- **`Sidebar`** — File tree with expand/collapse, context menu, "Open Folder" action
- **`Editor`** — CodeMirror 6 wrapper with markdown WYSIWYG extensions
- **`MermaidBlock`** — Detects fenced `mermaid` code blocks, renders diagrams inline, click to toggle back to source
- **`Search`** — Global search panel (Ctrl+Shift+F), shows results grouped by file
- **`Settings`** — Modal dialog for user preferences

**Stores (Zustand):**

- **`fileStore`** — Active file path, file content, file tree, opened folders, library path
- **`settingsStore`** — Theme, font size, auto-save, editor width, sidebar width
- **`searchStore`** — Search query, results, active result index

## Layout

Collapsible sidebar on the left + editor pane on the right.

- Sidebar toggles with **Ctrl+B**
- No top bar, no breadcrumbs — maximally clean
- Editor content is centered with a max-width for readability (configurable: narrow/medium/wide)

### Sidebar Structure

```
┌─────────────────────┐
│ EXPLORER    [+] [📁] │  ← New file, new folder icons
├─────────────────────┤
│ ▼ 📁 My Notes       │  ← Library (managed vault)
│   📄 todo.md         │
│   📄 ideas.md ←active│
│   📄 notes.md        │
│ ▶ 📁 Projects        │
├─────────────────────┤
│ ▶ 📁 ~/projects/api  │  ← Opened external folder
├─────────────────────┤
│ Open Folder...       │  ← Bottom actions
│ Settings             │
└─────────────────────┘
```

(All icons are Lucide SVGs, not emojis. Shown here as emojis for readability.)

## Features

### Editor (CodeMirror 6 WYSIWYG)

- Inline live rendering: headings, bold, italic, links, images render as you type
- Fenced code blocks with syntax highlighting
- Mermaid blocks render as diagrams inline (click to edit source)
- Standard keyboard shortcuts:
  - **Ctrl+B** — Bold (when editor is focused); toggle sidebar (when editor is not focused, or via a dedicated sidebar toggle button)
  - **Ctrl+I** — Italic
  - **Ctrl+K** — Insert link
  - **Ctrl+S** — Force save
  - **Ctrl+N** — New file
  - **Ctrl+F** — Search in document
  - **Ctrl+Shift+F** — Search across files

### File Management

- **Library (vault):** Managed directory set on first launch (default: `~/Documents/minimalist-markdown/`). The app creates and organizes files here.
- **Open Folder:** Opens any arbitrary directory in the sidebar. Opened folders persist across sessions.
- **Auto-save:** Debounced at 1 second after last keystroke. Unsaved state shown with a dot indicator on the filename.
- **New file:** Creates `untitled.md`, prompts for name on first save.
- **Delete:** Moves to system trash, not permanent deletion.
- **Rename:** Inline rename in the sidebar tree.
- **External changes:** File watcher detects changes made outside the app, prompts to reload.

### Search

- **In-document (Ctrl+F):** CodeMirror's built-in search — fast, regex support.
- **Across files (Ctrl+Shift+F):** Panel below editor showing results grouped by file, with line previews. Searches current library + all opened folders.

### Settings

Minimal preferences stored in a JSON config file (`~/.config/minimalist-markdown/settings.json`):

| Setting | Options | Default |
|---------|---------|---------|
| Theme | dark / light | dark |
| Library path | directory path | `~/Documents/minimalist-markdown/` |
| Font size | 12-24px | 16px |
| Auto-save | on / off | on |
| Editor width | narrow (600px) / medium (720px) / wide (900px) | medium |
| Opened folders | list of paths | [] |
| Sidebar width | number (px) | 240px |

### Theming

- Dark and light mode with a toggle (accessible from sidebar bottom or settings)
- CSS variables for all theme colors — easy to maintain
- System theme detection on first launch, manual override persisted

## Project Structure

```
minimalist-markdown/
├── src-tauri/                  # Rust backend
│   ├── src/
│   │   ├── main.rs             # Tauri entry point
│   │   ├── commands/           # Tauri commands
│   │   │   ├── files.rs        # Read, write, delete, scan
│   │   │   ├── settings.rs     # Load/save preferences
│   │   │   └── mod.rs
│   │   └── lib.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
│
├── src/                        # React frontend
│   ├── components/
│   │   ├── Sidebar/
│   │   ├── Editor/
│   │   ├── MermaidBlock/
│   │   ├── Search/
│   │   └── Settings/
│   ├── stores/
│   │   ├── fileStore.ts
│   │   ├── settingsStore.ts
│   │   └── searchStore.ts
│   ├── hooks/
│   ├── styles/
│   ├── App.tsx
│   └── main.tsx
│
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Data Flow

1. **App launch** → Load settings → Open library folder → Scan for `.md` files → Render sidebar tree
2. **Click file** → Tauri reads file content → CodeMirror loads and renders it
3. **Edit file** → React updates CodeMirror state → Debounced (1s) auto-save via Tauri write command
4. **External file change** → Tauri watcher event → Frontend shows "file changed externally" prompt → Reload or keep current
5. **Open folder** → Native folder picker dialog → Tauri scans directory → Added to sidebar → Persisted in settings
6. **Search across files** → Frontend sends query + paths to Tauri → Rust searches file contents → Results returned to frontend panel

## What This App Is NOT

- Not a note-taking platform (no backlinks, no graph view, no wiki features)
- Not collaborative (no real-time editing, no sharing)
- Not cloud-connected (no sync, no accounts)
- Not extensible (no plugin API)
- Not multi-tab (one document at a time, switch via sidebar)
