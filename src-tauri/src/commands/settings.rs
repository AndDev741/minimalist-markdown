use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Settings {
    pub theme: String,
    pub library_path: String,
    pub font_size: u32,
    pub auto_save: bool,
    pub editor_width: String,
    pub opened_folders: Vec<String>,
    pub sidebar_width: u32,
}

impl Default for Settings {
    fn default() -> Self {
        let library_path = dirs::document_dir()
            .unwrap_or_else(|| dirs::home_dir().unwrap_or_default())
            .join("minimalist-markdown")
            .to_string_lossy()
            .to_string();

        Settings {
            theme: "dark".to_string(),
            library_path,
            font_size: 16,
            auto_save: true,
            editor_width: "medium".to_string(),
            opened_folders: vec![],
            sidebar_width: 240,
        }
    }
}

fn get_settings_path() -> PathBuf {
    let config_dir = dirs::config_dir()
        .unwrap_or_else(|| dirs::home_dir().unwrap_or_default())
        .join("minimalist-markdown");
    config_dir.join("settings.json")
}

#[tauri::command]
pub fn load_settings() -> Result<Settings, String> {
    let path = get_settings_path();
    if !path.exists() {
        let settings = Settings::default();
        save_settings(settings.clone())?;
        return Ok(settings);
    }
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read settings: {}", e))?;
    let settings: Settings = serde_json::from_str(&content)
        .map_err(|e| format!("Failed to parse settings: {}", e))?;
    Ok(settings)
}

#[tauri::command]
pub fn save_settings(settings: Settings) -> Result<(), String> {
    let path = get_settings_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create config dir: {}", e))?;
    }
    let content = serde_json::to_string_pretty(&settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;
    fs::write(&path, content)
        .map_err(|e| format!("Failed to write settings: {}", e))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;
    use std::sync::Mutex;

    static ENV_MUTEX: Mutex<()> = Mutex::new(());

    fn with_temp_config<F: FnOnce()>(f: F) {
        let _lock = ENV_MUTEX.lock().unwrap();
        let tmp = tempfile::tempdir().unwrap();
        env::set_var("XDG_CONFIG_HOME", tmp.path());
        f();
    }

    #[test]
    fn test_default_settings() {
        let settings = Settings::default();
        assert_eq!(settings.theme, "dark");
        assert_eq!(settings.font_size, 16);
        assert!(settings.auto_save);
        assert_eq!(settings.editor_width, "medium");
        assert_eq!(settings.sidebar_width, 240);
        assert!(settings.opened_folders.is_empty());
    }

    #[test]
    fn test_save_and_load_settings() {
        with_temp_config(|| {
            let mut settings = Settings::default();
            settings.theme = "light".to_string();
            settings.font_size = 20;

            save_settings(settings.clone()).unwrap();
            let loaded = load_settings().unwrap();

            assert_eq!(loaded.theme, "light");
            assert_eq!(loaded.font_size, 20);
        });
    }

    #[test]
    fn test_load_creates_default_when_missing() {
        with_temp_config(|| {
            let settings = load_settings().unwrap();
            assert_eq!(settings.theme, "dark");
            // File should now exist
            assert!(get_settings_path().exists());
        });
    }
}
