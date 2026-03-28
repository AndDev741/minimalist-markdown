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
      <div className="p-3">
        {isSearching && <p className="text-xs text-[var(--text-muted)]">Searching...</p>}
        {!isSearching && query && results.length === 0 && <p className="text-xs text-[var(--text-muted)]">No results found</p>}
        {results.map((result) => (
          <SearchResultItem key={result.file_path} result={result} query={query} />
        ))}
      </div>
    </div>
  );
}
