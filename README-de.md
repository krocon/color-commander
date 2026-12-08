> [English](README.md) · **[Deutsch](README-de.md)** · [Français](README-fr.md) · [Español](README-es.md) · [Polski](README-pl.md) · [Русский](README-ru.md)

<div align="center">
  <img src="public/app-icon.png" alt="Color Commander App-Icon" width="84" height="84" />
  <h1>Color Commander</h1>
  <p>
    <strong>Minimalistisches plattformübergreifendes Desktop- &amp; Web-Studio zum Extrahieren von Farben und CSS Custom Properties aus Websites, PDFs, Bildern und Dokumenten — kombiniert mit interaktiven Paletten-, Verlaufs- und Kontrastwerkzeugen.</strong>
  </p>

  <p>
    <a href="https://github.com/krocon/color-commander/actions/workflows/ci.yml"><img src="https://github.com/krocon/color-commander/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/krocon/color-commander/releases/latest"><img src="https://img.shields.io/github/v/release/krocon/color-commander?label=release&color=0969da" alt="Aktuelle Version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-00a558" alt="MIT-Lizenz" /></a>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Angular-22_zoneless-DD0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/platforms-macOS_%7C_Windows_%7C_Linux_%7C_Web-111111" alt="Plattformen" />
  </p>
</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/analyze-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/analyze-light.png" />
    <img src="docs/screenshots/analyze-light.png" alt="Color Commander — Analyse-Arbeitsbereich im Hell- und Dunkelmodus" width="100%" />
  </picture>
</p>

<p align="center">
  <sub>Passt sich automatisch an das Systemdesign an — reines <code>#ffffff</code> im Hellmodus und <code>#000000</code> im Dunkelmodus mit Ein-Klick-Umschalter.</sub>
</p>

---

## Download

Vorkompilierte native Desktop-Installer für **macOS**, **Windows** und **Linux** stehen auf der Seite **[GitHub Releases](https://github.com/krocon/color-commander/releases/latest)** bereit.

| Plattform | Paket | Architektur |
| :--- | :--- | :--- |
| **macOS** | `.dmg` | Universal (`Apple Silicon` + `Intel`, macOS 12+) |
| **Windows** | `-setup.exe` (NSIS) / `.msi` | `x64` |
| **Linux** | `.AppImage` / `.deb` / `.rpm` | `x64` |

> **Hinweis zu macOS:** Da die Open-Source-Version derzeit nicht signiert ist, zeigt macOS Gatekeeper beim ersten Start möglicherweise eine Warnung an. Öffne die App per **Rechtsklick → Öffnen** oder entferne das Quarantäne-Attribut nach dem Verschieben nach `/Applications`:
> ```bash
> xattr -cr "/Applications/Color Commander.app"
> ```

---

## Studio-Überblick

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/color-wheel.png" alt="Farbrad und Harmonieregeln" />
      <p align="center"><strong>Farbrad &amp; Harmonien</strong><br /><sub>10 Harmonieregeln, OKLCH-Regler, Sperren, Rückgängig/Wiederherstellen &amp; CVD-Simulation</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/image-extract.png" alt="Farbthema aus Bild mit verschiebbaren Pins extrahieren" />
      <p align="center"><strong>Bild- &amp; Screenshot-Pin-Extraktor</strong><br /><sub>6 perzeptuelle Stimmungen + verschiebbare Live-Sample-Pins auf Bildern, PDFs &amp; Websites</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/contrast-analyzer.png" alt="WCAG 2.1 &amp; APCA Kontrastprüfer" />
      <p align="center"><strong>Kontrastprüfer &amp; Matrix</strong><br /><sub>WCAG 2.1 AA/AAA, APCA Lc, automatische Korrekturvorschläge &amp; klickbare N×N-Matrix</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/gradient-studio.png" alt="OKLCH-Verlaufsstudio" />
      <p align="center"><strong>Verlaufsstudio</strong><br /><sub>Lineare, radiale &amp; konische Verläufe in <code>oklch</code>, <code>oklab</code>, <code>srgb</code> &amp; <code>hsl</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Vorschau: Live-Token-Export &amp; Inline-Farbfelder (Editlicious Editor)</strong></summary>
  <br />
  <img src="docs/screenshots/code-export.png" alt="Code- &amp; Export-Ansicht mit Editlicious Editor" width="100%" />
</details>

---

## Funktionen

### Websites, PDFs, Bilder & Dokumente analysieren

- **Website-URL-Analyse (Desktop, CORS-frei):** Lädt HTML, verlinkte `<link rel="stylesheet">`-Dateien, `@import`-Ketten, `<style>`-Blöcke, Inline-Styles, SVG-Attribute und `<meta name="theme-color">` direkt über Rust (`reqwest` + `rustls` mit Systemproxy und Plattform-TLS-Verifier).
- **Automatische Website-Screenshots:** Erstellt einen gerenderten `1280×800`-Screenshot über deinen lokal installierten Headless-Browser (Chrome, Edge, Chromium, Brave oder Firefox), sodass du Farben direkt auf der gerenderten Seite mit verschiebbaren Pins aufnehmen kannst.
- **CSS Custom Properties (`--*`):** Extrahiert CSS-Variablen samt Selektor- und `@media`-Kontext und löst mehrstufige `var(--token)`-Referenzen auf.
- **Duale PDF-Analyse:** Kombiniert das Auslesen von Vektor-Maloperatoren (`RGB`, `CMYK`, `Gray`) mit Raster-Rendering über `pdfjs-dist`.
- **Bilder & Vektor-SVG:** Perzeptuelles OKLab-k-Means++-Clustering für `PNG`, `JPG`, `WebP`, `GIF`, `BMP` und `AVIF` sowie exaktes SVG-Vektor-Parsing.
- **Office- & Palettenformate:** Drag-and-Drop für `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` (über `fflate`), `.ase` (Adobe Swatch Exchange), `.gpl` (GIMP-Palette), `.css`, `.scss`, `.html` und W3C Design Tokens `.json`.

### Ansichten, Mehrfachauswahl & Export

- **Karten & Streifen:** Großflächige dominante Farbfelder mit HEX, RGB/RGBA, OKLCH, HSLA, CSS-Variablen-Chips und nächstem Tailwind-v4-Treffer, inklusive OKLab-`ΔE`-Ähnlichkeitszusammenführung sowie sofortigem Filtern und Sortieren.
- **Klassische Desktop-Mehrfachauswahl & E-Mail-Kopie:** Wähle beliebige Kachel-Teilmengen aus (`Click`, `Cmd/Ctrl+Click`, `Shift+Click`, `Cmd/Ctrl+A`, `Umkehren`) und kopiere sie als E-Mail-sicheres Rich-HTML-Farbraster für **Gmail, Apple Mail und Outlook** (`Cmd/Ctrl+Shift+C`).
- **Hochdichte Tabellen (`@guiexpert/angular-table`):** Interaktive Farb- und CSS-Variablen-Tabellen mit Klick-zum-Kopieren-Zellen, Kontrastverhältnissen, Trefferzählern sowie Variablen- und Quellenverfolgung.
- **Code & Export (`editlicious-editor`):** Syntax-hervorgehobene Ausgabe mit Inline-Farbfeldern im Editor-Rand für **CSS `:root`**, **Tailwind v4 `@theme`**, **SCSS**, **W3C Design Tokens JSON**, eigenständiges **HTML-Farbmusterblatt**, **CSV**, **SVG**, hochauflösende **PNG**-Farbkarten und binäres **`.ase`**.

### Kreatives Farbstudio

- **Farbrad:** Interaktives, frei drehbares Farbrad mit 10 Harmonieregeln (*Analog*, *Monochrom*, *Triade*, *Komplementär*, *Teilkomplementär*, *Doppelt teilkomplementär*, *Quadrat*, *Zusammengesetzt*, *Schattierungen*, *Benutzerdefiniert*), OKLCH-Reglern, Farbsperre, Rückgängig/Wiederherstellen und Simulation von Farbsehschwächen (CVD).
- **Bild-Themen-Extraktor:** Stimmungsgewichtete Extraktion (*Farbenfroh*, *Hell*, *Gedeckt*, *Tief*, *Dunkel*, *Dominant*) sowie *Analysiert*-Modus mit verschiebbaren Live-Sample-Pins über Bildern, PDF-Vorschauen, SVGs oder Website-Screenshots.
- **Verlaufsstudio:** Lineare, radiale und konische Verläufe mit mehreren Farbstops und moderner CSS-Farbraum-Interpolation (`in oklch`, `in oklab`, `in srgb`, `in hsl`), Bild-Pin-Extraktion sowie Export als CSS / PNG / SVG.
- **Kontrastprüfer:** Echtzeit-Prüfung nach **WCAG 2.1 (AA/AAA)** und **APCA `Lc`** mit Typografie- und UI-Vorschauen, automatischen Helligkeits-Korrekturvorschlägen und einer interaktiven **N×N-Paletten-Kontrastmatrix**.
- **Entdecken:** Durchsuchbare kuratierte Paletten sowie dauerhaft lokal gespeicherte eigene Paletten.

### Mehrsprachige Oberfläche & Adaptives Design

- **6-sprachige Benutzeroberfläche:** Vollständige Lokalisierung in **Deutsch (`de`)**, **Englisch (`en`)**, **Französisch (`fr`)**, **Spanisch (`es`)**, **Polnisch (`pl`)** und **Russisch (`ru`)** mit automatischer `System`-Spracherkennung über Betriebssystem/Browser, sofortiger Live-Umschaltung ohne Neuladen und automatischem Englisch-Fallback.
- **Adaptiver Hell- & Dunkelmodus:** Reines `#ffffff` im Hellmodus und `#000000` im Dunkelmodus, automatisch synchronisiert mit dem Systemdesign und per Klick umschaltbar.

---

## Tastenkürzel (Analyse-Karten & Streifen)

| Aktion | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Einzelne Kachel auswählen | `Click` | `Click` |
| Kachel in Auswahl umschalten | `⌘ + Click` | `Ctrl + Click` |
| Kachelbereich auswählen | `Shift + Click` | `Shift + Click` |
| HEX kopieren | `Double-Click` | `Double-Click` |
| OKLCH kopieren | `⌥ + Click` | `Alt + Click` |
| Alle sichtbaren Kacheln auswählen | `⌘ + A` | `Ctrl + A` |
| Auswahl umkehren | `⌘ + Shift + I` | `Ctrl + Shift + I` |
| Rich-HTML kopieren (Gmail / Mail) | `⌘ + Shift + C` | `Ctrl + Shift + C` |
| Auswahl aufheben | `Esc` | `Esc` |

---

## Tech-Stack

| Ebene | Technologie |
| :--- | :--- |
| **Desktop-Shell** | [Tauri 2](https://v2.tauri.app) (Rust `edition 2024`, `reqwest` + `rustls`, `rfd`) |
| **Frontend** | [Angular 22](https://angular.dev) (Standalone, Zoneless, Signals, OnPush) |
| **Datentabellen** | [@guiexpert/angular-table](https://gui.expert) |
| **Code-Editor** | [editlicious-editor](https://krocon.de/products/editlicious/) |
| **Dokumenten-Parsing** | `pdfjs-dist` (PDF), `fflate` (OOXML / ODF) |
| **Tests & Qualität** | Vitest, ESLint, Prettier, `cargo fmt`, `cargo clippy`, `cargo test` |

---

## Aus dem Quellcode bauen

### Voraussetzungen

- **Node.js** 22+ (oder 24) & **pnpm** 10+
- **Rust**-Toolchain (`1.93+`, nur für die native Desktop-App erforderlich)
- Für Linux-Desktop-Builds: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `pkg-config`

### Als Web-App starten

```bash
pnpm install
pnpm start
```

Öffne `http://localhost:1450`. PDF-, Bild-, SVG-, Office- und eingefügte HTML/CSS-Analysen sowie alle 5 Studio-Werkzeuge laufen vollständig clientseitig im Browser.

### Als Desktop-App starten (Tauri 2)

```bash
pnpm dev
```

Native Installer für dein Betriebssystem erstellen:

```bash
pnpm tauri build
```

### Vollständige Prüfreihe

```bash
pnpm check
```

Führt Prettier-Prüfung, ESLint, Vitest-Unit-Tests, den Angular-Produktions-Build sowie `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` und `cargo test` aus.

---

## Lizenz

MIT © 2026 Marc Kronberg — siehe [LICENSE](LICENSE).
