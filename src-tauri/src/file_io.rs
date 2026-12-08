//! Native file open/save helpers via `rfd`.

use base64::Engine;
use serde::{Deserialize, Serialize};
use std::path::Path;

const MAX_FILE_BYTES: u64 = 50 * 1024 * 1024;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PickedFile {
    pub name: String,
    pub path: String,
    pub mime: String,
    pub bytes_base64: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveFileRequest {
    pub default_name: String,
    pub content_base64: String,
    pub filter_name: Option<String>,
    pub extensions: Option<Vec<String>>,
}

pub fn mime_from_extension(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("pdf") => "application/pdf",
        Some("png") => "image/png",
        Some("jpg" | "jpeg") => "image/jpeg",
        Some("webp") => "image/webp",
        Some("gif") => "image/gif",
        Some("avif") => "image/avif",
        Some("bmp") => "image/bmp",
        Some("svg") => "image/svg+xml",
        Some("html" | "htm") => "text/html",
        Some("css") => "text/css",
        Some("scss" | "sass" | "less") => "text/x-scss",
        Some("json") => "application/json",
        Some("docx") => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        Some("pptx") => "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        Some("xlsx") => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        Some("odt") => "application/vnd.oasis.opendocument.text",
        Some("odp") => "application/vnd.oasis.opendocument.presentation",
        Some("ase") => "application/octet-stream",
        Some("gpl") => "text/plain",
        _ => "application/octet-stream",
    }
}

pub fn pick_files_sync() -> Result<Vec<PickedFile>, String> {
    let labels = crate::i18n::file_filter_labels(crate::i18n::current_locale());
    let dialog = rfd::FileDialog::new()
        .add_filter(
            labels.supported_all,
            &[
                "pdf", "png", "jpg", "jpeg", "webp", "gif", "avif", "bmp", "svg", "html", "htm",
                "css", "scss", "less", "json", "docx", "pptx", "xlsx", "odt", "odp", "ase", "gpl",
                "txt", "md",
            ],
        )
        .add_filter(labels.pdf_documents, &["pdf"])
        .add_filter(
            labels.images_svg,
            &["png", "jpg", "jpeg", "webp", "svg", "gif"],
        )
        .add_filter(
            labels.web_stylesheets,
            &["html", "htm", "css", "scss", "json"],
        )
        .add_filter(
            labels.office_documents,
            &["docx", "pptx", "xlsx", "odt", "odp"],
        );

    let Some(paths) = dialog.pick_files() else {
        return Ok(Vec::new());
    };

    let mut out = Vec::with_capacity(paths.len());
    for path in paths {
        let meta = std::fs::metadata(&path)
            .map_err(|e| format!("Could not read {}: {e}", path.display()))?;
        if meta.len() > MAX_FILE_BYTES {
            return Err(format!(
                "File {} exceeds the 50 MB size limit.",
                path.file_name().and_then(|n| n.to_str()).unwrap_or("file")
            ));
        }
        let bytes =
            std::fs::read(&path).map_err(|e| format!("Failed reading {}: {e}", path.display()))?;
        let name = path
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("file")
            .to_owned();
        let mime = mime_from_extension(&path).to_owned();
        let bytes_base64 = base64::engine::general_purpose::STANDARD.encode(&bytes);
        out.push(PickedFile {
            name,
            path: path.to_string_lossy().into_owned(),
            mime,
            bytes_base64,
        });
    }
    Ok(out)
}

pub fn save_file_sync(req: SaveFileRequest) -> Result<Option<String>, String> {
    let mut dialog = rfd::FileDialog::new().set_file_name(&req.default_name);
    if let (Some(name), Some(exts)) = (req.filter_name.as_deref(), req.extensions.as_ref()) {
        let ext_refs: Vec<&str> = exts.iter().map(String::as_str).collect();
        dialog = dialog.add_filter(name, &ext_refs);
    }

    let Some(path) = dialog.save_file() else {
        return Ok(None);
    };

    let bytes = base64::engine::general_purpose::STANDARD
        .decode(req.content_base64.as_bytes())
        .map_err(|e| format!("Invalid base64 payload: {e}"))?;

    std::fs::write(&path, bytes).map_err(|e| format!("Failed writing {}: {e}", path.display()))?;
    Ok(Some(path.to_string_lossy().into_owned()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_common_extensions_to_mime() {
        assert_eq!(
            mime_from_extension(Path::new("deck.PDF")),
            "application/pdf"
        );
        assert_eq!(mime_from_extension(Path::new("logo.svg")), "image/svg+xml");
        assert_eq!(mime_from_extension(Path::new("tokens.css")), "text/css");
        assert_eq!(
            mime_from_extension(Path::new("brand.pptx")),
            "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        );
    }
}
