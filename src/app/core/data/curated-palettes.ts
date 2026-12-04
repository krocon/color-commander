import { CuratedPalette } from '../color/color.models';

/** Built-in curated palettes for the Explore view. */
export const CURATED_PALETTES: readonly CuratedPalette[] = [
  {
    id: 'swiss-signal',
    name: 'Swiss International',
    category: 'Minimal',
    tags: ['minimal', 'editorial', 'bauhaus', 'high-contrast'],
    colors: ['#111111', '#f4f4f0', '#e63926', '#0969da', '#f5b700'],
  },
  {
    id: 'adobe-berry-teal',
    name: 'Berry & Pine Studio',
    category: 'Editorial',
    tags: ['vibrant', 'editorial', 'contrast', 'fashion'],
    colors: ['#424242', '#ff98bb', '#ba1650', '#cccccc', '#056c5c'],
  },
  {
    id: 'github-primer',
    name: 'Primer Clean UI',
    category: 'UI System',
    tags: ['ui', 'minimal', 'accessible', 'blue'],
    colors: ['#1f2328', '#59636e', '#0969da', '#ddf4ff', '#f6f8fa'],
  },
  {
    id: 'bauhaus-primary',
    name: 'Dessau 1925',
    category: 'Bauhaus',
    tags: ['bauhaus', 'primary', 'bold', 'poster'],
    colors: ['#181818', '#f2efe9', '#d62828', '#0047ab', '#f4b400'],
  },
  {
    id: 'nordic-fjord',
    name: 'Nordic Fjord',
    category: 'Nordic',
    tags: ['nordic', 'calm', 'cool', 'minimal'],
    colors: ['#1b263b', '#415a77', '#778da9', '#d8e2dc', '#e07a5f'],
  },
  {
    id: 'kyoto-moss',
    name: 'Kyoto Moss & Ink',
    category: 'Earth',
    tags: ['earth', 'japanese', 'calm', 'organic'],
    colors: ['#1c1f1a', '#3d4f3a', '#7c8c6e', '#d9d2c5', '#b85c38'],
  },
  {
    id: 'terracotta-sun',
    name: 'Terracotta Noon',
    category: 'Earth',
    tags: ['warm', 'earth', 'editorial', 'brand'],
    colors: ['#2b1e1a', '#9c4221', '#d96b43', '#f2c59f', '#faf3eb'],
  },
  {
    id: 'cobalt-electric',
    name: 'Klein & Lime',
    category: 'Vibrant',
    tags: ['vibrant', 'neon', 'bold', 'modern'],
    colors: ['#0b0d17', '#002fa7', '#3b82f6', '#d9f99d', '#f8fafc'],
  },
  {
    id: 'monochrome-ink',
    name: 'Archival Monochrome',
    category: 'Minimal',
    tags: ['monochrome', 'minimal', 'typography', 'accessible'],
    colors: ['#000000', '#262626', '#666666', '#d4d4d4', '#ffffff'],
  },
  {
    id: 'pastel-atelier',
    name: 'Atelier Pastel',
    category: 'Pastel',
    tags: ['pastel', 'soft', 'calm', 'illustration'],
    colors: ['#333138', '#f4acb7', '#ffd6a5', '#caffbf', '#a0c4ff'],
  },
  {
    id: 'midnight-cyber',
    name: 'Obsidian Terminal',
    category: 'Dark UI',
    tags: ['dark', 'ui', 'neon', 'code'],
    colors: ['#09090b', '#18181b', '#22d3ee', '#a855f7', '#f43f5e'],
  },
  {
    id: 'emerald-editorial',
    name: 'Botanical Print',
    category: 'Editorial',
    tags: ['editorial', 'green', 'luxury', 'accessible'],
    colors: ['#06281f', '#0d5c46', '#10b981', '#e8f5ee', '#f59e0b'],
  },
  {
    id: 'brutalist-signal',
    name: 'Raw Brutalist',
    category: 'Vibrant',
    tags: ['brutalist', 'high-contrast', 'bold', 'poster'],
    colors: ['#000000', '#ffffff', '#ff3b00', '#ffee00', '#0000ff'],
  },
  {
    id: 'vesper-plum',
    name: 'Vesper Plum',
    category: 'Dark UI',
    tags: ['dark', 'warm', 'purple', 'brand'],
    colors: ['#140d1b', '#3b1c54', '#8b5cf6', '#f472b6', '#fef2f2'],
  },
  {
    id: 'wcag-safe',
    name: 'Accessible Editorial AAA',
    category: 'UI System',
    tags: ['accessible', 'ui', 'high-contrast', 'clean'],
    colors: ['#0f172a', '#1d4ed8', '#047857', '#b91c1c', '#ffffff'],
  },
  {
    id: 'desert-dusk',
    name: 'Mojave Dusk',
    category: 'Pastel',
    tags: ['warm', 'sunset', 'gradient', 'calm'],
    colors: ['#22223b', '#4a4e69', '#9a8c98', '#c9ada7', '#f2e9e4'],
  },
];

/** Sample CSS & Design System tokens so designers can explore every feature immediately on startup. */
export const SAMPLE_DESIGN_SYSTEM_CSS = `/* Sample Design System — Primer & Editorial Tokens */
:root {
  --surface-canvas: #ffffff;
  --surface-subtle: #f6f8fa;
  --surface-muted: #e6eaef;
  --border-default: #d1d9e0;
  --ink-primary: #1f2328;
  --ink-secondary: #25292e;
  --ink-muted: #59636e;
  --accent-primary: #0969da;
  --accent-tint: #ddf4ff;
  --accent-signal: #e63946;
  --accent-emerald: oklch(62.7% 0.17 155);
  --accent-amber: hsl(42 96% 48%);
  --overlay-subtle: rgba(129, 139, 152, 0.12);
}

[data-theme="dark"] {
  --surface-canvas: #0d1117;
  --surface-subtle: #161b22;
  --border-default: #30363d;
  --ink-primary: #f0f6fc;
  --accent-primary: #4493f8;
}

.hero-banner {
  background: linear-gradient(135deg, var(--accent-primary), #7c3aed);
  color: var(--surface-canvas);
  border-bottom: 1px solid var(--border-default);
}

.badge-ok {
  background-color: var(--accent-emerald);
  color: #ffffff;
}
`;
