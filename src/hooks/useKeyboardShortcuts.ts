import { useEffect } from "react";
import { useFileStore } from "../stores/fileStore";
import { useSearchStore } from "../stores/searchStore";

export function useKeyboardShortcuts() {
  const toggleSidebar = useFileStore((s) => s.toggleSidebar);
  const saveActiveFile = useFileStore((s) => s.saveActiveFile);
  const toggleSearch = useSearchStore((s) => s.toggleVisible);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "s") {
        e.preventDefault();
        saveActiveFile();
      }

      if (e.ctrlKey && e.shiftKey && e.key === "F") {
        e.preventDefault();
        toggleSearch();
      }

      if (e.ctrlKey && e.key === "\\") {
        e.preventDefault();
        toggleSidebar();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebar, saveActiveFile, toggleSearch]);
}
