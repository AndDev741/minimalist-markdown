use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use walkdir::WalkDir;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SearchMatch {
    pub line_number: usize,
    pub line_content: String,
    pub match_start: usize,
    pub match_end: usize,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SearchResult {
    pub file_path: String,
    pub file_name: String,
    pub matches: Vec<SearchMatch>,
}

#[tauri::command]
pub fn search_files(query: String, paths: Vec<String>) -> Result<Vec<SearchResult>, String> {
    if query.is_empty() {
        return Ok(vec![]);
    }

    let query_lower = query.to_lowercase();
    let mut results: Vec<SearchResult> = Vec::new();

    for base_path in &paths {
        let base = Path::new(base_path);
        if !base.exists() {
            continue;
        }

        for entry in WalkDir::new(base)
            .into_iter()
            .filter_map(|e| e.ok())
            .filter(|e| {
                e.path().extension().map_or(false, |ext| ext == "md")
                    && !e.path()
                        .strip_prefix(base)
                        .unwrap_or(e.path())
                        .components()
                        .any(|c| c.as_os_str().to_string_lossy().starts_with('.'))
            })
        {
            let path = entry.path();
            let content = match fs::read_to_string(path) {
                Ok(c) => c,
                Err(_) => continue,
            };

            let mut matches: Vec<SearchMatch> = Vec::new();

            for (line_idx, line) in content.lines().enumerate() {
                let line_lower = line.to_lowercase();
                let mut search_start = 0;

                while let Some(pos) = line_lower[search_start..].find(&query_lower) {
                    let abs_pos = search_start + pos;
                    matches.push(SearchMatch {
                        line_number: line_idx + 1,
                        line_content: line.to_string(),
                        match_start: abs_pos,
                        match_end: abs_pos + query.len(),
                    });
                    search_start = abs_pos + 1;
                }
            }

            if !matches.is_empty() {
                results.push(SearchResult {
                    file_path: path.to_string_lossy().to_string(),
                    file_name: path.file_name().unwrap_or_default().to_string_lossy().to_string(),
                    matches,
                });
            }
        }
    }

    results.sort_by(|a, b| b.matches.len().cmp(&a.matches.len()));

    Ok(results)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use tempfile::tempdir;

    #[test]
    fn test_search_finds_matches() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();
        fs::write(root.join("doc.md"), "# Hello World\nThis is a test\nHello again").unwrap();
        let results = search_files("Hello".to_string(), vec![root.to_string_lossy().to_string()]).unwrap();
        assert_eq!(results.len(), 1);
        assert_eq!(results[0].matches.len(), 2);
        assert_eq!(results[0].matches[0].line_number, 1);
        assert_eq!(results[0].matches[1].line_number, 3);
    }

    #[test]
    fn test_search_case_insensitive() {
        let tmp = tempdir().unwrap();
        fs::write(tmp.path().join("doc.md"), "Hello HELLO hello").unwrap();
        let results = search_files("hello".to_string(), vec![tmp.path().to_string_lossy().to_string()]).unwrap();
        assert_eq!(results[0].matches.len(), 3);
    }

    #[test]
    fn test_search_multiple_directories() {
        let tmp1 = tempdir().unwrap();
        let tmp2 = tempdir().unwrap();
        fs::write(tmp1.path().join("a.md"), "needle here").unwrap();
        fs::write(tmp2.path().join("b.md"), "needle there").unwrap();
        let results = search_files("needle".to_string(), vec![tmp1.path().to_string_lossy().to_string(), tmp2.path().to_string_lossy().to_string()]).unwrap();
        assert_eq!(results.len(), 2);
    }

    #[test]
    fn test_search_empty_query() {
        let results = search_files("".to_string(), vec!["/tmp".to_string()]).unwrap();
        assert!(results.is_empty());
    }

    #[test]
    fn test_search_no_matches() {
        let tmp = tempdir().unwrap();
        fs::write(tmp.path().join("doc.md"), "nothing relevant here").unwrap();
        let results = search_files("xyz123".to_string(), vec![tmp.path().to_string_lossy().to_string()]).unwrap();
        assert!(results.is_empty());
    }

    #[test]
    fn test_search_skips_non_md() {
        let tmp = tempdir().unwrap();
        fs::write(tmp.path().join("doc.md"), "needle").unwrap();
        fs::write(tmp.path().join("doc.txt"), "needle").unwrap();
        let results = search_files("needle".to_string(), vec![tmp.path().to_string_lossy().to_string()]).unwrap();
        assert_eq!(results.len(), 1);
        assert!(results[0].file_name.ends_with(".md"));
    }
}
