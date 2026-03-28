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
