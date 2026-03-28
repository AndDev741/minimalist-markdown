import { File } from "lucide-react";
import type { SearchResult as SearchResultType } from "../../types";
import { useFileStore } from "../../stores/fileStore";

interface Props {
  result: SearchResultType;
  query: string;
}

export function SearchResultItem({ result, query: _query }: Props) {
  const openFile = useFileStore((s) => s.openFile);

  return (
    <div className="mb-3">
      <button
        onClick={() => openFile(result.file_path)}
        className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline mb-1"
      >
        <File size={12} />
        {result.file_name}
      </button>
      <div className="space-y-0.5">
        {result.matches.slice(0, 5).map((match, i) => (
          <button
            key={i}
            onClick={() => openFile(result.file_path)}
            className="flex w-full items-start gap-2 text-xs py-0.5 px-2 rounded hover:bg-[var(--bg-hover)] text-left transition-colors"
          >
            <span className="text-[var(--text-muted)] shrink-0 w-8 text-right">
              {match.line_number}
            </span>
            <span className="text-[var(--text-secondary)] truncate">
              {match.line_content.substring(0, match.match_start)}
              <mark className="bg-yellow-500/30 text-[var(--text-primary)] rounded-sm px-0.5">
                {match.line_content.substring(match.match_start, match.match_end)}
              </mark>
              {match.line_content.substring(match.match_end)}
            </span>
          </button>
        ))}
        {result.matches.length > 5 && (
          <p className="text-[10px] text-[var(--text-muted)] px-2">
            +{result.matches.length - 5} more matches
          </p>
        )}
      </div>
    </div>
  );
}
