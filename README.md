# Color Commander

Minimalist desktop and web studio for web designers to analyze colors and CSS custom properties from websites, PDFs, images, and documents — paired with a full suite of interactive palette creation tools.

Built with **Tauri 2**, **Angular 22 (zoneless)**, **[@guiexpert/angular-table](https://gui.expert)**, and **[editlicious-editor](https://krocon.de/products/editlicious/)**. Free and open source under the **MIT License**.

## Features

- **Analyze Websites, PDFs & Documents**
  - **Websites (URL)**: Fetches HTML, linked `<link rel="stylesheet">` files, `@import` rules, `<style>` blocks, inline styles, SVG attributes, and `<meta name="theme-color">` directly via Rust (`reqwest` + `rustls`, no CORS restrictions on desktop).
  - **CSS Custom Properties (`--*`)**: Extracts custom properties with selector & `@media` context, resolving multi-hop `var(--token)` references.
  - **PDF Documents**: Dual vector & raster analysis via `pdfjs-dist` — extracts exact RGB/CMYK/Gray vector paint operators plus dominant rendered colors.
  - **Images & SVG**: Perceptual OKLab k-means++ extraction for PNG, JPG, WebP, GIF, BMP, AVIF, and vector SVG parsing.
  - **Office & Palette Formats**: Extracts theme & inline colors from `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` via `fflate`, plus `.ase` (Adobe Swatch Exchange), `.gpl` (GIMP Palette), `.css`, `.scss`, `.html`, and Design Tokens `.json`.
- **Views & Exports**
  - **Cards**: Large dominant color blocks with HEX, RGB/RGBA, OKLCH, HSLA, Tailwind match, and click-to-copy (`Click`: HEX, `Shift+Click`: RGB, `Alt+Click`: OKLCH).
  - **Stripes**: Full-bleed vertical color columns where colors dominate the canvas.
  - **Table & CSS Vars (`@guiexpert/angular-table`)**: High-density interactive data tables with click-to-copy cells, contrast ratios, hit counts, and variable/source tracking.
  - **Code & Export (`editlicious-editor`)**: Live syntax-highlighted output with inline color swatches for CSS `:root`, Tailwind v4 `@theme`, SCSS, W3C Design Tokens JSON, standalone HTML sheet, CSV, SVG, high-DPI PNG swatch cards, and binary `.ase`.
- **Creative Color Tools**
  - **Color Wheel**: Interactive draggable wheel with 10 harmony rules, OKLCH sliders, locks, undo/redo, and Color Blindness (CVD) simulation.
  - **Extract Theme from Image**: Mood-weighted extraction (`Colorful`, `Bright`, `Muted`, `Deep`, `Dark`, `Dominant`) with draggable live sample pins.
  - **Gradient Studio**: Linear, Radial & Conic gradients with modern CSS interpolation (`in oklch`, `in oklab`, `in srgb`, `in hsl`), image-pin gradient extraction, and PNG/SVG/CSS export.
  - **Contrast Analyzer**: WCAG 2.1 AA/AAA & APCA `Lc` checker, accessible auto-fix suggestions, and a full N×N Palette Contrast Matrix.
  - **Explore**: Searchable curated palettes plus local user-saved palettes.
- **Minimalist Light (`#ffffff`) & Dark (`#000000`) Design**
  - Follows OS preference automatically via `<meta name="color-scheme">` and `light-dark()`, with a persistent one-click Light/Dark toggle.

## Running Locally

### Prerequisites

- Node.js 22+ & `pnpm`
- Rust toolchain (only required for the desktop Tauri 2 build)

### Browser (Web App)

```bash
pnpm install
pnpm start
```

Open `http://localhost:1450`. Every analysis tool (PDF, images, SVG, Office files, pasted HTML/CSS, and all 5 color tools) runs directly in the browser.

### Desktop (macOS, Linux, Windows via Tauri 2)

```bash
pnpm dev
```

Build native installers:

```bash
pnpm tauri build
```

### Verification

```bash
pnpm check
```

Runs Prettier, ESLint, Vitest unit tests, Angular production build, `cargo fmt`, `cargo clippy`, and `cargo test`.

## License

MIT © 2026 Marc Kronberg — see [LICENSE](LICENSE).
