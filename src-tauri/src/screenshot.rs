//! Captures a rendered screenshot of a website URL using an installed headless browser
//! (Chrome, Chromium, Edge, Brave, or Firefox) across macOS, Linux, and Windows,
//! with an optional Open Graph image fallback when no browser binary is available.

use crate::web_fetch::normalize_url;
use base64::Engine;
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::Duration;
use tokio::process::Command;

const VIEWPORT_WIDTH: u32 = 1280;
const VIEWPORT_HEIGHT: u32 = 800;
const CAPTURE_TIMEOUT: Duration = Duration::from_secs(22);
const MAX_SCREENSHOT_BYTES: usize = 12 * 1024 * 1024;

static COUNTER: AtomicU64 = AtomicU64::new(1);

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ScreenshotPayload {
    pub data_url: String,
    pub width: u32,
    pub height: u32,
    pub engine: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
enum BrowserKind {
    Chromium,
    Firefox,
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct BrowserCandidate {
    name: &'static str,
    path: PathBuf,
    kind: BrowserKind,
}

/// RAII temporary directory removed automatically on drop (including timeout/error paths).
struct TempDirGuard(PathBuf);

impl TempDirGuard {
    fn create() -> Result<Self, String> {
        let id = COUNTER.fetch_add(1, Ordering::Relaxed);
        let dir =
            std::env::temp_dir().join(format!("color-commander-shot-{}-{id}", std::process::id()));
        std::fs::create_dir_all(&dir)
            .map_err(|e| format!("Could not create temp directory: {e}"))?;
        Ok(Self(dir))
    }

    fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for TempDirGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

fn find_on_path(bin: &str) -> Option<PathBuf> {
    let path_var = std::env::var_os("PATH")?;
    for dir in std::env::split_paths(&path_var) {
        let candidate = dir.join(bin);
        if candidate.is_file() {
            return Some(candidate);
        }
    }
    None
}

fn discover_browsers() -> Vec<BrowserCandidate> {
    let mut list = Vec::new();
    let mut push_if_exists = |name: &'static str, path: PathBuf, kind: BrowserKind| {
        if path.is_file() {
            list.push(BrowserCandidate { name, path, kind });
        }
    };

    #[cfg(target_os = "macos")]
    {
        push_if_exists(
            "Google Chrome",
            PathBuf::from("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
            BrowserKind::Chromium,
        );
        push_if_exists(
            "Chromium",
            PathBuf::from("/Applications/Chromium.app/Contents/MacOS/Chromium"),
            BrowserKind::Chromium,
        );
        push_if_exists(
            "Microsoft Edge",
            PathBuf::from("/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
            BrowserKind::Chromium,
        );
        push_if_exists(
            "Brave",
            PathBuf::from("/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"),
            BrowserKind::Chromium,
        );
        push_if_exists(
            "Vivaldi",
            PathBuf::from("/Applications/Vivaldi.app/Contents/MacOS/Vivaldi"),
            BrowserKind::Chromium,
        );
        push_if_exists(
            "Firefox",
            PathBuf::from("/Applications/Firefox.app/Contents/MacOS/firefox"),
            BrowserKind::Firefox,
        );
    }

    #[cfg(target_os = "windows")]
    {
        let roots: Vec<PathBuf> = [
            std::env::var_os("PROGRAMFILES"),
            std::env::var_os("PROGRAMFILES(X86)"),
            std::env::var_os("LOCALAPPDATA"),
        ]
        .into_iter()
        .flatten()
        .map(PathBuf::from)
        .collect();

        let rels: &[(&str, &str, BrowserKind)] = &[
            (
                "Google Chrome",
                r"Google\Chrome\Application\chrome.exe",
                BrowserKind::Chromium,
            ),
            (
                "Microsoft Edge",
                r"Microsoft\Edge\Application\msedge.exe",
                BrowserKind::Chromium,
            ),
            (
                "Brave",
                r"BraveSoftware\Brave-Browser\Application\brave.exe",
                BrowserKind::Chromium,
            ),
            (
                "Chromium",
                r"Chromium\Application\chrome.exe",
                BrowserKind::Chromium,
            ),
            (
                "Firefox",
                r"Mozilla Firefox\firefox.exe",
                BrowserKind::Firefox,
            ),
        ];

        for (name, rel, kind) in rels {
            for root in &roots {
                push_if_exists(name, root.join(rel), kind.clone());
            }
        }
    }

    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let bins: &[(&str, &str, BrowserKind)] = &[
            ("Google Chrome", "google-chrome", BrowserKind::Chromium),
            (
                "Google Chrome",
                "google-chrome-stable",
                BrowserKind::Chromium,
            ),
            ("Chromium", "chromium", BrowserKind::Chromium),
            ("Chromium", "chromium-browser", BrowserKind::Chromium),
            ("Microsoft Edge", "microsoft-edge", BrowserKind::Chromium),
            ("Brave", "brave-browser", BrowserKind::Chromium),
            ("Firefox", "firefox", BrowserKind::Firefox),
        ];
        for (name, bin, kind) in bins {
            if let Some(p) = find_on_path(bin) {
                push_if_exists(name, p, kind.clone());
            }
        }
    }

    // Fallback PATH search on macOS/Windows as well
    #[cfg(not(all(unix, not(target_os = "macos"))))]
    {
        for (name, bin, kind) in [
            ("Google Chrome", "google-chrome", BrowserKind::Chromium),
            ("Chromium", "chromium", BrowserKind::Chromium),
            ("Firefox", "firefox", BrowserKind::Firefox),
        ] {
            if let Some(p) = find_on_path(bin) {
                push_if_exists(name, p, kind);
            }
        }
    }

    list
}

fn build_browser_args(
    kind: &BrowserKind,
    profile_dir: &Path,
    out_file: &Path,
    target_url: &str,
) -> Vec<String> {
    match kind {
        BrowserKind::Chromium => vec![
            "--headless=new".to_owned(),
            "--disable-gpu".to_owned(),
            "--no-first-run".to_owned(),
            "--no-default-browser-check".to_owned(),
            "--disable-extensions".to_owned(),
            "--hide-scrollbars".to_owned(),
            format!("--window-size={VIEWPORT_WIDTH},{VIEWPORT_HEIGHT}"),
            format!("--user-data-dir={}", profile_dir.display()),
            format!("--screenshot={}", out_file.display()),
            target_url.to_owned(),
        ],
        BrowserKind::Firefox => vec![
            "--headless".to_owned(),
            "-profile".to_owned(),
            profile_dir.display().to_string(),
            "--window-size".to_owned(),
            format!("{VIEWPORT_WIDTH},{VIEWPORT_HEIGHT}"),
            "--screenshot".to_owned(),
            out_file.display().to_string(),
            target_url.to_owned(),
        ],
    }
}

async fn run_browser_capture(
    browser: &BrowserCandidate,
    target_url: &str,
) -> Result<Vec<u8>, String> {
    let temp = TempDirGuard::create()?;
    let profile_dir = temp.path().join("profile");
    std::fs::create_dir_all(&profile_dir)
        .map_err(|e| format!("Could not create temp profile dir: {e}"))?;
    let out_file = temp.path().join("shot.png");

    let args = build_browser_args(&browser.kind, &profile_dir, &out_file, target_url);
    let mut cmd = Command::new(&browser.path);
    cmd.args(&args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .kill_on_drop(true);

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let status = tokio::time::timeout(CAPTURE_TIMEOUT, cmd.status())
        .await
        .map_err(|_| format!("{} timed out while rendering screenshot.", browser.name))?
        .map_err(|e| format!("Failed to start {}: {e}", browser.name))?;

    if !out_file.is_file() {
        return Err(format!(
            "{} exited ({status}) without writing a screenshot.",
            browser.name
        ));
    }

    let bytes =
        std::fs::read(&out_file).map_err(|e| format!("Failed reading screenshot output: {e}"))?;
    if bytes.is_empty() || bytes.len() > MAX_SCREENSHOT_BYTES {
        return Err("Captured screenshot was empty or exceeded size limit.".to_owned());
    }
    Ok(bytes)
}

/// Captures a 1280×800 PNG screenshot of `raw_url` as a `data:image/png;base64,...` payload.
pub async fn capture_website_screenshot(raw_url: &str) -> Result<ScreenshotPayload, String> {
    let url = normalize_url(raw_url)?;
    let browsers = discover_browsers();
    if browsers.is_empty() {
        return Err(
            "No supported headless browser (Chrome, Edge, Chromium, Brave, or Firefox) was found on this system."
                .to_owned(),
        );
    }

    let mut last_err = String::new();
    for browser in browsers {
        match run_browser_capture(&browser, url.as_str()).await {
            Ok(bytes) => {
                let encoded = base64::engine::general_purpose::STANDARD.encode(&bytes);
                return Ok(ScreenshotPayload {
                    data_url: format!("data:image/png;base64,{encoded}"),
                    width: VIEWPORT_WIDTH,
                    height: VIEWPORT_HEIGHT,
                    engine: browser.name.to_owned(),
                });
            }
            Err(err) => {
                last_err = err;
            }
        }
    }

    Err(last_err)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_chromium_and_firefox_args() {
        let prof = Path::new("/tmp/cc-prof");
        let out = Path::new("/tmp/cc-shot.png");

        let chrome = build_browser_args(&BrowserKind::Chromium, prof, out, "https://example.com");
        assert!(chrome.iter().any(|a| a == "--headless=new"));
        assert!(chrome.iter().any(|a| a == "--window-size=1280,800"));
        assert!(chrome.iter().any(|a| a == "--screenshot=/tmp/cc-shot.png"));
        assert_eq!(
            chrome.last().map(String::as_str),
            Some("https://example.com")
        );

        let ff = build_browser_args(&BrowserKind::Firefox, prof, out, "https://example.com");
        assert!(ff.iter().any(|a| a == "--headless"));
        assert!(ff.iter().any(|a| a == "--screenshot"));
        assert_eq!(ff.last().map(String::as_str), Some("https://example.com"));
    }

    #[test]
    fn temp_dir_guard_cleans_up_on_drop() {
        let dir_path = {
            let guard = TempDirGuard::create().expect("create temp dir");
            let p = guard.path().to_path_buf();
            assert!(p.is_dir());
            p
        };
        assert!(!dir_path.exists());
    }
}
