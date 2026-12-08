//! Thin Tauri command layer bridging the frontend to pure Rust modules.

use crate::file_io::{PickedFile, SaveFileRequest, pick_files_sync, save_file_sync};
use crate::i18n;
use crate::screenshot::{
    ScreenshotPayload, capture_website_screenshot as do_capture_website_screenshot,
};
use crate::web_fetch::{WebsitePayload, fetch_website as do_fetch_website};
use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub os: String,
    pub arch: String,
}

#[tauri::command]
pub fn get_app_info() -> AppInfo {
    AppInfo {
        name: "Color Commander".to_owned(),
        version: env!("CARGO_PKG_VERSION").to_owned(),
        os: std::env::consts::OS.to_owned(),
        arch: std::env::consts::ARCH.to_owned(),
    }
}

#[tauri::command]
pub fn set_language(language: String) -> String {
    i18n::set_locale_setting(&language).as_code().to_owned()
}

#[tauri::command]
pub async fn fetch_website(url: String) -> Result<WebsitePayload, String> {
    do_fetch_website(&url).await
}

#[tauri::command]
pub async fn capture_website_screenshot(url: String) -> Result<ScreenshotPayload, String> {
    do_capture_website_screenshot(&url).await
}

#[tauri::command]
pub async fn pick_files() -> Result<Vec<PickedFile>, String> {
    tokio::task::spawn_blocking(pick_files_sync)
        .await
        .map_err(|e| format!("File dialog task failed: {e}"))?
}

#[tauri::command]
pub async fn save_file(request: SaveFileRequest) -> Result<Option<String>, String> {
    tokio::task::spawn_blocking(move || save_file_sync(request))
        .await
        .map_err(|e| format!("Save dialog task failed: {e}"))?
}
