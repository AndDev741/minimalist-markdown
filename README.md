# minimalist-markdown

A lightweight, distraction-free markdown editor for Linux. Inspired by Typora's clean design, built with Tauri v2 and React.

Read, write, and organize your markdown files without the clutter.

## Features

**Preview Mode** -- Fully rendered markdown with proper typography, syntax-highlighted code blocks, mermaid diagrams, and a table of contents sidebar.

**Edit Mode** -- Split view with a source editor on the left and live preview on the right. Synchronized scrolling keeps both panes aligned.

**Sidebar** -- Collapsible file tree with folder management. Open any directory or use a dedicated library folder. Right-click for new file, new folder, rename, and delete (moves to trash).

**Search** -- Cross-file search across all your markdown files. Results show highlighted matches with line numbers.

**Mermaid Diagrams** -- Fenced `mermaid` code blocks render as interactive diagrams in the preview.

**Code Blocks** -- Syntax highlighting for 100+ languages, language labels, and one-click copy buttons.

**Table of Contents** -- Minimap-style heading lines on the right side of the preview. Hover to expand full heading text. Click to smooth scroll.

**Theming** -- Dark and light mode with a single click. Persisted across sessions.

**Settings** -- Library path, font size, editor width (narrow/medium/wide), auto-save toggle, and theme -- all accessible from the sidebar.

## Screenshots

<img width="1918" height="1006" alt="image" src="https://github.com/user-attachments/assets/c78d8933-1429-4644-a542-afbdc7ba92ce" />
<img width="1918" height="1006" alt="image" src="https://github.com/user-attachments/assets/8dbc8bae-d3ba-41aa-987d-1648413f6fb7" />


## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://rustup.rs/) (latest stable)
- Linux system libraries for Tauri v2:

```bash
sudo apt-get install -y libglib2.0-dev libgtk-3-dev libwebkit2gtk-4.1-dev librsvg2-dev libpango1.0-dev libsoup-3.0-dev libjavascriptcoregtk-4.1-dev
```

### Install

```bash
git clone https://github.com/your-username/minimalist-markdown.git
cd minimalist-markdown
npm install
```

### Development

```bash
npm run tauri dev
```

Opens the app in development mode with hot reload.

### Build

```bash
npm run tauri build
```

### Run

Run the binary directly:

```bash
./src-tauri/target/release/minimalist-markdown
```

Or install it system-wide so you can launch it from anywhere:

```bash
sudo cp src-tauri/target/release/minimalist-markdown /usr/local/bin/
minimalist-markdown
```

## First Launch

On first launch, you'll be asked to choose a library folder. This is where the app organizes your markdown files. You can also open any folder from the sidebar at any time.

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+S` | Save current file |
| `Ctrl+Shift+F` | Toggle cross-file search |
| `Ctrl+\` | Toggle sidebar |
| `Ctrl+F` | Search within document (in edit mode) |
| Double-click preview | Switch to edit mode |

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | [Tauri v2](https://v2.tauri.app/) |
| Frontend | [React 19](https://react.dev/) + TypeScript |
| Bundler | [Vite](https://vite.dev/) |
| Editor | [CodeMirror 6](https://codemirror.net/) |
| Markdown rendering | [markdown-it](https://github.com/markdown-it/markdown-it) |
| Syntax highlighting | [highlight.js](https://highlightjs.org/) |
| Diagrams | [mermaid.js](https://mermaid.js.org/) |
| Icons | [Lucide](https://lucide.dev/) |
| Styling | [Tailwind CSS](https://tailwindcss.com/) |
| State management | [Zustand](https://zustand.docs.pmnd.rs/) |

## Project Structure

```
minimalist-markdown/
├── src-tauri/              # Rust backend
│   ├── src/
│   │   ├── commands/       # Tauri commands (files, settings, search)
│   │   ├── lib.rs          # App builder, plugin + command registration
│   │   └── main.rs         # Entry point
│   └── tauri.conf.json     # Window and build config
│
├── src/                    # React frontend
│   ├── components/
│   │   ├── Editor/         # CodeMirror editor, preview, mermaid, TOC, auto-save
│   │   ├── Sidebar/        # File tree, context menu
│   │   ├── Search/         # Cross-file search panel
│   │   ├── Settings/       # Settings dialog
│   │   └── ThemeToggle.tsx
│   ├── stores/             # Zustand stores (files, settings, search)
│   ├── hooks/              # Keyboard shortcuts, file watcher
│   ├── lib/tauri.ts        # Typed wrappers for Tauri invoke calls
│   ├── types.ts            # Shared TypeScript interfaces
│   ├── App.tsx             # Root layout
│   └── index.css           # Theme variables, markdown preview styles
│
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Architecture

```
┌─────────────────────────────────────────────────┐
│                  Tauri v2 Shell                  │
│  ┌──────────────┐    ┌────────────────────────┐ │
│  │ Rust Backend  │    │    React Frontend      │ │
│  │               │    │                        │ │
│  │ - File I/O    │◄──►│ - Sidebar (file tree)  │ │
│  │ - Settings    │    │ - Editor (CodeMirror)  │ │
│  │ - Search      │    │ - Preview (markdown-it)│ │
│  │ - Trash       │    │ - Mermaid diagrams     │ │
│  │ - File watch  │    │ - Theme toggle         │ │
│  └──────────────┘    └────────────────────────┘ │
└─────────────────────────────────────────────────┘
```

The Rust backend is a thin layer handling file system operations, settings persistence, and cross-file search. All UI logic and state lives in the React frontend.

## License

MIT
