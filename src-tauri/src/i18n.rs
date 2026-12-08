//! Lightweight runtime i18n for native dialogs and backend messages (6 locales + system fallback).

use std::sync::atomic::{AtomicU8, Ordering};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u8)]
pub enum Locale {
    De = 0,
    En = 1,
    Fr = 2,
    Es = 3,
    Pl = 4,
    Ru = 5,
}

impl Locale {
    const fn from_u8(val: u8) -> Self {
        match val {
            0 => Self::De,
            1 => Self::En,
            2 => Self::Fr,
            3 => Self::Es,
            4 => Self::Pl,
            5 => Self::Ru,
            _ => Self::En,
        }
    }

    pub fn from_tag(tag: &str) -> Option<Self> {
        let base = tag
            .trim()
            .split(['-', '_', '.', '@'])
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        match base.as_str() {
            "de" => Some(Self::De),
            "en" => Some(Self::En),
            "fr" => Some(Self::Fr),
            "es" => Some(Self::Es),
            "pl" => Some(Self::Pl),
            "ru" => Some(Self::Ru),
            _ => None,
        }
    }

    pub fn as_code(self) -> &'static str {
        match self {
            Self::De => "de",
            Self::En => "en",
            Self::Fr => "fr",
            Self::Es => "es",
            Self::Pl => "pl",
            Self::Ru => "ru",
        }
    }
}

const UNSET: u8 = 255;
static CURRENT_LOCALE: AtomicU8 = AtomicU8::new(UNSET);

/// Detects the operating system locale from standard environment variables without spawning shells.
/// Falls back to English (`Locale::En`) if no supported locale is found.
pub fn detect_system_locale() -> Locale {
    for key in ["LC_ALL", "LC_MESSAGES", "LANG", "LANGUAGE"] {
        if let Ok(val) = std::env::var(key) {
            for part in val.split(':') {
                if let Some(locale) = Locale::from_tag(part) {
                    return locale;
                }
            }
        }
    }
    Locale::En
}

pub fn current_locale() -> Locale {
    let raw = CURRENT_LOCALE.load(Ordering::Relaxed);
    if raw == UNSET {
        detect_system_locale()
    } else {
        Locale::from_u8(raw)
    }
}

pub fn set_locale_setting(setting: &str) -> Locale {
    let trimmed = setting.trim();
    if trimmed.eq_ignore_ascii_case("system") {
        CURRENT_LOCALE.store(UNSET, Ordering::Relaxed);
        return detect_system_locale();
    }
    let resolved = Locale::from_tag(trimmed).unwrap_or_else(detect_system_locale);
    CURRENT_LOCALE.store(resolved as u8, Ordering::Relaxed);
    resolved
}

pub struct FileFilterLabels {
    pub supported_all: &'static str,
    pub pdf_documents: &'static str,
    pub images_svg: &'static str,
    pub web_stylesheets: &'static str,
    pub office_documents: &'static str,
}

pub fn file_filter_labels(locale: Locale) -> FileFilterLabels {
    match locale {
        Locale::De => FileFilterLabels {
            supported_all: "Unterstützte Dokumente & Bilder",
            pdf_documents: "PDF-Dokumente",
            images_svg: "Bilder & SVG",
            web_stylesheets: "Web & Stylesheets",
            office_documents: "Office-Dokumente",
        },
        Locale::En => FileFilterLabels {
            supported_all: "Supported Documents & Images",
            pdf_documents: "PDF Documents",
            images_svg: "Images & SVG",
            web_stylesheets: "Web & Stylesheets",
            office_documents: "Office Documents",
        },
        Locale::Fr => FileFilterLabels {
            supported_all: "Documents et images pris en charge",
            pdf_documents: "Documents PDF",
            images_svg: "Images et SVG",
            web_stylesheets: "Web et feuilles de style",
            office_documents: "Documents Office",
        },
        Locale::Es => FileFilterLabels {
            supported_all: "Documentos e imágenes compatibles",
            pdf_documents: "Documentos PDF",
            images_svg: "Imágenes y SVG",
            web_stylesheets: "Web y hojas de estilo",
            office_documents: "Documentos de Office",
        },
        Locale::Pl => FileFilterLabels {
            supported_all: "Obsługiwane dokumenty i obrazy",
            pdf_documents: "Dokumenty PDF",
            images_svg: "Obrazy i SVG",
            web_stylesheets: "Web i arkusze stylów",
            office_documents: "Dokumenty Office",
        },
        Locale::Ru => FileFilterLabels {
            supported_all: "Поддерживаемые документы и изображения",
            pdf_documents: "Документы PDF",
            images_svg: "Изображения и SVG",
            web_stylesheets: "Веб и таблицы стилей",
            office_documents: "Документы Office",
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_all_six_language_tags_and_rejects_unknown() {
        assert_eq!(Locale::from_tag("de"), Some(Locale::De));
        assert_eq!(Locale::from_tag("de_DE.UTF-8"), Some(Locale::De));
        assert_eq!(Locale::from_tag("en-US"), Some(Locale::En));
        assert_eq!(Locale::from_tag("fr-CA"), Some(Locale::Fr));
        assert_eq!(Locale::from_tag("es_MX"), Some(Locale::Es));
        assert_eq!(Locale::from_tag("pl-PL"), Some(Locale::Pl));
        assert_eq!(Locale::from_tag("ru_RU.UTF-8"), Some(Locale::Ru));
        assert_eq!(Locale::from_tag("ja-JP"), None);
        assert_eq!(Locale::from_tag(""), None);
    }

    #[test]
    fn updates_and_resets_active_locale() {
        assert_eq!(set_locale_setting("fr"), Locale::Fr);
        assert_eq!(current_locale(), Locale::Fr);
        assert_eq!(set_locale_setting("pl"), Locale::Pl);
        assert_eq!(current_locale(), Locale::Pl);
        let sys = set_locale_setting("system");
        assert_eq!(current_locale(), sys);
    }

    #[test]
    fn provides_non_empty_file_filter_labels_for_all_six_locales() {
        for locale in [
            Locale::De,
            Locale::En,
            Locale::Fr,
            Locale::Es,
            Locale::Pl,
            Locale::Ru,
        ] {
            let labels = file_filter_labels(locale);
            assert!(!labels.supported_all.is_empty());
            assert!(!labels.pdf_documents.is_empty());
            assert!(!labels.images_svg.is_empty());
            assert!(!labels.web_stylesheets.is_empty());
            assert!(!labels.office_documents.is_empty());
        }
    }
}
