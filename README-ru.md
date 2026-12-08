> [English](README.md) · [Deutsch](README-de.md) · [Français](README-fr.md) · [Español](README-es.md) · [Polski](README-pl.md) · **[Русский](README-ru.md)**

<div align="center">
  <img src="public/app-icon.png" alt="Иконка Color Commander" width="84" height="84" />
  <h1>Color Commander</h1>
  <p>
    <strong>Минималистичная кроссплатформенная настольная и веб-студия для извлечения цветов и пользовательских CSS-свойств из веб-сайтов, PDF, изображений и документов — в сочетании с интерактивными инструментами для палитр, градиентов и проверки контрастности.</strong>
  </p>

  <p>
    <a href="https://github.com/krocon/color-commander/actions/workflows/ci.yml"><img src="https://github.com/krocon/color-commander/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/krocon/color-commander/releases/latest"><img src="https://img.shields.io/github/v/release/krocon/color-commander?label=release&color=0969da" alt="Последний релиз" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-00a558" alt="Лицензия MIT" /></a>
    <img src="https://img.shields.io/badge/Tauri-2-24C8DB?logo=tauri&logoColor=white" alt="Tauri 2" />
    <img src="https://img.shields.io/badge/Angular-22_zoneless-DD0031?logo=angular&logoColor=white" alt="Angular 22" />
    <img src="https://img.shields.io/badge/platforms-macOS_%7C_Windows_%7C_Linux_%7C_Web-111111" alt="Платформы" />
  </p>
</div>

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/analyze-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/analyze-light.png" />
    <img src="docs/screenshots/analyze-light.png" alt="Color Commander — Рабочая область анализа в светлой и тёмной темах" width="100%" />
  </picture>
</p>

<p align="center">
  <sub>Автоматически подстраивается под системную тему — чисто белое полотно <code>#ffffff</code> и чисто чёрное <code>#000000</code> с переключением в один клик.</sub>
</p>

---

## Загрузка

Готовые нативные установщики для **macOS**, **Windows** и **Linux** доступны на странице **[GitHub Releases](https://github.com/krocon/color-commander/releases/latest)**.

| Платформа | Пакет | Архитектура |
| :--- | :--- | :--- |
| **macOS** | `.dmg` | Универсальная (`Apple Silicon` + `Intel`, macOS 12+) |
| **Windows** | `-setup.exe` (NSIS) / `.msi` | `x64` |
| **Linux** | `.AppImage` / `.deb` / `.rpm` | `x64` |

> **Примечание для macOS:** Поскольку релиз с открытым исходным кодом в данный момент не подписан, macOS Gatekeeper может показать предупреждение при первом запуске. Откройте приложение через **Правый клик → Открыть** или снимите флаг карантина после переноса в `/Applications`:
> ```bash
> xattr -cr "/Applications/Color Commander.app"
> ```

---

## Обзор студии

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/color-wheel.png" alt="Цветовой круг и правила гармонии" />
      <p align="center"><strong>Цветовой круг и гармонии</strong><br /><sub>10 правил гармонии, ползунки OKLCH, блокировка, отмена/повтор и симуляция CVD</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/image-extract.png" alt="Извлечение темы из изображения с перетаскиваемыми маркерами" />
      <p align="center"><strong>Извлечение маркерами с изображений и скриншотов</strong><br /><sub>6 перцептивных настроений + перетаскиваемые маркеры отбора в реальном времени на изображениях, PDF и сайтах</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/contrast-analyzer.png" alt="Анализатор контрастности WCAG 2.1 и APCA" />
      <p align="center"><strong>Анализатор контрастности и матрица</strong><br /><sub>WCAG 2.1 AA/AAA, APCA Lc, автоподбор исправлений и кликабельная матрица N×N</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/gradient-studio.png" alt="Студия градиентов OKLCH" />
      <p align="center"><strong>Студия градиентов</strong><br /><sub>Линейные, радиальные и конические градиенты в <code>oklch</code>, <code>oklab</code>, <code>srgb</code> и <code>hsl</code></sub></p>
    </td>
  </tr>
</table>

<details>
  <summary><strong>Предпросмотр: Экспорт токенов в реальном времени и встроенные образцы цветов (Editlicious Editor)</strong></summary>
  <br />
  <img src="docs/screenshots/code-export.png" alt="Режим Код и экспорт с Editlicious Editor" width="100%" />
</details>

---

## Возможности

### Анализ веб-сайтов, PDF, изображений и документов

- **Анализ URL веб-сайтов (Desktop, без ограничений CORS):** Загружает HTML, подключённые `<link rel="stylesheet">`, цепочки `@import`, блоки `<style>`, встроенные стили, атрибуты SVG и `<meta name="theme-color">` напрямую через Rust (`reqwest` + `rustls` с системным прокси и нативным TLS-верификатором).
- **Автоматические скриншоты сайтов:** Делает отрендеренный скриншот `1280×800` через локально установленный headless-браузер (Chrome, Edge, Chromium, Brave или Firefox), чтобы вы могли снимать цвета прямо с отрендеренной страницы с помощью перетаскиваемых маркеров.
- **Пользовательские CSS-свойства (`--*`):** Извлекает CSS-переменные вместе с селектором и контекстом `@media`, разрешая многоуровневые ссылки `var(--token)`.
- **Двойной анализ PDF:** Объединяет извлечение векторных операторов отрисовки (`RGB`, `CMYK`, `Gray`) с растровым рендерингом через `pdfjs-dist`.
- **Изображения и векторный SVG:** Перцептивная кластеризация k-means++ в OKLab для `PNG`, `JPG`, `WebP`, `GIF`, `BMP` и `AVIF`, а также точный векторный разбор SVG.
- **Офисные форматы и палитры:** Перетаскивание `.docx`, `.pptx`, `.xlsx`, `.odt`, `.odp` (через `fflate`), `.ase` (Adobe Swatch Exchange), `.gpl` (палитра GIMP), `.css`, `.scss`, `.html` и W3C Design Tokens `.json`.

### Режимы просмотра, множественный выбор и экспорт

- **Карточки и полосы:** Крупные блоки доминирующих цветов с отображением HEX, RGB/RGBA, OKLCH, HSLA, меток CSS-переменных и ближайшего совпадения в Tailwind v4, с объединением похожих цветов по OKLab `ΔE` и мгновенной фильтрацией/сортировкой.
- **Классический множественный выбор и копирование для почты:** Выделяйте наборы плиток (`Click`, `Cmd/Ctrl+Click`, `Shift+Click`, `Cmd/Ctrl+A`, `Инвертировать`) и копируйте их в виде совместимой с почтовыми клиентами HTML-сетки образцов для **Gmail, Apple Mail и Outlook** (`Cmd/Ctrl+Shift+C`).
- **Высокоплотные таблицы (`@guiexpert/angular-table`):** Интерактивные таблицы цветов и CSS-переменных с копированием ячеек по клику, коэффициентами контрастности, счётчиками вхождений и отслеживанием переменных/источников.
- **Код и экспорт (`editlicious-editor`):** Вывод с подсветкой синтаксиса и встроенными цветовыми образцами на полях для **CSS `:root`**, **Tailwind v4 `@theme`**, **SCSS**, **W3C Design Tokens JSON**, автономной **HTML-карты образцов**, **CSV**, **SVG**, карточек **PNG** высокого разрешения и бинарного формата **`.ase`**.

### Креативная цветовая студия

- **Цветовой круг:** Интерактивный перетаскиваемый круг с 10 правилами гармонии (*Аналогичная*, *Монохромная*, *Триада*, *Комплементарная*, *Расщеплённо-компл.*, *Двойная расщеплённая*, *Квадрат*, *Составная*, *Оттенки*, *Пользовательская*), ползунками OKLCH, фиксацией образцов, отменой/повтором и симуляцией нарушений цветового зрения (CVD).
- **Извлечение темы из изображений:** Взвешенное по настроению извлечение (*Красочная*, *Яркая*, *Приглушённая*, *Глубокая*, *Тёмная*, *Доминирующая*) и режим *Анализ* с перетаскиваемыми маркерами отбора в реальном времени поверх изображений, превью PDF, SVG и скриншотов сайтов.
- **Студия градиентов:** Линейные, радиальные и конические многоступенчатые градиенты с интерполяцией в современных цветовых пространствах CSS (`in oklch`, `in oklab`, `in srgb`, `in hsl`), извлечением цветов маркерами с изображения и экспортом в CSS / PNG / SVG.
- **Анализатор контрастности:** Проверка в реальном времени по **WCAG 2.1 (AA/AAA)** и **APCA `Lc`** с предпросмотром типографики и UI-элементов, автоматическими предложениями по корректировке светлоты и интерактивной **матрицей контрастности палитры N×N**.
- **Обзор палитр:** Кураторские палитры с поиском, а также локальное сохранение собственных палитр пользователя.

### Многоязычный интерфейс и адаптивная тема

- **Интерфейс на 6 языках:** Встроенная локализация на **немецкий (`de`)**, **английский (`en`)**, **французский (`fr`)**, **испанский (`es`)**, **польский (`pl`)** и **русский (`ru`)** языки с автоматическим определением языка `System` операционной системы/браузера, мгновенным переключением на лету без перезагрузки и резервным переходом на английский язык.
- **Адаптивные светлая и тёмная темы:** Чистые полотна `#ffffff` (светлая) и `#000000` (тёмная), автоматически следующие системной теме, с переключением в один клик.

---

## Горячие клавиши (Карточки и полосы анализа)

| Действие | macOS | Windows / Linux |
| :--- | :--- | :--- |
| Выбрать одну плитку | `Click` | `Click` |
| Добавить / убрать плитку из выделения | `⌘ + Click` | `Ctrl + Click` |
| Выбрать диапазон плиток | `Shift + Click` | `Shift + Click` |
| Копировать HEX | `Double-Click` | `Double-Click` |
| Копировать OKLCH | `⌥ + Click` | `Alt + Click` |
| Выбрать все видимые плитки | `⌘ + A` | `Ctrl + A` |
| Инвертировать выделение | `⌘ + Shift + I` | `Ctrl + Shift + I` |
| Копировать форматированный HTML (Gmail / Mail) | `⌘ + Shift + C` | `Ctrl + Shift + C` |
| Снять выделение | `Esc` | `Esc` |

---

## Технологический стек

| Слой | Технологии |
| :--- | :--- |
| **Настольная оболочка** | [Tauri 2](https://v2.tauri.app) (Rust `edition 2024`, `reqwest` + `rustls`, `rfd`) |
| **Фронтенд** | [Angular 22](https://angular.dev) (standalone, zoneless, signals, OnPush) |
| **Таблицы данных** | [@guiexpert/angular-table](https://gui.expert) |
| **Редактор кода** | [editlicious-editor](https://krocon.de/products/editlicious/) |
| **Разбор документов** | `pdfjs-dist` (PDF), `fflate` (OOXML / ODF) |
| **Тестирование и качество** | Vitest, ESLint, Prettier, `cargo fmt`, `cargo clippy`, `cargo test` |

---

## Сборка из исходного кода

### Требования

- **Node.js** 22+ (или 24) и **pnpm** 10+
- Инструментарий **Rust** (`1.93+`, требуется только для нативного настольного приложения)
- Для настольных сборок под Linux: `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `patchelf`, `pkg-config`

### Запуск как веб-приложения

```bash
pnpm install
pnpm start
```

Откройте `http://localhost:1450`. Анализ PDF, изображений, SVG, офисных документов, вставленного HTML/CSS и все 5 инструментов студии работают полностью на стороне клиента в браузере.

### Запуск как настольного приложения (Tauri 2)

```bash
pnpm dev
```

Сборка нативных установщиков для вашей ОС:

```bash
pnpm tauri build
```

### Полная проверка проекта

```bash
pnpm check
```

Запускает проверку Prettier, ESLint, модульные тесты Vitest, продакшен-сборку Angular, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings` и `cargo test`.

---

## Лицензия

MIT © 2026 Marc Kronberg — см. [LICENSE](LICENSE).
