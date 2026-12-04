import { Injectable } from '@angular/core';
import {
  base64ToBytes,
  bytesToBase64,
  FileInputPayload,
  WebsiteFetchResult,
} from '../extract/document-extractor';

interface TauriPickedFile {
  name: string;
  path: string;
  mime: string;
  bytesBase64: string;
}

type EyeDropperCtor = new () => { open(): Promise<{ sRGBHex: string }> };

/**
 * Dual-runtime bridge: automatically uses native Tauri 2 IPC commands on desktop (macOS/Linux/Windows)
 * and standard Web APIs when running directly in a browser.
 */
@Injectable({ providedIn: 'root' })
export class PlatformService {
  readonly isDesktop = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

  get supportsEyeDropper(): boolean {
    return typeof window !== 'undefined' && 'EyeDropper' in window;
  }

  /** Fetches a website and its linked stylesheets. On desktop uses Rust reqwest (no CORS). */
  async fetchWebsite(url: string): Promise<WebsiteFetchResult> {
    if (this.isDesktop) {
      const { invoke } = await import('@tauri-apps/api/core');
      return invoke<WebsiteFetchResult>('fetch_website', { url });
    }

    // Browser mode: attempt direct fetch (works for CORS-enabled sites / local dev servers / raw CSS URLs)
    const normalized = url.includes('://') ? url.trim() : `https://${url.trim()}`;
    let resp: Response;
    try {
      resp = await fetch(normalized, { mode: 'cors' });
    } catch {
      throw new Error(
        'Direct browser fetch was blocked by CORS. Use the Color Commander desktop app (Tauri) for any live URL, or save/paste the page HTML/CSS here.',
      );
    }
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} while fetching ${normalized}`);
    }
    const contentType = (resp.headers.get('content-type') ?? '').toLowerCase();
    const text = await resp.text();
    const finalUrl = resp.url || normalized;

    if (contentType.includes('text/css') || finalUrl.endsWith('.css')) {
      return {
        finalUrl,
        title: finalUrl.split('/').pop() || 'stylesheet.css',
        html: '',
        stylesheets: [{ url: finalUrl, css: text }],
        warnings: [],
      };
    }

    // Extract same-origin or CORS-enabled linked stylesheets in browser mode
    const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(text);
    const themeMatch = /<meta[^>]*name=["']theme-color["'][^>]*content=["']([^"']+)["']/i.exec(
      text,
    );
    const stylesheets: { url: string; css: string }[] = [];
    const warnings: string[] = [];
    const linkRe =
      /<link\b[^>]*rel=["'][^"']*stylesheet[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>/gi;
    let m: RegExpExecArray | null;
    const seen = new Set<string>();
    while ((m = linkRe.exec(text)) !== null && seen.size < 12) {
      try {
        const sheetUrl = new URL(m[1], finalUrl).href;
        if (seen.has(sheetUrl)) continue;
        seen.add(sheetUrl);
        const sResp = await fetch(sheetUrl, { mode: 'cors' });
        if (sResp.ok) {
          stylesheets.push({ url: sheetUrl, css: await sResp.text() });
        }
      } catch {
        warnings.push(`Browser CORS skipped external stylesheet: ${m[1]}`);
      }
    }

    return {
      finalUrl,
      title: titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : new URL(finalUrl).hostname,
      html: text,
      stylesheets,
      themeColor: themeMatch?.[1] ?? null,
      warnings,
    };
  }

  /** Opens one or more files using native Tauri dialog or browser file input. */
  async pickFiles(accept?: string): Promise<FileInputPayload[]> {
    if (this.isDesktop && !accept) {
      const { invoke } = await import('@tauri-apps/api/core');
      const picked = await invoke<TauriPickedFile[]>('pick_files');
      return picked.map((f) => ({
        name: f.name,
        mime: f.mime,
        bytes: base64ToBytes(f.bytesBase64),
      }));
    }

    return new Promise<FileInputPayload[]>((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.multiple = !accept;
      input.accept =
        accept ??
        '.pdf,.png,.jpg,.jpeg,.webp,.gif,.avif,.bmp,.svg,.html,.htm,.css,.scss,.less,.json,.docx,.pptx,.xlsx,.odt,.odp,.ase,.gpl,.txt,.md';
      input.onchange = async () => {
        const files = Array.from(input.files ?? []);
        const payloads = await Promise.all(
          files.map(async (f) => ({
            name: f.name,
            mime: f.type || 'application/octet-stream',
            bytes: new Uint8Array(await f.arrayBuffer()),
          })),
        );
        resolve(payloads);
      };
      input.oncancel = () => resolve([]);
      input.click();
    });
  }

  /** Saves text or binary data via Tauri save dialog on desktop, or browser download. */
  async saveFile(
    defaultName: string,
    content: string | Uint8Array,
    mime: string,
    filterName?: string,
    extensions?: string[],
  ): Promise<boolean> {
    const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;

    if (this.isDesktop) {
      const { invoke } = await import('@tauri-apps/api/core');
      const savedPath = await invoke<string | null>('save_file', {
        request: {
          defaultName,
          contentBase64: bytesToBase64(bytes),
          filterName: filterName ?? null,
          extensions: extensions ?? null,
        },
      });
      return savedPath !== null;
    }

    const blob = new Blob([bytes.slice().buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  async copyText(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  async copyCanvasPng(canvas: HTMLCanvasElement): Promise<boolean> {
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (!blob || typeof ClipboardItem === 'undefined') return false;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return true;
    } catch {
      return false;
    }
  }

  async pickScreenColor(): Promise<string | null> {
    if (!this.supportsEyeDropper) return null;
    try {
      const Ctor = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper;
      const dropper = new Ctor();
      const res = await dropper.open();
      return res.sRGBHex.toLowerCase();
    } catch {
      return null;
    }
  }
}
