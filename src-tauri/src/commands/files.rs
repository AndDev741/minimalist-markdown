use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub children: Option<Vec<FileEntry>>,
}

fn build_tree(dir: &Path) -> Result<Vec<FileEntry>, String> {
    let mut entries: Vec<FileEntry> = Vec::new();

    let read_dir = fs::read_dir(dir)
        .map_err(|e| format!("Failed to read directory {}: {}", dir.display(), e))?;

    for entry in read_dir {
        let entry = entry.map_err(|e| format!("Failed to read entry: {}", e))?;
        let path = entry.path();
        let name = entry.file_name().to_string_lossy().to_string();

        if name.starts_with('.') {
            continue;
        }

        if path.is_dir() {
            let children = build_tree(&path)?;
            if !children.is_empty() {
                entries.push(FileEntry {
                    name,
                    path: path.to_string_lossy().to_string(),
                    is_dir: true,
                    children: Some(children),
                });
            }
        } else if path.extension().map_or(false, |ext| ext == "md") {
            entries.push(FileEntry {
                name,
                path: path.to_string_lossy().to_string(),
                is_dir: false,
                children: None,
            });
        }
    }

    entries.sort_by(|a, b| {
        b.is_dir.cmp(&a.is_dir).then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });

    Ok(entries)
}

#[tauri::command]
pub fn scan_directory(path: String) -> Result<Vec<FileEntry>, String> {
    let dir = Path::new(&path);
    if !dir.exists() {
        return Err(format!("Directory does not exist: {}", path));
    }
    if !dir.is_dir() {
        return Err(format!("Path is not a directory: {}", path));
    }
    build_tree(dir)
}

#[tauri::command]
pub fn read_file(path: String) -> Result<String, String> {
    fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read file {}: {}", path, e))
}

#[tauri::command]
pub fn write_file(path: String, content: String) -> Result<(), String> {
    fs::write(&path, &content)
        .map_err(|e| format!("Failed to write file {}: {}", path, e))
}

#[tauri::command]
pub fn create_file(path: String) -> Result<(), String> {
    let file_path = Path::new(&path);
    if file_path.exists() {
        return Err(format!("File already exists: {}", path));
    }
    if let Some(parent) = file_path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create parent dirs: {}", e))?;
    }
    fs::write(&path, "")
        .map_err(|e| format!("Failed to create file: {}", e))
}

#[tauri::command]
pub fn delete_file(path: String) -> Result<(), String> {
    trash::delete(&path)
        .map_err(|e| format!("Failed to move to trash: {}", e))
}

#[tauri::command]
pub fn create_directory(path: String) -> Result<(), String> {
    fs::create_dir_all(&path)
        .map_err(|e| format!("Failed to create directory: {}", e))
}

#[tauri::command]
pub fn rename_entry(old_path: String, new_path: String) -> Result<(), String> {
    fs::rename(&old_path, &new_path)
        .map_err(|e| format!("Failed to rename {} to {}: {}", old_path, new_path, e))
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn test_scan_directory_finds_md_files() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();
        fs::write(root.join("readme.md"), "# Hello").unwrap();
        fs::write(root.join("notes.md"), "# Notes").unwrap();
        fs::write(root.join("image.png"), "binary").unwrap();
        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert_eq!(entries.len(), 2);
        assert!(entries.iter().all(|e| e.name.ends_with(".md")));
    }

    #[test]
    fn test_scan_directory_nested() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();
        let sub = root.join("subdir");
        fs::create_dir(&sub).unwrap();
        fs::write(sub.join("doc.md"), "# Doc").unwrap();
        fs::write(root.join("root.md"), "# Root").unwrap();
        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert_eq!(entries.len(), 2);
        let dir_entry = entries.iter().find(|e| e.is_dir).unwrap();
        assert_eq!(dir_entry.name, "subdir");
        assert_eq!(dir_entry.children.as_ref().unwrap().len(), 1);
    }

    #[test]
    fn test_scan_skips_hidden_files() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();
        fs::write(root.join(".hidden.md"), "# Hidden").unwrap();
        fs::write(root.join("visible.md"), "# Visible").unwrap();
        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert_eq!(entries.len(), 1);
        assert_eq!(entries[0].name, "visible.md");
    }

    #[test]
    fn test_scan_dirs_first_then_alpha() {
        let tmp = tempdir().unwrap();
        let root = tmp.path();
        let sub = root.join("beta");
        fs::create_dir(&sub).unwrap();
        fs::write(sub.join("doc.md"), "").unwrap();
        fs::write(root.join("alpha.md"), "").unwrap();
        fs::write(root.join("zeta.md"), "").unwrap();
        let entries = scan_directory(root.to_string_lossy().to_string()).unwrap();
        assert!(entries[0].is_dir);
        assert_eq!(entries[0].name, "beta");
        assert_eq!(entries[1].name, "alpha.md");
        assert_eq!(entries[2].name, "zeta.md");
    }

    #[test]
    fn test_read_write_file() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("test.md").to_string_lossy().to_string();
        write_file(path.clone(), "# Hello".to_string()).unwrap();
        let content = read_file(path).unwrap();
        assert_eq!(content, "# Hello");
    }

    #[test]
    fn test_create_file() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("new.md").to_string_lossy().to_string();
        create_file(path.clone()).unwrap();
        assert!(Path::new(&path).exists());
        assert_eq!(fs::read_to_string(&path).unwrap(), "");
    }

    #[test]
    fn test_create_file_already_exists() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("exists.md").to_string_lossy().to_string();
        fs::write(&path, "content").unwrap();
        let result = create_file(path);
        assert!(result.is_err());
    }

    #[test]
    fn test_create_directory() {
        let tmp = tempdir().unwrap();
        let path = tmp.path().join("new_dir").to_string_lossy().to_string();
        create_directory(path.clone()).unwrap();
        assert!(Path::new(&path).is_dir());
    }

    #[test]
    fn test_rename_entry() {
        let tmp = tempdir().unwrap();
        let old = tmp.path().join("old.md").to_string_lossy().to_string();
        let new = tmp.path().join("new.md").to_string_lossy().to_string();
        fs::write(&old, "content").unwrap();
        rename_entry(old.clone(), new.clone()).unwrap();
        assert!(!Path::new(&old).exists());
        assert!(Path::new(&new).exists());
        assert_eq!(fs::read_to_string(&new).unwrap(), "content");
    }
}
