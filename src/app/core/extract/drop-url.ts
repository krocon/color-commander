export type DropDragKind = 'url' | 'file' | 'mixed' | 'text';

const URL_MIME_TYPES = new Set(['text/uri-list', 'text/x-moz-url', 'url', 'public.url']);
const FILE_MIME_TYPES = new Set(['files', 'application/x-moz-file']);
const TEXT_MIME_TYPES = new Set(['text/plain', 'text/html']);

/** Non-TLD file extensions that must not be mistaken for bare domains when plain text is dropped. */
const LOCAL_FILE_EXTENSIONS = new Set([
  'ase',
  'avif',
  'bmp',
  'css',
  'csv',
  'desktop',
  'docx',
  'gif',
  'gpl',
  'htm',
  'html',
  'jpeg',
  'jpg',
  'js',
  'json',
  'jsx',
  'less',
  'md',
  'odp',
  'odt',
  'pdf',
  'png',
  'pptx',
  'sass',
  'scss',
  'svg',
  'ts',
  'tsx',
  'txt',
  'url',
  'webloc',
  'webp',
  'xlsx',
  'xml',
  'zip',
]);

const BPLIST_MAGIC = [0x62, 0x70, 0x6c, 0x69, 0x73, 0x74, 0x30, 0x30] as const; // "bplist00"
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
const utf16BeDecoder = new TextDecoder('utf-16be', { fatal: false });

/**
 * Classifies an external DragEvent during `dragenter`/`dragover`, when browser security blocks
 * reading `dataTransfer.getData()` and only `types` metadata is available.
 */
export function classifyExternalDrag(dt: DataTransfer | null | undefined): DropDragKind | null {
  if (!dt) return null;
  const normalizedTypes = Array.from(dt.types ?? []).map((t) => t.toLowerCase());
  if (normalizedTypes.length === 0) return null;

  const hasFiles = normalizedTypes.some((t) => FILE_MIME_TYPES.has(t));
  const hasExplicitUrl = normalizedTypes.some((t) => URL_MIME_TYPES.has(t));
  const hasText = normalizedTypes.some((t) => TEXT_MIME_TYPES.has(t));

  if (hasFiles && hasExplicitUrl) return 'mixed';
  if (hasFiles) return 'file';
  if (hasExplicitUrl) return 'url';
  if (hasText) return 'text';
  return null;
}

/**
 * Sets `dataTransfer.dropEffect` only to an operation allowed by `effectAllowed`, preventing
 * browsers or WKWebView from silently cancelling a valid drop due to an incompatible effect.
 */
export function applyCompatibleDropEffect(
  dt: DataTransfer | null | undefined,
  preferred: 'copy' | 'link',
): void {
  if (!dt) return;
  const allowed = (dt.effectAllowed ?? '').toLowerCase();
  if (!allowed || allowed === 'all' || allowed === 'uninitialized') {
    dt.dropEffect = preferred;
    return;
  }
  if (allowed.includes(preferred)) {
    dt.dropEffect = preferred;
  } else if (allowed.includes('copy')) {
    dt.dropEffect = 'copy';
  } else if (allowed.includes('link')) {
    dt.dropEffect = 'link';
  } else if (allowed.includes('move')) {
    dt.dropEffect = 'move';
  }
}

/** Validates and normalizes a single candidate URL string into an `http://` or `https://` URL. */
export function parseDroppedUrl(
  raw: string,
  options: { allowBareDomain?: boolean } = {},
): string | null {
  let cleaned = raw.trim();
  if (!cleaned) return null;

  // Strip angle brackets commonly added by email clients or Markdown copy/drag.
  if (cleaned.startsWith('<') && cleaned.endsWith('>')) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  if (!cleaned || hasControlOrWhitespace(cleaned)) {
    return null;
  }

  if (/^https?:\/\//i.test(cleaned)) {
    return validateHttpUrl(cleaned);
  }

  // Reject any other explicit URI scheme (file:, javascript:, data:, mailto:, chrome:, etc.).
  if (/^[a-z][a-z0-9+.-]*:/i.test(cleaned) && !isLocalhostWithPort(cleaned)) {
    return null;
  }

  if (!options.allowBareDomain) {
    return null;
  }

  if (isLocalhostOrIpv4(cleaned)) {
    return validateHttpUrl(`http://${cleaned}`);
  }

  if (isLikelyBareDomain(cleaned)) {
    return validateHttpUrl(`https://${cleaned}`);
  }

  return null;
}

/**
 * Extracts the first valid `http(s)` website URL from a drop event's `DataTransfer` across
 * Chrome, Safari, Firefox, Edge, Arc, Brave, and macOS WKWebView pasteboard formats.
 */
export function extractUrlFromDataTransfer(dt: DataTransfer | null | undefined): string | null {
  if (!dt) return null;

  const uriList = safeGetData(dt, 'text/uri-list');
  if (uriList) {
    const parsed = extractFirstUrlFromLines(uriList, {
      skipComments: true,
      allowBareDomain: false,
    });
    if (parsed) return parsed;
  }

  const legacyUrl = safeGetData(dt, 'URL');
  if (legacyUrl) {
    const parsed = extractFirstUrlFromLines(legacyUrl, {
      skipComments: true,
      allowBareDomain: false,
    });
    if (parsed) return parsed;
  }

  const macPublicUrl = safeGetData(dt, 'public.url');
  if (macPublicUrl) {
    const parsed = extractFirstUrlFromLines(macPublicUrl, {
      skipComments: true,
      allowBareDomain: false,
    });
    if (parsed) return parsed;
  }

  // Firefox sets `text/x-moz-url` as "<url>\n<title>".
  const mozUrl = safeGetData(dt, 'text/x-moz-url');
  if (mozUrl) {
    const firstLine = mozUrl.split(/\r?\n/)[0] ?? '';
    const parsed = parseDroppedUrl(firstLine, { allowBareDomain: false });
    if (parsed) return parsed;
  }

  const plain = safeGetData(dt, 'text/plain');
  if (plain) {
    const parsed = extractUrlFromPlainText(plain);
    if (parsed) return parsed;
  }

  const html = safeGetData(dt, 'text/html');
  if (html) {
    const parsed = extractUrlFromHtmlFragment(html);
    if (parsed) return parsed;
  }

  return null;
}

/** Returns true for OS internet-shortcut files (`.webloc`, `.url`, `.desktop`). */
export function isUrlShortcutFileName(name: string): boolean {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return ext === 'webloc' || ext === 'url' || ext === 'desktop';
}

/**
 * Extracts an `http(s)` URL from macOS `.webloc` (XML or binary `bplist00`), Windows `.url`,
 * or Linux `.desktop` (`Type=Link`) shortcut files.
 */
export function extractUrlFromShortcutFile(file: {
  readonly name: string;
  readonly bytes: Uint8Array;
}): string | null {
  if (!isUrlShortcutFileName(file.name) || file.bytes.length === 0) {
    return null;
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'webloc') {
    if (hasMagic(file.bytes, BPLIST_MAGIC)) {
      const url = extractUrlFromBinaryPlist(file.bytes);
      if (url) return parseDroppedUrl(url, { allowBareDomain: false });
    }
    const xml = utf8Decoder.decode(file.bytes);
    const match = /<key>\s*URL\s*<\/key>\s*<string>([\s\S]*?)<\/string>/i.exec(xml);
    if (match) {
      return parseDroppedUrl(decodeXmlEntities(match[1]), { allowBareDomain: false });
    }
    return null;
  }

  const text = utf8Decoder.decode(file.bytes);

  if (ext === 'url') {
    const match = /^\s*URL\s*=\s*(.+)$/im.exec(text);
    return match ? parseDroppedUrl(match[1], { allowBareDomain: false }) : null;
  }

  if (ext === 'desktop') {
    if (!/^\s*Type\s*=\s*Link\s*$/im.test(text)) {
      return null;
    }
    const match = /^\s*URL\s*=\s*(.+)$/im.exec(text);
    return match ? parseDroppedUrl(match[1], { allowBareDomain: false }) : null;
  }

  return null;
}

function safeGetData(dt: DataTransfer, format: string): string {
  try {
    return dt.getData(format) ?? '';
  } catch {
    return '';
  }
}

function extractFirstUrlFromLines(
  raw: string,
  options: { skipComments: boolean; allowBareDomain: boolean },
): string | null {
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (options.skipComments && trimmed.startsWith('#')) continue;
    const parsed = parseDroppedUrl(trimmed, { allowBareDomain: options.allowBareDomain });
    if (parsed) return parsed;
  }
  return null;
}

function extractUrlFromPlainText(raw: string): string | null {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  if (lines.length === 0) return null;

  if (lines.length === 1) {
    return parseDroppedUrl(lines[0], { allowBareDomain: true });
  }

  // Multi-line text: only accept an explicit http(s) URL (e.g. URL + title dragged together).
  return parseDroppedUrl(lines[0], { allowBareDomain: false });
}

function extractUrlFromHtmlFragment(html: string): string | null {
  const anchorRe = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRe.exec(html)) !== null) {
    const rawHref = match[1] ?? match[2] ?? match[3] ?? '';
    const parsed = parseDroppedUrl(decodeXmlEntities(rawHref), { allowBareDomain: false });
    if (parsed) return parsed;
  }
  return null;
}

function hasControlOrWhitespace(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) return true;
  }
  return /\s/.test(value);
}

function validateHttpUrl(candidate: string): string | null {
  try {
    const parsed = new URL(candidate);
    if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname) {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function isLocalhostWithPort(value: string): boolean {
  return /^(?:localhost|\d{1,3}(?:\.\d{1,3}){3}):\d{1,5}(?:[/?#].*)?$/i.test(value);
}

function isLocalhostOrIpv4(value: string): boolean {
  if (/^localhost(?::\d{1,5})?(?:[/?#].*)?$/i.test(value)) {
    return true;
  }
  const ipMatch = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::\d{1,5})?(?:[/?#].*)?$/.exec(
    value,
  );
  if (!ipMatch) return false;
  return [1, 2, 3, 4].every((idx) => Number(ipMatch[idx]) <= 255);
}

function isLikelyBareDomain(value: string): boolean {
  const slashIdx = value.search(/[/?#]/);
  const hostPort = slashIdx >= 0 ? value.slice(0, slashIdx) : value;
  const host = hostPort.replace(/:\d{1,5}$/, '');
  if (!host || !host.includes('.') || host.startsWith('.') || host.endsWith('.')) {
    return false;
  }
  const labels = host.split('.');
  if (labels.some((label) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
    return false;
  }
  const tld = labels[labels.length - 1].toLowerCase();
  if (!/^(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) {
    return false;
  }
  // Avoid mistaking standalone file names like "styles.css" or "brand.pdf" for domains.
  if (
    slashIdx < 0 &&
    !hostPort.includes(':') &&
    labels.length === 2 &&
    LOCAL_FILE_EXTENSIONS.has(tld)
  ) {
    return false;
  }
  return true;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&#38;|&#x26;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'");
}

function hasMagic(bytes: Uint8Array, magic: readonly number[]): boolean {
  if (bytes.length < magic.length) return false;
  return magic.every((b, idx) => bytes[idx] === b);
}

/**
 * Minimal spec-compliant reader for the top-level `"URL"` string inside a macOS `bplist00`
 * `.webloc` binary property list.
 */
function extractUrlFromBinaryPlist(bytes: Uint8Array): string | null {
  if (bytes.length < 40) return null;

  const trailerOffset = bytes.length - 32;
  const offsetIntSize = bytes[trailerOffset + 6];
  const objectRefSize = bytes[trailerOffset + 7];
  if (!isValidIntWidth(offsetIntSize) || !isValidIntWidth(objectRefSize)) {
    return null;
  }

  const numObjects = readUintBE(bytes, trailerOffset + 8, 8);
  const topObject = readUintBE(bytes, trailerOffset + 16, 8);
  const offsetTableOffset = readUintBE(bytes, trailerOffset + 24, 8);
  if (
    numObjects === null ||
    topObject === null ||
    offsetTableOffset === null ||
    numObjects === 0 ||
    numObjects > 10_000 ||
    topObject >= numObjects ||
    offsetTableOffset < 8 ||
    offsetTableOffset + numObjects * offsetIntSize > trailerOffset
  ) {
    return null;
  }

  const objectOffset = (ref: number): number | null => {
    if (ref < 0 || ref >= numObjects) return null;
    const pos = offsetTableOffset + ref * offsetIntSize;
    const off = readUintBE(bytes, pos, offsetIntSize);
    if (off === null || off < 8 || off >= offsetTableOffset) return null;
    return off;
  };

  const rootOffset = objectOffset(topObject);
  if (rootOffset === null) return null;

  const rootMarker = bytes[rootOffset];
  if ((rootMarker & 0xf0) !== 0xd0) return null; // Top-level must be a dict

  const rootCountInfo = readCount(bytes, rootOffset, offsetTableOffset);
  if (!rootCountInfo) return null;

  const count = rootCountInfo.count;
  const keysStart = rootCountInfo.dataStart;
  const valsStart = keysStart + count * objectRefSize;
  if (valsStart + count * objectRefSize > offsetTableOffset) return null;

  for (let i = 0; i < count; i++) {
    const keyRef = readUintBE(bytes, keysStart + i * objectRefSize, objectRefSize);
    const valRef = readUintBE(bytes, valsStart + i * objectRefSize, objectRefSize);
    if (keyRef === null || valRef === null) continue;

    const keyOff = objectOffset(keyRef);
    const valOff = objectOffset(valRef);
    if (keyOff === null || valOff === null) continue;

    const keyStr = readPlistString(bytes, keyOff, offsetTableOffset);
    if (keyStr?.toUpperCase() === 'URL') {
      return readPlistString(bytes, valOff, offsetTableOffset);
    }
  }

  return null;
}

function readPlistString(bytes: Uint8Array, offset: number, limit: number): string | null {
  if (offset >= limit) return null;
  const marker = bytes[offset];
  const kind = marker & 0xf0;
  if (kind !== 0x50 && kind !== 0x60 && kind !== 0x70) return null;

  const lenInfo = readCount(bytes, offset, limit);
  if (!lenInfo) return null;

  const byteLen = kind === 0x60 ? lenInfo.count * 2 : lenInfo.count;
  const end = lenInfo.dataStart + byteLen;
  if (end > limit) return null;

  const slice = bytes.subarray(lenInfo.dataStart, end);
  if (kind === 0x60) {
    return utf16BeDecoder.decode(slice);
  }
  return utf8Decoder.decode(slice);
}

function readCount(
  bytes: Uint8Array,
  markerOffset: number,
  limit: number,
): { count: number; dataStart: number } | null {
  const low = bytes[markerOffset] & 0x0f;
  if (low !== 0x0f) {
    return { count: low, dataStart: markerOffset + 1 };
  }
  if (markerOffset + 2 > limit) return null;
  const intMarker = bytes[markerOffset + 1];
  if ((intMarker & 0xf0) !== 0x10) return null;
  const width = 1 << (intMarker & 0x0f);
  if (width > 8 || markerOffset + 2 + width > limit) return null;
  const count = readUintBE(bytes, markerOffset + 2, width);
  if (count === null) return null;
  return { count, dataStart: markerOffset + 2 + width };
}

function isValidIntWidth(width: number): boolean {
  return width === 1 || width === 2 || width === 4 || width === 8;
}

function readUintBE(bytes: Uint8Array, offset: number, width: number): number | null {
  if (offset < 0 || offset + width > bytes.length) return null;
  let value = 0;
  for (let i = 0; i < width; i++) {
    value = value * 256 + bytes[offset + i];
    if (!Number.isSafeInteger(value)) return null;
  }
  return value;
}
