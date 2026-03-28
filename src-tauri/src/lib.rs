mod commands;

use commands::{files, search, settings};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            settings::load_settings,
            settings::save_settings,
            files::scan_directory,
            files::read_file,
            files::write_file,
            files::create_file,
            files::delete_file,
            files::create_directory,
            files::rename_entry,
            search::search_files,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
