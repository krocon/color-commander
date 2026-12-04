import { ColorInfo, CssVariableEntry, Rgba } from '../color/color.models';
import {
  buildColorInfo,
  CSS_NAMED_COLORS,
  formatHex,
  formatHexAlpha,
  formatHsl,
  formatOklch,
  formatRgb,
  parseColor,
  rgbToOklch,
} from '../color/color-math';

interface ColorAccumulator {
  rgba: Rgba;
  count: number;
  sources: Set<string>;
  variables: Set<string>;
}

export interface CssExtractionOutput {
  readonly colors: readonly ColorInfo[];
  readonly cssVariables: readonly CssVariableEntry[];
  readonly totalMatches: number;
}

interface RawVarDecl {
  selector: string;
  name: string;
  rawValue: string;
  source: string;
  mediaQuery?: string;
}

// Matches hex colors (#rgb, #rgba, #rrggbb, #rrggbbaa) and functional colors (rgb/hsl/hwb/oklch/oklab/color)
const COLOR_TOKEN_RE =
  /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b|(?:rgba?|hsla?|hwb|oklch|oklab|color)\(\s*[^()]{3,90}\)/gi;

const COLOR_PROPERTY_RE =
  /(?:^|[\s;{])(color|background|background-color|border|border-color|border-top-color|border-right-color|border-bottom-color|border-left-color|outline|outline-color|fill|stroke|stop-color|accent-color|caret-color|text-decoration-color|box-shadow|text-shadow|column-rule-color)\s*:\s*([^;{}]+)/gi;

function stripCssComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, ' ');
}

function addColor(
  acc: Map<string, ColorAccumulator>,
  rgba: Rgba,
  source: string,
  variableName?: string,
): void {
  // Skip completely invisible rgba(0, 0, 0, 0) unless explicitly tied to a variable
  if (rgba.a <= 0.001 && !variableName) {
    return;
  }
  const key = formatHexAlpha(rgba);
  let entry = acc.get(key);
  if (!entry) {
    entry = { rgba, count: 0, sources: new Set(), variables: new Set() };
    acc.set(key, entry);
  }
  entry.count += 1;
  if (source && entry.sources.size < 10) {
    entry.sources.add(source);
  }
  if (variableName && entry.variables.size < 10) {
    entry.variables.add(variableName);
  }
}

/** Walks CSS blocks cleanly (supporting nested @media / @supports / @layer / CSS nesting) to collect custom properties and color declarations. */
function parseCssBlock(
  css: string,
  sourceLabel: string,
  rawVars: RawVarDecl[],
  acc: Map<string, ColorAccumulator>,
  parentMedia?: string,
): number {
  const clean = stripCssComments(css);
  let totalMatches = 0;
  let i = 0;
  const len = clean.length;

  const extractDecls = (declsText: string, selector: string, media?: string) => {
    const parts = declsText.split(';');
    for (const part of parts) {
      const colonIdx = part.indexOf(':');
      if (colonIdx <= 0) continue;
      const prop = part.slice(0, colonIdx).trim();
      const val = part
        .slice(colonIdx + 1)
        .replace(/!important\s*$/i, '')
        .trim();
      if (!val) continue;

      if (prop.startsWith('--')) {
        rawVars.push({
          selector: selector || ':root',
          name: prop,
          rawValue: val,
          source: sourceLabel,
          mediaQuery: media,
        });
        continue;
      }

      // Extract functional & hex tokens in any CSS declaration
      COLOR_TOKEN_RE.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = COLOR_TOKEN_RE.exec(val)) !== null) {
        const parsed = parseColor(m[0]);
        if (parsed) {
          addColor(acc, parsed, `${sourceLabel} · ${prop}`);
          totalMatches++;
        }
      }

      // Also check CSS named colors for known color-bearing properties
      if (
        /^(color|background(?:-color)?|border(?:-[a-z]+)?-color|fill|stroke|stop-color|outline-color|accent-color)$/i.test(
          prop,
        )
      ) {
        for (const word of val.split(/[\s,/()]+/)) {
          const lower = word.trim().toLowerCase();
          if (lower && CSS_NAMED_COLORS[lower]) {
            const parsed = parseColor(lower);
            if (parsed) {
              addColor(acc, parsed, `${sourceLabel} · ${prop}`);
              totalMatches++;
            }
          }
        }
      }
    }
  };

  while (i < len) {
    // Find next `{` or `;`
    let headerStart = i;
    while (headerStart < len && /\s/.test(clean[headerStart])) headerStart++;
    if (headerStart >= len) break;

    let bracePos = -1;
    let semiPos = -1;
    let inStr: string | null = null;
    for (let j = headerStart; j < len; j++) {
      const ch = clean[j];
      if (inStr) {
        if (ch === '\\') {
          j++;
        } else if (ch === inStr) {
          inStr = null;
        }
        continue;
      }
      if (ch === '"' || ch === "'") {
        inStr = ch;
      } else if (ch === '{') {
        bracePos = j;
        break;
      } else if (ch === ';') {
        semiPos = j;
        break;
      }
    }

    if (semiPos >= 0 && (bracePos < 0 || semiPos < bracePos)) {
      // Top-level statement (e.g. @import or loose declaration)
      const stmt = clean.slice(headerStart, semiPos).trim();
      if (stmt.startsWith('--') || stmt.includes(':')) {
        extractDecls(stmt, ':root', parentMedia);
      }
      i = semiPos + 1;
      continue;
    }

    if (bracePos < 0) {
      // Trailing declarations without braces (e.g. pasted snippets)
      extractDecls(clean.slice(headerStart), ':root', parentMedia);
      break;
    }

    const header = clean.slice(headerStart, bracePos).trim().replace(/\s+/g, ' ');
    // Find matching closing brace
    let depth = 1;
    let bodyEnd = bracePos + 1;
    inStr = null;
    while (bodyEnd < len && depth > 0) {
      const ch = clean[bodyEnd];
      if (inStr) {
        if (ch === '\\') {
          bodyEnd += 2;
          continue;
        }
        if (ch === inStr) inStr = null;
      } else if (ch === '"' || ch === "'") {
        inStr = ch;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) break;
      }
      bodyEnd++;
    }

    const body = clean.slice(bracePos + 1, bodyEnd);
    i = bodyEnd + 1;

    if (/^@(media|supports|layer|container|document|scope)\b/i.test(header)) {
      const nextMedia = parentMedia ? `${parentMedia} & ${header}` : header;
      totalMatches += parseCssBlock(body, sourceLabel, rawVars, acc, nextMedia);
    } else if (/^@keyframes\b/i.test(header)) {
      totalMatches += parseCssBlock(body, sourceLabel, rawVars, acc, parentMedia);
    } else if (/^@/.test(header)) {
      // @font-face, @property, @theme, etc.
      extractDecls(body, header, parentMedia);
    } else {
      // Regular style rule (may also contain nested CSS rules)
      if (body.includes('{')) {
        // Split immediate declarations from nested blocks
        const flatDecls: string[] = [];
        let cursor = 0;
        let subDepth = 0;
        let nestedStart = -1;
        for (let k = 0; k < body.length; k++) {
          if (body[k] === '{') {
            if (subDepth === 0) {
              // Find start of nested selector after last `;` or `}`
              const before = body.slice(cursor, k);
              const splitAt = Math.max(before.lastIndexOf(';'), before.lastIndexOf('}'));
              if (splitAt >= 0) {
                flatDecls.push(before.slice(0, splitAt + 1));
                nestedStart = cursor + splitAt + 1;
              } else {
                nestedStart = cursor;
              }
            }
            subDepth++;
          } else if (body[k] === '}') {
            subDepth--;
            if (subDepth === 0 && nestedStart >= 0) {
              totalMatches += parseCssBlock(
                body.slice(nestedStart, k + 1),
                sourceLabel,
                rawVars,
                acc,
                parentMedia,
              );
              cursor = k + 1;
              nestedStart = -1;
            }
          }
        }
        if (cursor < body.length) {
          flatDecls.push(body.slice(cursor));
        }
        extractDecls(flatDecls.join(';'), header, parentMedia);
      } else {
        extractDecls(body, header, parentMedia);
      }
    }
  }

  return totalMatches;
}

/** Resolves CSS Custom Properties including multi-hop `var(--other, fallback)` chains. */
function resolveCssVariables(
  rawVars: readonly RawVarDecl[],
  acc: Map<string, ColorAccumulator>,
): { variables: CssVariableEntry[]; resolvedCount: number } {
  const byName = new Map<string, string>();
  for (const decl of rawVars) {
    if (!byName.has(decl.name)) {
      byName.set(decl.name, decl.rawValue);
    }
  }

  const resolveValue = (value: string, depth = 0): Rgba | null => {
    if (depth > 8) return null;
    const direct = parseColor(value);
    if (direct) return direct;

    // Handle bare HSL/RGB channel triples commonly used in Tailwind/shadcn (e.g. `222.2 84% 4.9%`)
    const bareHsl = /^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%$/.exec(value.trim());
    if (bareHsl) {
      return parseColor(`hsl(${bareHsl[1]} ${bareHsl[2]}% ${bareHsl[3]}%)`);
    }
    const bareRgb = /^(\d{1,3})[,\s]+(\d{1,3})[,\s]+(\d{1,3})$/.exec(value.trim());
    if (bareRgb) {
      const nums = [Number(bareRgb[1]), Number(bareRgb[2]), Number(bareRgb[3])];
      if (nums.every((n) => n >= 0 && n <= 255)) {
        return { r: nums[0], g: nums[1], b: nums[2], a: 1 };
      }
    }

    // Resolve `var(--token)` or `var(--token, fallback)`
    const varMatch = /^var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*(.+))?\)$/.exec(value.trim());
    if (varMatch) {
      const refName = varMatch[1];
      const fallback = varMatch[2]?.trim();
      const target = byName.get(refName);
      if (target) {
        const res = resolveValue(target, depth + 1);
        if (res) return res;
      }
      if (fallback) {
        return resolveValue(fallback, depth + 1);
      }
    }

    // Handle `light-dark(a, b)` -> extract first color for primary swatch
    const ldMatch = /^light-dark\(\s*([^,]+),\s*([^)]+)\)$/.exec(value.trim());
    if (ldMatch) {
      return (
        resolveValue(ldMatch[1].trim(), depth + 1) ?? resolveValue(ldMatch[2].trim(), depth + 1)
      );
    }

    return null;
  };

  const variables: CssVariableEntry[] = [];
  const seenKey = new Set<string>();
  let resolvedCount = 0;

  for (const decl of rawVars) {
    const resolved = resolveValue(decl.rawValue);
    if (!resolved) continue;
    const dedupeKey = `${decl.selector}|${decl.mediaQuery ?? ''}|${decl.name}|${formatHexAlpha(resolved)}`;
    if (seenKey.has(dedupeKey)) continue;
    seenKey.add(dedupeKey);

    const oklch = rgbToOklch(resolved);
    variables.push({
      id: `${variables.length}-${decl.name}`,
      selector: decl.selector,
      name: decl.name,
      rawValue: decl.rawValue,
      resolvedHex: formatHex(resolved),
      resolvedRgba: resolved,
      oklchString: formatOklch(oklch),
      rgbString: formatRgb(resolved),
      hslString: formatHsl(resolved),
      source: decl.source,
      mediaQuery: decl.mediaQuery,
    });
    addColor(acc, resolved, decl.selector, decl.name);
    resolvedCount++;
  }

  return { variables, resolvedCount };
}

/** Extracts colors and CSS custom properties from CSS text, HTML, and/or external stylesheets. */
export function extractFromWebContent(input: {
  html?: string;
  stylesheets?: readonly { url: string; css: string }[];
  themeColor?: string | null;
  sourceLabel?: string;
}): CssExtractionOutput {
  const acc = new Map<string, ColorAccumulator>();
  const rawVars: RawVarDecl[] = [];
  let totalMatches = 0;

  if (input.themeColor) {
    const parsed = parseColor(input.themeColor);
    if (parsed) {
      addColor(acc, parsed, 'meta[name="theme-color"]');
      totalMatches++;
    }
  }

  if (input.html) {
    // 1. <style> blocks inside HTML/SVG
    const styleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let sm: RegExpExecArray | null;
    let styleIdx = 0;
    while ((sm = styleRe.exec(input.html)) !== null) {
      styleIdx++;
      totalMatches += parseCssBlock(sm[1], `<style #${styleIdx}>`, rawVars, acc);
    }

    // 2. Inline style="..." attributes
    const inlineRe = /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    let im: RegExpExecArray | null;
    while ((im = inlineRe.exec(input.html)) !== null) {
      const styleVal = im[1] ?? im[2] ?? '';
      totalMatches += parseCssBlock(`inline { ${styleVal} }`, 'inline style', rawVars, acc);
    }

    // 3. SVG / HTML color attributes: fill, stroke, stop-color, bgcolor, color
    const attrRe =
      /\b(fill|stroke|stop-color|flood-color|lighting-color|bgcolor)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(input.html)) !== null) {
      const attrName = am[1].toLowerCase();
      const attrVal = (am[2] ?? am[3] ?? '').trim();
      if (!attrVal || attrVal === 'none' || attrVal.startsWith('url(')) continue;
      const parsed = parseColor(attrVal);
      if (parsed) {
        addColor(acc, parsed, `svg:${attrName}`);
        totalMatches++;
      }
    }
  }

  // 4. Linked / standalone stylesheets
  for (const sheet of input.stylesheets ?? []) {
    const shortName = shortUrlName(sheet.url) || input.sourceLabel || 'stylesheet';
    totalMatches += parseCssBlock(sheet.css, shortName, rawVars, acc);
  }

  const { variables, resolvedCount } = resolveCssVariables(rawVars, acc);
  totalMatches += resolvedCount;

  const colors = Array.from(acc.values())
    .sort((a, b) => b.count - a.count)
    .map((entry) =>
      buildColorInfo(entry.rgba, {
        count: entry.count,
        sources: Array.from(entry.sources),
        variables: Array.from(entry.variables),
      }),
    );

  return { colors, cssVariables: variables, totalMatches };
}

/** Extracts colors from arbitrary text (JSON tokens, SCSS, Markdown, CSS snippets, palette lists). */
export function extractFromPlainCode(text: string, sourceLabel = 'code'): CssExtractionOutput {
  // If it looks like HTML/SVG, run full web extractor first
  if (/<(?:html|head|body|svg|style|div|path|rect)\b/i.test(text)) {
    const web = extractFromWebContent({ html: text, sourceLabel });
    if (web.colors.length > 0 || web.cssVariables.length > 0) {
      return web;
    }
  }

  // If it has CSS blocks or custom properties, parse with CSS parser
  if (/--[a-zA-Z0-9_-]+\s*:|\{[\s\S]*:[\s\S]*\}/.test(text)) {
    const cssRes = extractFromWebContent({
      stylesheets: [{ url: sourceLabel, css: text }],
      sourceLabel,
    });
    if (cssRes.colors.length > 0 || cssRes.cssVariables.length > 0) {
      return cssRes;
    }
  }

  // Fallback: scan every color token (JSON design tokens, SCSS $vars, lists of hex/rgb/oklch)
  const acc = new Map<string, ColorAccumulator>();
  let totalMatches = 0;

  // Check for SCSS `$var: <color>` or JSON `"token": "#hex"`
  const keyValRe = /(?:\$([a-zA-Z0-9_-]+)|"([^"]{1,48})")\s*:\s*"?([^"\n;,}]+)"?/g;
  let km: RegExpExecArray | null;
  while ((km = keyValRe.exec(text)) !== null) {
    const key = km[1] ? `$${km[1]}` : km[2];
    const val = km[3].trim();
    const parsed = parseColor(val);
    if (parsed) {
      addColor(acc, parsed, sourceLabel, key);
      totalMatches++;
    }
  }

  // Also scan any standalone color expressions
  COLOR_TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = COLOR_TOKEN_RE.exec(text)) !== null) {
    const parsed = parseColor(m[0]);
    if (parsed) {
      addColor(acc, parsed, sourceLabel);
      totalMatches++;
    }
  }

  // Also scan CSS property lines without braces
  COLOR_PROPERTY_RE.lastIndex = 0;
  while ((m = COLOR_PROPERTY_RE.exec(text)) !== null) {
    const parsed = parseColor(m[2].trim());
    if (parsed) {
      addColor(acc, parsed, `${sourceLabel} · ${m[1]}`);
      totalMatches++;
    }
  }

  const colors = Array.from(acc.values())
    .sort((a, b) => b.count - a.count)
    .map((entry) =>
      buildColorInfo(entry.rgba, {
        count: entry.count,
        sources: Array.from(entry.sources),
        variables: Array.from(entry.variables),
      }),
    );

  return { colors, cssVariables: [], totalMatches };
}

function shortUrlName(url: string): string {
  try {
    const u = new URL(url);
    const seg = u.pathname.split('/').filter(Boolean).pop();
    return seg || u.hostname;
  } catch {
    return url.split('/').pop() || url;
  }
}
