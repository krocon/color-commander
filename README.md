> **[English](README.md)** · [Deutsch](README-de.md) · [Français](README-fr.md) · [Español](README-es.md) · [Polski](README-pl.md) · [Русский](README-ru.md)

<div align="center">
  <img src="public/app-icon.png" alt="Color Commander icon" width="84" height="84" />
  <h1>Color Commander</h1>
  <p>
    <strong>Minimalist cross-platform desktop &amp; web studio for extracting colors and CSS custom properties from websites, PDFs, images, and documents — paired with interactive palette, gradient, and contrast tools.</strong>
  </p>

  <p>
    <a href="https://github.com/krocon/color-commander/actions/workflows/ci.yml"><img src="https://github.com/krocon/color-commander/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/krocon/color-commander/releases/latest"><img src="https://img.shields.io/github/v/release/krocon/color-commander?label=release&color=0969da" alt="Latest Release" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-00a558" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Angular-22_zoneless-DD0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/platforms-macOS_%7C_Windows_%7C_Linux_%7C_Web-111111" alt="Platforms" />
  </p>
</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/analyze-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/analyze-light.png" />
    <img src="docs/screenshots/analyze-light.png" alt="Color Commander — Analyze workspace in Light and Dark mode" width="100%" />
  </picture>
</p>

<p align="center">
  <sub>Automatically adapts to your system theme — pure <code>#ffffff</code> Light and <code>#000000</code> Dark canvases with a one-click toggle.</sub>
</p>

---

## Download

Prebuilt native desktop installers for **macOS**, **Windows**, and **Linux** are available on the **[GitHub Releases](https://github.com/krocon/color-commander/releases/latest)** page.

| Platform | Package | Architecture |
| :--- | :--- | :--- |
| **macOS** | `.dmg` | Universal (`Apple Silicon` + `Intel`, macOS 12+) |
| **Windows** | `-setup.exe` (NSIS) / `.msi` | `x64` |
| **Linux** | `.AppImage` / `.deb` / `.rpm` | `x64` |

> **macOS note:** Because the open-source release is currently unsigned, macOS Gatekeeper may show a warning on first launch. Open the app via **Right-click → Open**, or clear the quarantine flag after moving it to `/Applications`:
> ```bash
> xattr -cr "/Applications/Color Commander.app"
> ```

---

## Studio Overview

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/color-wheel.png" alt="Color Wheel & Harmony Rules" />
      <p align="center"><strong>Color Wheel &amp; Harmonies</strong><br /><sub>10 harmony rules, OKLCH sliders, locks, undo/redo &amp; CVD simulation</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/image-extract.png" alt="Extract Theme from Image with Draggable Pins" />
      <p align="center"><strong>Image &amp; Screenshot Pin Extractor</strong><br /><sub>6 perceptual moods + live draggable sample pins on images, PDFs &amp; websites</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/contrast-analyzer.png" alt="WCAG 2.1 & APCA Contrast Analyzer" />
      <p align="center"><strong>Contrast Analyzer &amp; Matrix</strong><br /><sub>WCAG 2.1 AA/AAA, APCA Lc, auto-fix suggestions &amp; clickable N×N matrix</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/gradient-studio.png" alt="OKLCH Gradient Studio" />
      <p align="center"><strong>Gradient Studio</strong><br /><sub>Linear, Radial &amp; Conic gradients in <code>oklch</code>, <code>oklab</code>, <code>srgb</code> &amp; <code>hsl</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Preview: Live Token Export &amp; Inline Color Swatches (Editlicious Editor)</strong></summary>
  <br />
  <img src="docs/screenshots/code-export.png" alt="Code & Export view with Editlicious Editor" width="100%" />
</details>

---

## Features

### Analyze Websites, PDFs, Images & Documents

- **Website URL Analysis (Desktop, CORS-free):** Fetches HTML, linked `<link rel="stylesheet">` files, `@import` chains, `<style>` blocks, inline styles, SVG attributes, and `<meta name="theme-color">` directly in Rust (`reqwest` + `rustls` with system proxy and platform TLS verifier).
- **Automatic Website Screenshots:** Captures a rendered `1280×800` screenshot via your locally installed headless browser (Chrome, Edge, Chromium, Brave, or Firefox) so you can sample colors directly on the rendered page with draggable pins.
- **CSS Custom Properties (`--*`):** Extracts custom properties alongside selector and `@media` context, resolving multi-hop `var(--token)` references.
- **PDF Dual Analysis:** Combines vector paint-operator extraction (`RGB`, `CMYK`, `Gray`) with raster rendering via `pdfjs-dist`.
- **Images & Vector SVG:** Perceptual OKLab k-means++ clustering for `PNG`, `JPG`, `WebP`, `GIF`, `BMP`, and `AVIF`, plus exact SVG vector parsing.
- **Office & Palette Formats:** Drag-and-drop `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` (via `fflate`), `.ase` (Adobe Swatch Exchange), `.gpl` (GIMP Palette), `.css`, `.scss`, `.html`, and W3C Design Tokens `.json`.

### Inspection Views, Multi-Selection & Exports

- **Cards & Stripes:** Large dominant color blocks displaying HEX, RGB/RGBA, OKLCH, HSLA, CSS custom property chips, and nearest Tailwind v4 match, with OKLab `ΔE` similarity merging and instant filtering/sorting.
- **Classic Desktop Multi-Selection & Email Copy:** Select subsets of tiles (`Click`, `Cmd/Ctrl+Click`, `Shift+Click`, `Cmd/Ctrl+A`, `Invert`) and copy them as an email-safe rich HTML swatch grid for **Gmail, Apple Mail, and Outlook** (`Cmd/Ctrl+Shift+C`).
- **High-Density Tables (`@guiexpert/angular-table`):** Interactive Color and CSS Variables tables with click-to-copy cells, contrast ratios, hit counts, and variable/source tracking.
- **Code & Export (`editlicious-editor`):** Syntax-highlighted output with inline gutter swatches for **CSS `:root`**, **Tailwind v4 `@theme`**, **SCSS**, **W3C Design Tokens JSON**, standalone **HTML swatch sheet**, **CSV**, **SVG**, high-DPI **PNG** swatch cards, and binary **`.ase`**.

### Creative Color Studio

- **Color Wheel:** Interactive draggable wheel with 10 harmony rules (*Analogous*, *Mono*, *Triad*, *Complementary*, *Split Comp.*, *Double Split*, *Square*, *Compound*, *Shades*, *Custom*), OKLCH sliders, swatch locking, undo/redo, and Color Vision Deficiency (CVD) simulation.
- **Image Theme Extractor:** Mood-weighted extraction (*Colorful*, *Bright*, *Muted*, *Deep*, *Dark*, *Dominant*) plus *Analyzed* mode with draggable live sample pins over images, PDF previews, SVGs, or website screenshots.
- **Gradient Studio:** Linear, Radial, and Conic multi-stop gradients with modern CSS color-space interpolation (`in oklch`, `in oklab`, `in srgb`, `in hsl`), image-pin extraction, and CSS / PNG / SVG export.
- **Contrast Analyzer:** Real-time **WCAG 2.1 (AA/AAA)** and **APCA `Lc`** checker with typography/UI previews, accessible lightness auto-fix suggestions, and an interactive **N×N Palette Contrast Matrix**.
- **Explore:** Searchable curated palettes plus persistent local user-saved palettes.

### Multilingual UI & Adaptive Theme

- **6-Language Interface:** Built-in localization for **German (`de`)**, **English (`en`)**, **French (`fr`)**, **Spanish (`es`)**, **Polish (`pl`)**, and **Russian (`ru`)**, featuring automatic OS/browser `System` language detection, instant live switching without reload, and English fallback.
- **Adaptive Light & Dark Mode:** Pure `#ffffff` Light and `#000000` Dark canvases that automatically follow your system theme with a one-click toggle.

---

## Keyboard Shortcuts (Analyze Cards & Stripes)

| Action | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Select single tile | `Click` | `Click` |
| Toggle tile in selection | `⌘ + Click` | `Ctrl + Click` |
| Select tile range | `Shift + Click` | `Shift + Click` |
| Copy HEX | `Double-Click` | `Double-Click` |
| Copy OKLCH | `⌥ + Click` | `Alt + Click` |
| Select all visible tiles | `⌘ + A` | `Ctrl + A` |
| Invert selection | `⌘ + Shift + I` | `Ctrl + Shift + I` |
| Copy rich HTML (Gmail / Mail) | `⌘ + Shift + C` | `Ctrl + Shift + C` |
| Clear selection | `Esc` | `Esc` |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Desktop Shell** | [Tauri 2](https://v2.tauri.app) (Rust `edition 2024`, `reqwest` + `rustls`, `rfd`) |
| **Frontend** | [Angular 22](https://angular.dev) (standalone, zoneless, signals, OnPush) |
| **Data Grids** | [@guiexpert/angular-table](https://gui.expert) |
| **Code Editor** | [editlicious-editor](https://krocon.de/products/editlicious/) |
| **Document Parsing** | `pdfjs-dist` (PDF), `fflate` (OOXML / ODF) |
| **Testing & Quality** | Vitest, ESLint, Prettier, `cargo fmt`, `cargo clippy`, `cargo test` |

---

## Building from Source

### Prerequisites

- **Node.js** 22+ (or 24) & **pnpm** 10+
- **Rust** toolchain (`1.93+`, only needed for the native desktop app)
- On Linux desktop builds: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `pkg-config`

### Run as Web App

```bash
pnpm install
pnpm start
```

Open `http://localhost:1450`. PDF, image, SVG, Office, pasted HTML/CSS analysis, and all 5 studio tools run completely client-side in the browser.

### Run as Desktop App (Tauri 2)

```bash
pnpm dev
```

Build native installers for your OS:

```bash
pnpm tauri build
```

### Full Verification Suite

```bash
pnpm check
```

Runs Prettier check, ESLint, Vitest unit tests, Angular production build, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`.

---

## License

MIT © 2026 Marc Kronberg — see [LICENSE](LICENSE).
