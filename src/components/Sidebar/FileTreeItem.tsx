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
