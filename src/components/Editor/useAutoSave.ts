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
