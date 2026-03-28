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

    unwatchersRef.current.forEach((unwatch) => unwatch());
    unwatchersRef.current = [];

    for (const path of paths) {
      watch(
        path,
        (event) => {
          refreshTree(path);
          if (activeFilePath && !isDirty && typeof event.type === "object" && "modify" in event.type) {
            const changedPaths = Array.isArray(event.paths) ? event.paths.map((p: string) => p) : [];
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
