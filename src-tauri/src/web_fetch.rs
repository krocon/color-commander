//! Fetches a website and its linked stylesheets without browser CORS limitations.

use serde::Serialize;
use std::collections::HashSet;
use std::time::Duration;
use url::Url;

const MAX_HTML_BYTES: usize = 6 * 1024 * 1024;
const MAX_CSS_BYTES: usize = 4 * 1024 * 1024;
const MAX_STYLESHEETS: usize = 24;
const REQUEST_TIMEOUT: Duration = Duration::from_secs(18);
const CONNECT_TIMEOUT: Duration = Duration::from_secs(10);

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FetchedStylesheet {
    pub url: String,
    pub css: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct WebsitePayload {
    pub final_url: String,
    pub title: String,
    pub html: String,
    pub stylesheets: Vec<FetchedStylesheet>,
    pub theme_color: Option<String>,
    pub warnings: Vec<String>,
}

/// Validates and normalizes an http(s) URL entered by the user.
pub fn normalize_url(input: &str) -> Result<Url, String> {
    let trimmed = input.trim();
    if trimmed.is_empty() {
        return Err("Please enter a website URL.".to_owned());
    }
    let candidate = if trimmed.contains("://") {
        trimmed.to_owned()
    } else {
        format!("https://{trimmed}")
    };
    let parsed = Url::parse(&candidate).map_err(|e| format!("Invalid URL: {e}"))?;
    match parsed.scheme() {
        "http" | "https" => Ok(parsed),
        other => Err(format!(
            "Unsupported URL scheme '{other}'. Use http or https."
        )),
    }
}

/// Extracts `<title>...</title>` from an HTML document.
pub fn extract_title(html: &str) -> String {
    let lower = html.to_ascii_lowercase();
    let Some(start) = lower.find("<title") else {
        return String::new();
    };
    let Some(gt_offset) = lower[start..].find('>') else {
        return String::new();
    };
    let content_start = start + gt_offset + 1;
    let Some(end_offset) = lower[content_start..].find("</title>") else {
        return String::new();
    };
    html[content_start..content_start + end_offset]
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// Extracts `<meta name="theme-color" content="...">` if present.
pub fn extract_theme_color(html: &str) -> Option<String> {
    for tag in iter_tags(html, "meta") {
        let name = extract_attr(&tag, "name").map(|v| v.to_ascii_lowercase());
        if name.as_deref() == Some("theme-color")
            && let Some(content) = extract_attr(&tag, "content")
        {
            let value = content.trim().to_owned();
            if !value.is_empty() {
                return Some(value);
            }
        }
    }
    None
}

/// Extracts stylesheet URLs referenced via `<link rel="stylesheet" href="...">` or `as="style"`.
pub fn extract_stylesheet_urls(html: &str, base: &Url) -> Vec<Url> {
    let mut seen = HashSet::new();
    let mut urls = Vec::new();
    for tag in iter_tags(html, "link") {
        let rel = extract_attr(&tag, "rel")
            .unwrap_or_default()
            .to_ascii_lowercase();
        let as_attr = extract_attr(&tag, "as")
            .unwrap_or_default()
            .to_ascii_lowercase();
        let is_stylesheet = rel.split_whitespace().any(|t| t == "stylesheet")
            || (rel.split_whitespace().any(|t| t == "preload") && as_attr == "style");
        if !is_stylesheet {
            continue;
        }
        let Some(href) = extract_attr(&tag, "href") else {
            continue;
        };
        let href = decode_basic_entities(href.trim());
        if let Ok(resolved) = base.join(&href)
            && matches!(resolved.scheme(), "http" | "https")
            && seen.insert(resolved.as_str().to_owned())
        {
            urls.push(resolved);
            if urls.len() >= MAX_STYLESHEETS {
                break;
            }
        }
    }
    urls
}

/// Extracts `@import "..."` and `@import url(...)` references from CSS text.
pub fn extract_css_imports(css: &str, base: &Url) -> Vec<Url> {
    let mut urls = Vec::new();
    let lower = css.to_ascii_lowercase();
    let mut cursor = 0;
    while let Some(pos) = lower[cursor..].find("@import") {
        let after = cursor + pos + "@import".len();
        let rest = css[after..].trim_start();
        let raw = if let Some(stripped) = rest.strip_prefix("url(") {
            stripped.find(')').map(|end| {
                stripped[..end]
                    .trim()
                    .trim_matches(|c| c == '"' || c == '\'')
            })
        } else if let Some(quote) = rest.chars().next().filter(|c| *c == '"' || *c == '\'') {
            rest[1..].find(quote).map(|end| &rest[1..1 + end])
        } else {
            None
        };
        if let Some(href) = raw
            && let Ok(resolved) = base.join(href.trim())
            && matches!(resolved.scheme(), "http" | "https")
        {
            urls.push(resolved);
        }
        cursor = after;
    }
    urls
}

fn iter_tags(html: &str, tag_name: &str) -> Vec<String> {
    let mut result = Vec::new();
    let lower = html.to_ascii_lowercase();
    let needle = format!("<{tag_name}");
    let mut cursor = 0;
    while let Some(pos) = lower[cursor..].find(&needle) {
        let start = cursor + pos;
        let after_name = start + needle.len();
        let next_char = lower.as_bytes().get(after_name).copied();
        let boundary_ok = matches!(next_char, Some(b' ' | b'\t' | b'\n' | b'\r' | b'/' | b'>'));
        if boundary_ok && let Some(end_rel) = html[start..].find('>') {
            result.push(html[start..=start + end_rel].to_owned());
            cursor = start + end_rel + 1;
            continue;
        }
        cursor = after_name;
    }
    result
}

fn extract_attr(tag: &str, attr_name: &str) -> Option<String> {
    let bytes = tag.as_bytes();
    let lower = tag.to_ascii_lowercase();
    let mut i = 0;
    while i < bytes.len() {
        if let Some(rel) = lower[i..].find(attr_name) {
            let start = i + rel;
            let before_ok = start == 0
                || matches!(bytes[start - 1], b' ' | b'\t' | b'\n' | b'\r' | b'/' | b'<');
            let after = start + attr_name.len();
            if before_ok {
                let rest = &tag[after..];
                let trimmed = rest.trim_start();
                if let Some(after_eq) = trimmed.strip_prefix('=') {
                    let val_part = after_eq.trim_start();
                    if let Some(stripped) = val_part.strip_prefix('"') {
                        if let Some(end) = stripped.find('"') {
                            return Some(stripped[..end].to_owned());
                        }
                    } else if let Some(stripped) = val_part.strip_prefix('\'') {
                        if let Some(end) = stripped.find('\'') {
                            return Some(stripped[..end].to_owned());
                        }
                    } else {
                        let end = val_part
                            .find(|c: char| c.is_whitespace() || c == '>' || c == '/')
                            .unwrap_or(val_part.len());
                        return Some(val_part[..end].to_owned());
                    }
                }
            }
            i = after;
        } else {
            break;
        }
    }
    None
}

fn decode_basic_entities(s: &str) -> String {
    s.replace("&amp;", "&")
}

fn build_client() -> Result<reqwest::Client, String> {
    // Keep `ring` so cross-platform builds (macOS/Linux/Windows) need no CMake/NASM.
    #[allow(deprecated)]
    let provider = std::sync::Arc::new(rustls::crypto::ring::default_provider());
    let verifier = rustls_platform_verifier::Verifier::new(provider.clone())
        .map_err(|e| format!("TLS verifier error: {e}"))?;
    let tls = rustls::ClientConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()
        .map_err(|e| format!("TLS protocol error: {e}"))?
        .dangerous()
        .with_custom_certificate_verifier(std::sync::Arc::new(verifier))
        .with_no_client_auth();

    reqwest::Client::builder()
        .tls_backend_preconfigured(tls)
        .timeout(REQUEST_TIMEOUT)
        .connect_timeout(CONNECT_TIMEOUT)
        .redirect(reqwest::redirect::Policy::limited(8))
        .user_agent(concat!(
            "Mozilla/5.0 (compatible; ColorCommander/",
            env!("CARGO_PKG_VERSION"),
            "; +https://github.com/krocon/color-commander)"
        ))
        .build()
        .map_err(|e| format!("HTTP client error: {e}"))
}

async fn read_text_bounded(
    response: reqwest::Response,
    max_bytes: usize,
) -> Result<String, String> {
    let bytes = response
        .bytes()
        .await
        .map_err(|e| format!("Failed reading response body: {e}"))?;
    let slice = if bytes.len() > max_bytes {
        &bytes[..max_bytes]
    } else {
        &bytes[..]
    };
    Ok(String::from_utf8_lossy(slice).into_owned())
}

/// Downloads the target URL plus its linked stylesheets (and 1 level of `@import`).
pub async fn fetch_website(raw_url: &str) -> Result<WebsitePayload, String> {
    let target = normalize_url(raw_url)?;
    let client = build_client()?;

    let resp = client
        .get(target.clone())
        .header(
            reqwest::header::ACCEPT,
            "text/html,application/xhtml+xml,text/css;q=0.9,*/*;q=0.8",
        )
        .send()
        .await
        .map_err(|e| format!("Could not reach {}: {e}", target.as_str()))?;

    let status = resp.status();
    if !status.is_success() {
        return Err(format!("Server returned HTTP {} for {}", status, target));
    }

    let final_url = resp.url().clone();
    let content_type = resp
        .headers()
        .get(reqwest::header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_ascii_lowercase();

    let body = read_text_bounded(resp, MAX_HTML_BYTES).await?;

    // If the URL points directly to a CSS stylesheet, return it immediately as a stylesheet.
    if content_type.contains("text/css") || final_url.path().ends_with(".css") {
        return Ok(WebsitePayload {
            final_url: final_url.to_string(),
            title: final_url
                .path_segments()
                .and_then(|mut segs| segs.next_back())
                .unwrap_or("stylesheet.css")
                .to_owned(),
            html: String::new(),
            stylesheets: vec![FetchedStylesheet {
                url: final_url.to_string(),
                css: body,
            }],
            theme_color: None,
            warnings: Vec::new(),
        });
    }

    let title = extract_title(&body);
    let theme_color = extract_theme_color(&body);
    let sheet_urls = extract_stylesheet_urls(&body, &final_url);

    let mut warnings = Vec::new();
    let mut fetched = Vec::new();
    let mut visited: HashSet<String> = HashSet::new();

    let mut handles = Vec::new();
    for sheet_url in sheet_urls {
        visited.insert(sheet_url.as_str().to_owned());
        let client_clone = client.clone();
        handles.push(tokio::spawn(async move {
            let res = client_clone
                .get(sheet_url.clone())
                .header(reqwest::header::ACCEPT, "text/css,*/*;q=0.5")
                .send()
                .await;
            match res {
                Ok(r) if r.status().is_success() => {
                    let resolved_url = r.url().clone();
                    match read_text_bounded(r, MAX_CSS_BYTES).await {
                        Ok(css) => Ok((resolved_url, css)),
                        Err(e) => Err(format!("{}: {e}", sheet_url)),
                    }
                }
                Ok(r) => Err(format!("{}: HTTP {}", sheet_url, r.status())),
                Err(e) => Err(format!("{}: {e}", sheet_url)),
            }
        }));
    }

    let mut import_urls = Vec::new();
    for handle in handles {
        match handle.await {
            Ok(Ok((resolved_url, css))) => {
                for imp in extract_css_imports(&css, &resolved_url) {
                    if visited.len() < MAX_STYLESHEETS && visited.insert(imp.as_str().to_owned()) {
                        import_urls.push(imp);
                    }
                }
                fetched.push(FetchedStylesheet {
                    url: resolved_url.to_string(),
                    css,
                });
            }
            Ok(Err(warn)) => warnings.push(warn),
            Err(e) => warnings.push(format!("Task join error: {e}")),
        }
    }

    // Fetch 1st-level @import stylesheets in parallel
    let mut import_handles = Vec::new();
    for imp_url in import_urls {
        let client_clone = client.clone();
        import_handles.push(tokio::spawn(async move {
            match client_clone.get(imp_url.clone()).send().await {
                Ok(r) if r.status().is_success() => {
                    let final_u = r.url().to_string();
                    read_text_bounded(r, MAX_CSS_BYTES)
                        .await
                        .map(|css| FetchedStylesheet { url: final_u, css })
                }
                _ => Err(format!("Skipped @import {}", imp_url)),
            }
        }));
    }

    for handle in import_handles {
        if let Ok(Ok(sheet)) = handle.await {
            fetched.push(sheet);
        }
    }

    Ok(WebsitePayload {
        final_url: final_url.to_string(),
        title: if title.is_empty() {
            final_url.host_str().unwrap_or("Website").to_owned()
        } else {
            title
        },
        html: body,
        stylesheets: fetched,
        theme_color,
        warnings,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn normalizes_url_without_scheme() {
        let u = normalize_url("example.com/design").expect("valid");
        assert_eq!(u.as_str(), "https://example.com/design");
    }

    #[test]
    fn rejects_non_http_schemes() {
        assert!(normalize_url("file:///etc/passwd").is_err());
        assert!(normalize_url("javascript:alert(1)").is_err());
        assert!(normalize_url("   ").is_err());
    }

    #[test]
    fn extracts_title_and_theme_color() {
        let html = r##"
            <html><head>
            <title>  Color   Studio  </title>
            <meta name="theme-color" content="#0969da">
            </head></html>
        "##;
        assert_eq!(extract_title(html), "Color Studio");
        assert_eq!(extract_theme_color(html).as_deref(), Some("#0969da"));
    }

    #[test]
    fn extracts_stylesheet_links_and_deduplicates() {
        let base = Url::parse("https://example.com/app/index.html").unwrap();
        let html = r#"
            <link rel="stylesheet" href="/css/main.css?a=1&amp;b=2">
            <link rel="stylesheet" href="theme.css">
            <link rel="stylesheet" href="theme.css">
            <link rel="preload" as="style" href="https://cdn.example.org/tokens.css">
            <link rel="icon" href="/favicon.ico">
        "#;
        let urls = extract_stylesheet_urls(html, &base);
        let strs: Vec<_> = urls.iter().map(Url::as_str).collect();
        assert_eq!(
            strs,
            vec![
                "https://example.com/css/main.css?a=1&b=2",
                "https://example.com/app/theme.css",
                "https://cdn.example.org/tokens.css",
            ]
        );
    }

    #[test]
    fn extracts_css_imports() {
        let base = Url::parse("https://example.com/styles/app.css").unwrap();
        let css = r#"
            @import "./tokens.css";
            @import url('../shared/colors.css');
            body { color: #111; }
        "#;
        let urls = extract_css_imports(css, &base);
        let strs: Vec<_> = urls.iter().map(Url::as_str).collect();
        assert_eq!(
            strs,
            vec![
                "https://example.com/styles/tokens.css",
                "https://example.com/shared/colors.css",
            ]
        );
    }
}
