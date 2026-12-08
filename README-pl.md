> [English](README.md) · [Deutsch](README-de.md) · [Français](README-fr.md) · [Español](README-es.md) · **[Polski](README-pl.md)** · [Русский](README-ru.md)

<div align="center">
  <img src="public/app-icon.png" alt="Ikona Color Commander" width="84" height="84" />
  <h1>Color Commander</h1>
  <p>
    <strong>Minimalistyczne, wieloplatformowe studio desktopowe i webowe do wyodrębniania kolorów oraz właściwości niestandardowych CSS ze stron internetowych, plików PDF, obrazów i dokumentów — wraz z interaktywnymi narzędziami do palet, gradientów i kontrastu.</strong>
  </p>

  <p>
    <a href="https://github.com/krocon/color-commander/actions/workflows/ci.yml"><img src="https://github.com/krocon/color-commander/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/krocon/color-commander/releases/latest"><img src="https://img.shields.io/github/v/release/krocon/color-commander?label=release&color=0969da" alt="Najnowsze wydanie" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-00a558" alt="Licencja MIT" /></a>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Angular-22_zoneless-DD0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/platforms-macOS_%7C_Windows_%7C_Linux_%7C_Web-111111" alt="Platformy" />
  </p>
</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/analyze-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/analyze-light.png" />
    <img src="docs/screenshots/analyze-light.png" alt="Color Commander — Obszar analizy w trybie jasnym i ciemnym" width="100%" />
  </picture>
</p>

<p align="center">
  <sub>Automatycznie dopasowuje się do motywu systemowego — czyste płótna <code>#ffffff</code> (jasne) i <code>#000000</code> (ciemne) z przełącznikiem jednym kliknięciem.</sub>
</p>

---

## Pobieranie

Gotowe natywne instalatory desktopowe dla systemów **macOS**, **Windows** oraz **Linux** są dostępne na stronie **[GitHub Releases](https://github.com/krocon/color-commander/releases/latest)**.

| Platforma | Pakiet | Architektura |
| :--- | :--- | :--- |
| **macOS** | `.dmg` | Universal (`Apple Silicon` + `Intel`, macOS 12+) |
| **Windows** | `-setup.exe` (NSIS) / `.msi` | `x64` |
| **Linux** | `.AppImage` / `.deb` / `.rpm` | `x64` |

> **Uwaga dla macOS:** Ponieważ wydanie open source nie jest obecnie podpisane cyfrowo, macOS Gatekeeper może wyświetlić ostrzeżenie przy pierwszym uruchomieniu. Otwórz aplikację przez **Prawy przycisk myszy → Otwórz** albo usuń atrybut kwarantanny po przeniesieniu jej do `/Applications`:
> ```bash
> xattr -cr "/Applications/Color Commander.app"
> ```

---

## Przegląd Studia

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/color-wheel.png" alt="Koło barw i reguły harmonii" />
      <p align="center"><strong>Koło barw i harmonie</strong><br /><sub>10 reguł harmonii, suwaki OKLCH, blokowanie, cofnij/ponów i symulacja CVD</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/image-extract.png" alt="Wyodrębnianie motywu z obrazu za pomocą przesuwalnych pinezek" />
      <p align="center"><strong>Ekstraktor pinezkowy z obrazów i zrzutów</strong><br /><sub>6 nastrojów percepcyjnych + przesuwalne pinezki próbkujące na żywo na obrazach, PDF i stronach WWW</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/contrast-analyzer.png" alt="Analizator kontrastu WCAG 2.1 i APCA" />
      <p align="center"><strong>Analizator kontrastu i macierz</strong><br /><sub>WCAG 2.1 AA/AAA, APCA Lc, automatyczne sugestie korekty i klikalna macierz N×N</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/gradient-studio.png" alt="Studio gradientów OKLCH" />
      <p align="center"><strong>Studio gradientów</strong><br /><sub>Gradienty liniowe, radialne i stożkowe w przestrzeniach <code>oklch</code>, <code>oklab</code>, <code>srgb</code> i <code>hsl</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Podgląd: Eksport tokenów na żywo i wbudowane próbki kolorów (Editlicious Editor)</strong></summary>
  <br />
  <img src="docs/screenshots/code-export.png" alt="Widok Kod i Eksport z Editlicious Editor" width="100%" />
</details>

---

## Funkcje

### Analiza stron WWW, plików PDF, obrazów i dokumentów

- **Analiza adresów URL (Desktop, bez ograniczeń CORS):** Pobiera kod HTML, podpięte arkusze `<link rel="stylesheet">`, łańcuchy `@import`, bloki `<style>`, style inline, atrybuty SVG oraz `<meta name="theme-color">` bezpośrednio w Rust (`reqwest` + `rustls` z obsługą systemowego proxy i platformowego weryfikatora TLS).
- **Automatyczne zrzuty ekranu stron:** Tworzy wyrenderowany zrzut `1280×800` za pomocą lokalnie zainstalowanej przeglądarki headless (Chrome, Edge, Chromium, Brave lub Firefox), umożliwiając próbkowanie kolorów bezpośrednio na wyrenderowanej stronie za pomocą przesuwalnych pinezek.
- **Właściwości niestandardowe CSS (`--*`):** Wyodrębnia zmienne CSS wraz z selektorem i kontekstem `@media`, rozwiązując wielopoziomowe odwołania `var(--token)`.
- **Podwójna analiza PDF:** Łączy ekstrakcję wektorowych operatorów rysowania (`RGB`, `CMYK`, `Gray`) z renderowaniem rastrowym przez `pdfjs-dist`.
- **Obrazy i wektorowe SVG:** Percepcyjne klastrowanie k-means++ w przestrzeni OKLab dla formatów `PNG`, `JPG`, `WebP`, `GIF`, `BMP` i `AVIF` oraz dokładne parsowanie wektorowe SVG.
- **Formaty biurowe i palet:** Obsługa przeciągnij i upuść dla `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` (przez `fflate`), `.ase` (Adobe Swatch Exchange), `.gpl` (paleta GIMP), `.css`, `.scss`, `.html` oraz W3C Design Tokens `.json`.

### Widoki inspekcji, wielokrotny wybór i eksport

- **Karty i paski:** Duże bloki dominujących kolorów prezentujące wartości HEX, RGB/RGBA, OKLCH, HSLA, etykiety zmiennych CSS i najbliższy odpowiednik Tailwind v4 — z łączeniem podobnych barw według OKLab `ΔE` oraz natychmiastowym filtrowaniem i sortowaniem.
- **Klasyczny wielokrotny wybór i kopiowanie do e-maila:** Zaznaczaj podzbiory kafelków (`Click`, `Cmd/Ctrl+Click`, `Shift+Click`, `Cmd/Ctrl+A`, `Odwróć`) i kopiuj je jako bezpieczną dla poczty siatkę HTML z próbkami kolorów dla **Gmaila, Apple Mail i Outlooka** (`Cmd/Ctrl+Shift+C`).
- **Tabele wysokiej gęstości (`@guiexpert/angular-table`):** Interaktywne tabele kolorów i zmiennych CSS z kopiowaniem po kliknięciu, współczynnikami kontrastu, liczbą wystąpień oraz śledzeniem zmiennych i źródeł.
- **Kod i eksport (`editlicious-editor`):** Podświetlany składniowo kod z wbudowanymi próbkami kolorów na marginesie dla **CSS `:root`**, **Tailwind v4 `@theme`**, **SCSS**, **W3C Design Tokens JSON**, samodzielnego arkusza próbek **HTML**, **CSV**, **SVG**, kart **PNG** wysokiej rozdzielczości i binarnych plików **`.ase`**.

### Kreatywne studio kolorów

- **Koło barw:** Interaktywne koło z 10 regułami harmonii (*Analogiczne*, *Monochromatyczne*, *Triada*, *Dopełniające*, *Rozdzielone dop.*, *Podwójnie rozdzielone*, *Kwadrat*, *Złożone*, *Odcienie*, *Własne*), suwakami OKLCH, blokowaniem próbek, historią cofnij/ponów oraz symulacją zaburzeń widzenia barw (CVD).
- **Ekstraktor motywów z obrazów:** Ekstrakcja ważona nastrojem (*Kolorowy*, *Jasny*, *Stonowany*, *Głęboki*, *Ciemny*, *Dominujący*) oraz tryb *Przeanalizowany* z przesuwalnymi pinezkami próbkującymi na żywo na obrazach, podglądach PDF, SVG i zrzutach stron WWW.
- **Studio gradientów:** Wielopunktowe gradienty liniowe, radialne i stożkowe z interpolacją w nowoczesnych przestrzeniach barw CSS (`in oklch`, `in oklab`, `in srgb`, `in hsl`), ekstrakcją pinezkową z obrazów oraz eksportem do CSS / PNG / SVG.
- **Analizator kontrastu:** Sprawdzanie w czasie rzeczywistym zgodności z **WCAG 2.1 (AA/AAA)** i **APCA `Lc`** z podglądami typografii i UI, automatycznymi sugestiami korekty jasności oraz interaktywną **macierzą kontrastu palety N×N**.
- **Odkrywaj:** Przeszukiwalne wyselekcjonowane palety oraz trwale zapisywane lokalne palety użytkownika.

### Wielojęzyczny interfejs i adaptacyjny motyw

- **Interfejs w 6 językach:** Wbudowana lokalizacja w językach **niemieckim (`de`)**, **angielskim (`en`)**, **francuskim (`fr`)**, **hiszpańskim (`es`)**, **polskim (`pl`)** oraz **rosyjskim (`ru`)**, z automatycznym wykrywaniem języka `System` systemu operacyjnego/przeglądarki, natychmiastowym przełączaniem na żywo bez przeładowania i automatycznym powrotem do języka angielskiego (fallback).
- **Adaptacyjny tryb jasny i ciemny:** Czyste płótna `#ffffff` (jasne) i `#000000` (ciemne) automatycznie podążające za ustawieniem systemu, z przełącznikiem jednym kliknięciem.

---

## Skróty klawiszowe (Karty i paski analizy)

| Akcja | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Zaznacz pojedynczy kafelek | `Click` | `Click` |
| Dodaj / usuń kafelek z zaznaczenia | `⌘ + Click` | `Ctrl + Click` |
| Zaznacz zakres kafelków | `Shift + Click` | `Shift + Click` |
| Kopiuj HEX | `Double-Click` | `Double-Click` |
| Kopiuj OKLCH | `⌥ + Click` | `Alt + Click` |
| Zaznacz wszystkie widoczne kafelki | `⌘ + A` | `Ctrl + A` |
| Odwróć zaznaczenie | `⌘ + Shift + I` | `Ctrl + Shift + I` |
| Kopiuj bogaty HTML (Gmail / Mail) | `⌘ + Shift + C` | `Ctrl + Shift + C` |
| Wyczyść zaznaczenie | `Esc` | `Esc` |

---

## Stos technologiczny

| Warstwa | Technologia |
| :--- | :--- |
| **Powłoka desktopowa** | [Tauri 2](https://v2.tauri.app) (Rust `edition 2024`, `reqwest` + `rustls`, `rfd`) |
| **Frontend** | [Angular 22](https://angular.dev) (standalone, zoneless, signals, OnPush) |
| **Tabele danych** | [@guiexpert/angular-table](https://gui.expert) |
| **Edytor kodu** | [editlicious-editor](https://krocon.de/products/editlicious/) |
| **Parsowanie dokumentów** | `pdfjs-dist` (PDF), `fflate` (OOXML / ODF) |
| **Testy i jakość** | Vitest, ESLint, Prettier, `cargo fmt`, `cargo clippy`, `cargo test` |

---

## Budowanie ze źródeł

### Wymagania wstępne

- **Node.js** 22+ (lub 24) oraz **pnpm** 10+
- Zestaw narzędzi **Rust** (`1.93+`, wymagany wyłącznie dla natywnej aplikacji desktopowej)
- Dla kompilacji desktopowej w systemie Linux: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `pkg-config`

### Uruchomienie jako aplikacja webowa

```bash
pnpm install
pnpm start
```

Otwórz `http://localhost:1450`. Analiza plików PDF, obrazów, SVG, dokumentów Office, wklejonego kodu HTML/CSS oraz wszystkie 5 narzędzi studia działają całkowicie po stronie klienta w przeglądarce.

### Uruchomienie jako aplikacja desktopowa (Tauri 2)

```bash
pnpm dev
```

Zbuduj natywne instalatory dla swojego systemu operacyjnego:

```bash
pnpm tauri build
```

### Pełny zestaw weryfikacji

```bash
pnpm check
```

Uruchamia sprawdzenie Prettier, ESLint, testy jednostkowe Vitest, produkcyjny build Angulara, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` oraz `cargo test`.

---

## Licencja

MIT © 2026 Marc Kronberg — zobacz [LICENSE](LICENSE).
