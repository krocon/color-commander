//! Color Commander – Rust backend.
//! Pure parsing & fetch modules live separately from `commands.rs` so they stay directly unit-testable.

pub mod commands;
pub mod file_io;
pub mod screenshot;
pub mod web_fetch;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::fetch_website,
            commands::capture_website_screenshot,
            commands::pick_files,
            commands::save_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Color Commander");
}
