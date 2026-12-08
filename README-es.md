> [English](README.md) · [Deutsch](README-de.md) · [Français](README-fr.md) · **[Español](README-es.md)** · [Polski](README-pl.md) · [Русский](README-ru.md)

<div align="center">
  <img src="public/app-icon.png" alt="Icono de Color Commander" width="84" height="84" />
  <h1>Color Commander</h1>
  <p>
    <strong>Estudio minimalista multiplataforma de escritorio y web para extraer colores y propiedades personalizadas de CSS desde sitios web, PDF, imágenes y documentos — acompañado de herramientas interactivas de paletas, degradados y contraste.</strong>
  </p>

  <p>
    <a href="https://github.com/krocon/color-commander/actions/workflows/ci.yml"><img src="https://github.com/krocon/color-commander/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/krocon/color-commander/releases/latest"><img src="https://img.shields.io/github/v/release/krocon/color-commander?label=release&color=0969da" alt="Última versión" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-00a558" alt="Licencia MIT" /></a>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Angular-22_zoneless-DD0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/platforms-macOS_%7C_Windows_%7C_Linux_%7C_Web-111111" alt="Plataformas" />
  </p>
</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/analyze-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/analyze-light.png" />
    <img src="docs/screenshots/analyze-light.png" alt="Color Commander — Espacio de análisis en modo claro y oscuro" width="100%" />
  </picture>
</p>

<p align="center">
  <sub>Se adapta automáticamente al tema del sistema — lienzos puros <code>#ffffff</code> en modo claro y <code>#000000</code> en modo oscuro con cambio en un clic.</sub>
</p>

---

## Descarga

Los instaladores nativos precompilados para **macOS**, **Windows** y **Linux** están disponibles en la página de **[GitHub Releases](https://github.com/krocon/color-commander/releases/latest)**.

| Plataforma | Paquete | Arquitectura |
| :--- | :--- | :--- |
| **macOS** | `.dmg` | Universal (`Apple Silicon` + `Intel`, macOS 12+) |
| **Windows** | `-setup.exe` (NSIS) / `.msi` | `x64` |
| **Linux** | `.AppImage` / `.deb` / `.rpm` | `x64` |

> **Nota para macOS:** Como la versión de código abierto actualmente no está firmada, macOS Gatekeeper puede mostrar una advertencia en el primer inicio. Abre la aplicación mediante **Clic derecho → Abrir**, o elimina el atributo de cuarentena tras moverla a `/Applications`:
> ```bash
> xattr -cr "/Applications/Color Commander.app"
> ```

---

## Vista general del Estudio

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/color-wheel.png" alt="Rueda cromática y reglas de armonía" />
      <p align="center"><strong>Rueda cromática y armonías</strong><br /><sub>10 reglas de armonía, controles OKLCH, bloqueo, deshacer/rehacer y simulación CVD</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/image-extract.png" alt="Extracción de tema desde imagen con pines arrastrables" />
      <p align="center"><strong>Extractor por pines en imágenes y capturas</strong><br /><sub>6 ambientes perceptuales + pines de muestreo arrastrables en vivo sobre imágenes, PDF y sitios web</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/contrast-analyzer.png" alt="Analizador de contraste WCAG 2.1 y APCA" />
      <p align="center"><strong>Analizador de contraste y matriz</strong><br /><sub>WCAG 2.1 AA/AAA, APCA Lc, sugerencias de corrección automática y matriz N×N interactiva</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/gradient-studio.png" alt="Estudio de degradados OKLCH" />
      <p align="center"><strong>Estudio de degradados</strong><br /><sub>Degradados lineales, radiales y cónicos en <code>oklch</code>, <code>oklab</code>, <code>srgb</code> y <code>hsl</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Vista previa: Exportación de tokens en vivo y muestras de color integradas (Editlicious Editor)</strong></summary>
  <br />
  <img src="docs/screenshots/code-export.png" alt="Vista de Código y Exportación con Editlicious Editor" width="100%" />
</details>

---

## Características

### Análisis de sitios web, PDF, imágenes y documentos

- **Análisis de URL de sitios web (Escritorio, sin CORS):** Obtiene HTML, archivos vinculados `<link rel="stylesheet">`, cadenas `@import`, bloques `<style>`, estilos inline, atributos SVG y `<meta name="theme-color">` directamente en Rust (`reqwest` + `rustls` con proxy del sistema y verificador TLS de la plataforma).
- **Capturas automáticas de sitios web:** Genera una captura renderizada de `1280×800` mediante tu navegador headless instalado localmente (Chrome, Edge, Chromium, Brave o Firefox) para muestrear colores directamente sobre la página renderizada con pines arrastrables.
- **Propiedades personalizadas de CSS (`--*`):** Extrae variables CSS junto con su selector y contexto `@media`, resolviendo referencias `var(--token)` de múltiples niveles.
- **Análisis dual de PDF:** Combina la extracción de operadores vectoriales de pintura (`RGB`, `CMYK`, `Gray`) con el renderizado ráster mediante `pdfjs-dist`.
- **Imágenes y SVG vectoriales:** Agrupación perceptual k-means++ en OKLab para `PNG`, `JPG`, `WebP`, `GIF`, `BMP` y `AVIF`, además de análisis vectorial exacto de SVG.
- **Formatos ofimáticos y de paletas:** Arrastra y suelta `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` (mediante `fflate`), `.ase` (Adobe Swatch Exchange), `.gpl` (paleta de GIMP), `.css`, `.scss`, `.html` y W3C Design Tokens `.json`.

### Vistas de inspección, selección múltiple y exportación

- **Tarjetas y franjas:** Amplios bloques de colores dominantes que muestran HEX, RGB/RGBA, OKLCH, HSLA, etiquetas de propiedades CSS y la coincidencia más cercana de Tailwind v4, con fusión por similitud OKLab `ΔE` y filtrado/ordenación instantáneos.
- **Selección múltiple clásica y copia para correo:** Selecciona subconjuntos de tarjetas (`Click`, `Cmd/Ctrl+Click`, `Shift+Click`, `Cmd/Ctrl+A`, `Invertir`) y cópialos como una cuadrícula HTML enriquecida compatible con **Gmail, Apple Mail y Outlook** (`Cmd/Ctrl+Shift+C`).
- **Tablas de alta densidad (`@guiexpert/angular-table`):** Tablas interactivas de colores y variables CSS con celdas de copia al clic, relaciones de contraste, recuentos de apariciones y seguimiento de variables/fuentes.
- **Código y exportación (`editlicious-editor`):** Salida con resaltado de sintaxis y muestras de color integradas en el margen para **CSS `:root`**, **Tailwind v4 `@theme`**, **SCSS**, **W3C Design Tokens JSON**, hoja de muestras **HTML** independiente, **CSV**, **SVG**, tarjetas **PNG** de alta resolución y archivos binarios **`.ase`**.

### Estudio creativo de color

- **Rueda cromática:** Rueda interactiva arrastrable con 10 reglas de armonía (*Análoga*, *Monocromática*, *Tríada*, *Complementaria*, *Compl. dividida*, *Doble dividida*, *Cuadrada*, *Compuesta*, *Matices*, *Personalizada*), controles deslizantes OKLCH, bloqueo de muestras, deshacer/rehacer y simulación de deficiencia de visión del color (CVD).
- **Extractor de temas de imagen:** Extracción ponderada por ambiente (*Colorido*, *Brillante*, *Suave*, *Profundo*, *Oscuro*, *Dominante*) más modo *Analizado* con pines de muestreo arrastrables en vivo sobre imágenes, vistas previas de PDF, SVG o capturas de sitios web.
- **Estudio de degradados:** Degradados multiparada lineales, radiales y cónicos con interpolación en espacios de color CSS modernos (`in oklch`, `in oklab`, `in srgb`, `in hsl`), extracción por pines desde imagen y exportación a CSS / PNG / SVG.
- **Analizador de contraste:** Comprobador en tiempo real **WCAG 2.1 (AA/AAA)** y **APCA `Lc`** con vistas previas tipográficas/UI, sugerencias automáticas de ajuste de luminosidad y una **matriz de contraste de paleta N×N** interactiva.
- **Explorar:** Paletas curadas con búsqueda y paletas guardadas localmente de forma persistente.

### Interfaz multilingüe y tema adaptativo

- **Interfaz en 6 idiomas:** Localización integrada en **alemán (`de`)**, **inglés (`en`)**, **francés (`fr`)**, **español (`es`)**, **polaco (`pl`)** y **ruso (`ru`)**, con detección automática del idioma `System` del sistema operativo/navegador, cambio instantáneo en vivo sin recargar y respaldo automático en inglés.
- **Modo claro y oscuro adaptativo:** Lienzos puros `#ffffff` en modo claro y `#000000` en modo oscuro que siguen automáticamente la preferencia del sistema con cambio en un clic.

---

## Atajos de teclado (Tarjetas y franjas de análisis)

| Acción | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Seleccionar una tarjeta | `Click` | `Click` |
| Alternar tarjeta en la selección | `⌘ + Click` | `Ctrl + Click` |
| Seleccionar rango de tarjetas | `Shift + Click` | `Shift + Click` |
| Copiar HEX | `Double-Click` | `Double-Click` |
| Copiar OKLCH | `⌥ + Click` | `Alt + Click` |
| Seleccionar todas las tarjetas visibles | `⌘ + A` | `Ctrl + A` |
| Invertir selección | `⌘ + Shift + I` | `Ctrl + Shift + I` |
| Copiar HTML enriquecido (Gmail / Mail) | `⌘ + Shift + C` | `Ctrl + Shift + C` |
| Limpiar selección | `Esc` | `Esc` |

---

## Stack tecnológico

| Capa | Tecnología |
| :--- | :--- |
| **Contenedor de escritorio** | [Tauri 2](https://v2.tauri.app) (Rust `edition 2024`, `reqwest` + `rustls`, `rfd`) |
| **Frontend** | [Angular 22](https://angular.dev) (standalone, zoneless, signals, OnPush) |
| **Tablas de datos** | [@guiexpert/angular-table](https://gui.expert) |
| **Editor de código** | [editlicious-editor](https://krocon.de/products/editlicious/) |
| **Análisis de documentos** | `pdfjs-dist` (PDF), `fflate` (OOXML / ODF) |
| **Pruebas y calidad** | Vitest, ESLint, Prettier, `cargo fmt`, `cargo clippy`, `cargo test` |

---

## Compilar desde el código fuente

### Requisitos previos

- **Node.js** 22+ (o 24) y **pnpm** 10+
- Cadena de herramientas de **Rust** (`1.93+`, necesaria solo para la app de escritorio nativa)
- Para compilaciones de escritorio en Linux: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `pkg-config`

### Ejecutar como aplicación web

```bash
pnpm install
pnpm start
```

Abre `http://localhost:1450`. El análisis de PDF, imágenes, SVG, Office, HTML/CSS pegado y las 5 herramientas del estudio se ejecutan íntegramente en el lado del cliente en el navegador.

### Ejecutar como aplicación de escritorio (Tauri 2)

```bash
pnpm dev
```

Compilar instaladores nativos para tu sistema operativo:

```bash
pnpm tauri build
```

### Suite completa de verificación

```bash
pnpm check
```

Ejecuta la comprobación de Prettier, ESLint, pruebas unitarias de Vitest, compilación de producción de Angular, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` y `cargo test`.

---

## Licencia

MIT © 2026 Marc Kronberg — consulta [LICENSE](LICENSE).
