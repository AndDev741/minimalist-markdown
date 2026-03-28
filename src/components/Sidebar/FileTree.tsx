import type { FileEntry } from "../../types";
import { FileTreeItem } from "./FileTreeItem";

interface Props {
  entries: FileEntry[];
  label: string;
  onContextMenu: (e: React.MouseEvent, entry: FileEntry) => void;
}

export function FileTree({ entries, label: _label, onContextMenu }: Props) {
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
