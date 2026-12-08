> [English](README.md) · [Deutsch](README-de.md) · **[Français](README-fr.md)** · [Español](README-es.md) · [Polski](README-pl.md) · [Русский](README-ru.md)

<div align="center">
  <img src="public/app-icon.png" alt="Icône Color Commander" width="84" height="84" />
  <h1>Color Commander</h1>
  <p>
    <strong>Studio bureautique et web minimaliste et multiplateforme pour extraire les couleurs et propriétés personnalisées CSS de sites web, PDF, images et documents — accompagné d'outils interactifs de palettes, de dégradés et de contraste.</strong>
  </p>

  <p>
    <a href="https://github.com/krocon/color-commander/actions/workflows/ci.yml"><img src="https://github.com/krocon/color-commander/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/krocon/color-commander/releases/latest"><img src="https://img.shields.io/github/v/release/krocon/color-commander?label=release&color=0969da" alt="Dernière version" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-00a558" alt="Licence MIT" /></a>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Angular-22_zoneless-DD0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/platforms-macOS_%7C_Windows_%7C_Linux_%7C_Web-111111" alt="Plateformes" />
  </p>
</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/analyze-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/analyze-light.png" />
    <img src="docs/screenshots/analyze-light.png" alt="Color Commander — Espace d'analyse en modes clair et sombre" width="100%" />
  </picture>
</p>

<p align="center">
  <sub>S'adapte automatiquement au thème de votre système — fonds purs <code>#ffffff</code> en mode clair et <code>#000000</code> en mode sombre avec bascule en un clic.</sub>
</p>

---

## Téléchargement

Les installateurs natifs précompilés pour **macOS**, **Windows** et **Linux** sont disponibles sur la page **[GitHub Releases](https://github.com/krocon/color-commander/releases/latest)**.

| Plateforme | Paquet | Architecture |
| :--- | :--- | :--- |
| **macOS** | `.dmg` | Universel (`Apple Silicon` + `Intel`, macOS 12+) |
| **Windows** | `-setup.exe` (NSIS) / `.msi` | `x64` |
| **Linux** | `.AppImage` / `.deb` / `.rpm` | `x64` |

> **Remarque macOS :** La version open source n'étant pas encore signée, macOS Gatekeeper peut afficher un avertissement au premier lancement. Ouvrez l'application via **Clic droit → Ouvrir**, ou supprimez l'attribut de quarantaine après l'avoir déplacée dans `/Applications` :
> ```bash
> xattr -cr "/Applications/Color Commander.app"
> ```

---

## Aperçu du Studio

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/color-wheel.png" alt="Roue chromatique et règles d'harmonie" />
      <p align="center"><strong>Roue chromatique &amp; Harmonies</strong><br /><sub>10 règles d'harmonie, curseurs OKLCH, verrouillage, annuler/rétablir &amp; simulation CVD</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/image-extract.png" alt="Extraction de thème d'image avec épingles déplaçables" />
      <p align="center"><strong>Extracteur par épingles (Images &amp; Captures)</strong><br /><sub>6 ambiances perceptuelles + épingles d'échantillonnage déplaçables en direct sur images, PDF &amp; sites web</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/contrast-analyzer.png" alt="Analyseur de contraste WCAG 2.1 et APCA" />
      <p align="center"><strong>Analyseur de contraste &amp; Matrice</strong><br /><sub>WCAG 2.1 AA/AAA, APCA Lc, suggestions de correction auto &amp; matrice N×N cliquable</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/gradient-studio.png" alt="Studio de dégradés OKLCH" />
      <p align="center"><strong>Studio de dégradés</strong><br /><sub>Dégradés linéaires, radiaux &amp; coniques en <code>oklch</code>, <code>oklab</code>, <code>srgb</code> &amp; <code>hsl</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Aperçu : Export de tokens en direct &amp; pastilles de couleur intégrées (Editlicious Editor)</strong></summary>
  <br />
  <img src="docs/screenshots/code-export.png" alt="Vue Code et Export avec Editlicious Editor" width="100%" />
</details>

---

## Fonctionnalités

### Analyse de sites web, PDF, images et documents

- **Analyse d'URL de site web (Desktop, sans CORS) :** Récupère le HTML, les feuilles liées `<link rel="stylesheet">`, les chaînes `@import`, les blocs `<style>`, les styles inline, les attributs SVG et `<meta name="theme-color">` directement en Rust (`reqwest` + `rustls` avec proxy système et vérificateur TLS natif).
- **Captures d'écran automatiques de sites web :** Capture un rendu `1280×800` via votre navigateur headless installé localement (Chrome, Edge, Chromium, Brave ou Firefox) afin de prélever les couleurs directement sur la page rendue à l'aide d'épingles déplaçables.
- **Propriétés personnalisées CSS (`--*`) :** Extrait les variables CSS avec leur sélecteur et leur contexte `@media`, tout en résolvant les références `var(--token)` multi-niveaux.
- **Double analyse PDF :** Associe l'extraction des opérateurs vectoriels (`RGB`, `CMYK`, `Gray`) au rendu matriciel via `pdfjs-dist`.
- **Images & SVG vectoriels :** Clustering perceptuel k-means++ en OKLab pour `PNG`, `JPG`, `WebP`, `GIF`, `BMP` et `AVIF`, complété par une analyse vectorielle SVG exacte.
- **Formats bureautiques & palettes :** Glisser-déposer pour `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` (via `fflate`), `.ase` (Adobe Swatch Exchange), `.gpl` (palette GIMP), `.css`, `.scss`, `.html` et W3C Design Tokens `.json`.

### Vues d'inspection, sélection multiple et exports

- **Cartes & Bandes :** Larges blocs de couleurs dominantes affichant HEX, RGB/RGBA, OKLCH, HSLA, pastilles de variables CSS et correspondance Tailwind v4 la plus proche, avec fusion par similarité OKLab `ΔE` ainsi que filtrage et tri instantanés.
- **Sélection multiple classique & copie e-mail :** Sélectionnez des ensembles de tuiles (`Click`, `Cmd/Ctrl+Click`, `Shift+Click`, `Cmd/Ctrl+A`, `Inverser`) et copiez-les sous forme de grille HTML enrichie compatible avec **Gmail, Apple Mail et Outlook** (`Cmd/Ctrl+Shift+C`).
- **Tableaux haute densité (`@guiexpert/angular-table`) :** Tableaux interactifs des couleurs et variables CSS avec copie au clic, ratios de contraste, nombre d'occurrences et suivi des variables/sources.
- **Code & Export (`editlicious-editor`) :** Sortie à coloration syntaxique avec pastilles de couleur dans la marge pour **CSS `:root`**, **Tailwind v4 `@theme`**, **SCSS**, **W3C Design Tokens JSON**, **planche d'échantillons HTML** autonome, **CSV**, **SVG**, planches **PNG** haute résolution et fichiers binaires **`.ase`**.

### Studio couleur créatif

- **Roue chromatique :** Roue interactive à manipulation directe avec 10 règles d'harmonie (*Analogue*, *Monochrome*, *Triade*, *Complémentaire*, *Compl. divisée*, *Double divisée*, *Carré*, *Composée*, *Nuances*, *Personnalisée*), curseurs OKLCH, verrouillage de nuances, annuler/rétablir et simulation des déficiences de la vision des couleurs (CVD).
- **Extracteur de thème d'image :** Extraction pondérée par ambiance (*Coloré*, *Lumineux*, *Doux*, *Profond*, *Sombre*, *Dominant*) ainsi que mode *Analysé* avec épingles d'échantillonnage déplaçables en direct sur images, aperçus PDF, SVG ou captures de sites web.
- **Studio de dégradés :** Dégradés multi-arrêts linéaires, radiaux et coniques avec interpolation dans les espaces colorimétriques CSS modernes (`in oklch`, `in oklab`, `in srgb`, `in hsl`), extraction par épingles sur image et export CSS / PNG / SVG.
- **Analyseur de contraste :** Vérificateur en temps réel **WCAG 2.1 (AA/AAA)** et **APCA `Lc`** avec aperçus typographiques/UI, suggestions automatiques de correction de luminosité et **matrice de contraste de palette N×N** interactive.
- **Explorer :** Palettes curatées filtrables et palettes personnelles enregistrées localement de façon persistante.

### Interface multilingue & thème adaptatif

- **Interface en 6 langues :** Localisation intégrée en **allemand (`de`)**, **anglais (`en`)**, **français (`fr`)**, **espagnol (`es`)**, **polonais (`pl`)** et **russe (`ru`)**, avec détection automatique de la langue `System` du système d'exploitation ou du navigateur, changement instantané à la volée sans rechargement et repli automatique vers l'anglais.
- **Modes clair et sombre adaptatifs :** Fonds purs `#ffffff` en mode clair et `#000000` en mode sombre qui suivent automatiquement le thème système avec bascule en un clic.

---

## Raccourcis clavier (Cartes & Bandes d'analyse)

| Action | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Sélectionner une tuile | `Click` | `Click` |
| Ajouter / retirer de la sélection | `⌘ + Click` | `Ctrl + Click` |
| Sélectionner une plage de tuiles | `Shift + Click` | `Shift + Click` |
| Copier le code HEX | `Double-Click` | `Double-Click` |
| Copier le code OKLCH | `⌥ + Click` | `Alt + Click` |
| Tout sélectionner (tuiles visibles) | `⌘ + A` | `Ctrl + A` |
| Inverser la sélection | `⌘ + Shift + I` | `Ctrl + Shift + I` |
| Copier en HTML enrichi (Gmail / Mail) | `⌘ + Shift + C` | `Ctrl + Shift + C` |
| Effacer la sélection | `Esc` | `Esc` |

---

## Pile technique

| Couche | Technologie |
| :--- | :--- |
| **Conteneur Desktop** | [Tauri 2](https://v2.tauri.app) (Rust `edition 2024`, `reqwest` + `rustls`, `rfd`) |
| **Frontend** | [Angular 22](https://angular.dev) (standalone, zoneless, signals, OnPush) |
| **Grilles de données** | [@guiexpert/angular-table](https://gui.expert) |
| **Éditeur de code** | [editlicious-editor](https://krocon.de/products/editlicious/) |
| **Analyse de documents** | `pdfjs-dist` (PDF), `fflate` (OOXML / ODF) |
| **Tests & Qualité** | Vitest, ESLint, Prettier, `cargo fmt`, `cargo clippy`, `cargo test` |

---

## Compiler depuis les sources

### Prérequis

- **Node.js** 22+ (ou 24) et **pnpm** 10+
- Chaîne d'outils **Rust** (`1.93+`, requise uniquement pour l'application desktop native)
- Pour la compilation desktop sous Linux : `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `pkg-config`

### Lancer en tant qu'application Web

```bash
pnpm install
pnpm start
```

Ouvrez `http://localhost:1450`. L'analyse de PDF, images, SVG, documents Office, code HTML/CSS collé ainsi que les 5 outils du studio fonctionnent entièrement côté client dans le navigateur.

### Lancer en tant qu'application Desktop (Tauri 2)

```bash
pnpm dev
```

Générer les installateurs natifs pour votre système :

```bash
pnpm tauri build
```

### Suite complète de vérification

```bash
pnpm check
```

Exécute la vérification Prettier, ESLint, les tests unitaires Vitest, le build de production Angular, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` et `cargo test`.

---

## Licence

MIT © 2026 Marc Kronberg — voir [LICENSE](LICENSE).
