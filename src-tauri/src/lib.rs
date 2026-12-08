#![forbid(unsafe_code)]
//! Color Commander – Rust backend.
//! Pure parsing & fetch modules live separately from `commands.rs` so they stay directly unit-testable.

pub mod commands;
pub mod file_io;
pub mod i18n;
pub mod screenshot;
pub mod web_fetch;

use tauri::{Emitter, Manager};
use url::Url;

pub const DROPPED_URL_EVENT: &str = "cc://dropped-url";

/// Returns whether the main desktop WebView is allowed to navigate directly to `url`.
/// External `http(s)` URLs are blocked and forwarded to the analyzer instead so dropping
/// a browser link can never navigate the app shell away from Color Commander.
pub fn is_allowed_webview_navigation(url: &Url, dev_url: Option<&Url>, is_dev: bool) -> bool {
    match url.scheme() {
        "tauri" | "asset" | "about" | "blob" | "data" => true,
        "http" | "https" => {
            if url.host_str() == Some("tauri.localhost") {
                return true;
            }
            if is_dev && let Some(dev) = dev_url {
                let same_scheme = url.scheme() == dev.scheme();
                let same_port = url.port_or_known_default() == dev.port_or_known_default();
                let same_host = url.host_str() == dev.host_str()
                    || (is_loopback_host(url.host_str()) && is_loopback_host(dev.host_str()));
                return same_scheme && same_port && same_host;
            }
            false
        }
        _ => false,
    }
}

fn is_loopback_host(host: Option<&str>) -> bool {
    matches!(host, Some("localhost" | "127.0.0.1" | "::1" | "[::1]"))
}

fn url_drop_guard<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    tauri::plugin::Builder::new("url-drop-guard")
        .on_navigation(|webview, url| {
            let dev_url = webview.app_handle().config().build.dev_url.as_ref();
            if is_allowed_webview_navigation(url, dev_url, cfg!(dev)) {
                return true;
            }
            if matches!(url.scheme(), "http" | "https") {
                let _ = webview.emit(DROPPED_URL_EVENT, url.as_str());
            }
            false
        })
        .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(url_drop_guard())
        .invoke_handler(tauri::generate_handler![
            commands::get_app_info,
            commands::set_language,
            commands::fetch_website,
            commands::capture_website_screenshot,
            commands::pick_files,
            commands::save_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Color Commander");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_internal_tauri_and_dev_server_origins() {
        let dev = Url::parse("http://localhost:1450").unwrap();
        assert!(is_allowed_webview_navigation(
            &Url::parse("tauri://localhost/index.html").unwrap(),
            Some(&dev),
            false
        ));
        assert!(is_allowed_webview_navigation(
            &Url::parse("http://tauri.localhost/").unwrap(),
            Some(&dev),
            false
        ));
        assert!(is_allowed_webview_navigation(
            &Url::parse("http://localhost:1450/").unwrap(),
            Some(&dev),
            true
        ));
        assert!(is_allowed_webview_navigation(
            &Url::parse("http://127.0.0.1:1450/analyze").unwrap(),
            Some(&dev),
            true
        ));
        assert!(is_allowed_webview_navigation(
            &Url::parse("about:blank").unwrap(),
            Some(&dev),
            false
        ));
    }

    #[test]
    fn intercepts_external_and_other_local_urls() {
        let dev = Url::parse("http://localhost:1450").unwrap();
        assert!(!is_allowed_webview_navigation(
            &Url::parse("https://stripe.com/pricing").unwrap(),
            Some(&dev),
            true
        ));
        assert!(!is_allowed_webview_navigation(
            &Url::parse("http://localhost:3000/").unwrap(),
            Some(&dev),
            true
        ));
        assert!(!is_allowed_webview_navigation(
            &Url::parse("http://localhost:1450/").unwrap(),
            Some(&dev),
            false
        ));
        assert!(!is_allowed_webview_navigation(
            &Url::parse("file:///Users/test/file.html").unwrap(),
            Some(&dev),
            false
        ));
    }
}
