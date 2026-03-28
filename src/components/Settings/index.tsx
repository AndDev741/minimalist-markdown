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
        <div className="flex items-center justify-between border-b border-[var(--border-color)] p-4">
          <h2 className="text-sm font-medium">Settings</h2>
          <button onClick={onClose} className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-5">
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">Library Path</label>
            <div className="flex gap-2">
              <input type="text" value={libraryPath} readOnly className="flex-1 rounded border border-[var(--border-color)] bg-[var(--bg-secondary)] px-3 py-1.5 text-sm text-[var(--text-primary)]" />
              <button onClick={handlePickLibrary} className="p-2 rounded border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--bg-hover)]">
                <FolderOpen size={14} />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">Font Size: {settings.font_size}px</label>
            <input type="range" min={12} max={24} value={settings.font_size} onChange={(e) => update({ font_size: Number(e.target.value) })} className="w-full" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">Editor Width</label>
            <div className="flex gap-2">
              {(["narrow", "medium", "wide"] as const).map((w) => (
                <button key={w} onClick={() => update({ editor_width: w })}
                  className={`flex-1 rounded border px-3 py-1.5 text-xs capitalize transition-colors ${
                    settings.editor_width === w
                      ? "border-[var(--accent)] bg-[var(--bg-active)] text-[var(--accent)]"
                      : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}>{w}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--text-muted)]">Auto-save</label>
            <button onClick={() => update({ auto_save: !settings.auto_save })}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${settings.auto_save ? "bg-[var(--accent)]" : "bg-[var(--bg-hover)]"}`}>
              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${settings.auto_save ? "translate-x-4.5" : "translate-x-0.5"}`} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--text-muted)]">Theme</label>
            <div className="flex gap-2">
              {(["dark", "light"] as const).map((t) => (
                <button key={t} onClick={() => update({ theme: t })}
                  className={`rounded border px-3 py-1 text-xs capitalize transition-colors ${
                    settings.theme === t
                      ? "border-[var(--accent)] bg-[var(--bg-active)] text-[var(--accent)]"
                      : "border-[var(--border-color)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}>{t}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
