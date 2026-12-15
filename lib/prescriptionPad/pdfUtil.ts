"use client";

// pdf-lib ships transpiled async code referencing global regeneratorRuntime.
import "regenerator-runtime/runtime";
import {
  rgb,
  pushGraphicsState,
  popGraphicsState,
  setTextRenderingMode,
  TextRenderingMode,
  setLineWidth,
  setStrokingRgbColor,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import { MM_TO_PT, PAGE, BANNER, SIGNATURE, ABOUT_PAGE } from "./config";

/**
 * Shared PDF helpers (used by generatePdf.ts, reportPdf.ts and coverPage.ts).
 *
 * WHY THIS FILE EXISTS — speed. The old code was slow because:
 *   1. every width measurement ran the full Devanagari shaper (fontkit) again, and
 *      wrapping a paragraph re-measured the whole growing line for every word;
 *   2. "bold" was faked by drawing every string 3 times (3x shaping + 3x file size);
 *   3. the signature PNG was re-requested (404) on EVERY click;
 *   4. the report PDFs re-downloaded the 650 KB font each time and decoded PNG charts in JS.
 * Fixes: cached measuring, one-pass bold (stroke render mode), one shared asset cache
 * that is warmed when the page opens, JPEG charts.
 */

export type Rgb = { r: number; g: number; b: number };
export const mmToPt = (v: number) => v * MM_TO_PT;
export const FONT_URL = "/fonts/NotoSansDevanagari.ttf";

/* ---- asset cache: each file is downloaded ONCE per page load ---- */
const assetCache = new Map<string, Promise<Uint8Array | null>>();
export function loadAsset(url: string, opts: { noStore?: boolean; optional?: boolean } = {}): Promise<Uint8Array | null> {
  let p = assetCache.get(url);
  if (!p) {
    p = fetch(url, opts.noStore ? { cache: "no-store" } : undefined)
      .then(async (r) => (r.ok ? new Uint8Array(await r.arrayBuffer()) : null))
      .catch(() => null);
    assetCache.set(url, p);
    // required files: never cache a failure (retry next time). Optional files
    // (signature, photo): a miss is remembered so we don't hit the server again.
    if (!opts.optional) p.then((v) => { if (!v) assetCache.delete(url); });
  }
  return p;
}
/** Warm everything a PDF needs, so the first Save / Print / Share is instant too. */
export function preloadPdfAssets() {
  if (typeof window === "undefined") return;
  void loadAsset(FONT_URL);
  void loadAsset(PAGE.backgroundImagePath);
  void loadAsset(ABOUT_PAGE.photoPath, { optional: true });
  void loadAsset(SIGNATURE.path, { optional: true, noStore: true });
}

/* ---- cached text measuring (width is linear in font size, so measure once at 100pt) ---- */
export function makeMeasure(font: PDFFont) {
  const cache = new Map<string, number>();
  const base = (t: string) => {
    let v = cache.get(t);
    if (v === undefined) { v = font.widthOfTextAtSize(t, 100); cache.set(t, v); }
    return v;
  };
  /** width in points */
  const pt = (t: string, size: number) => (base(t) * size) / 100;
  /** width in millimetres */
  const mm = (t: string, size: number) => pt(t, size) / MM_TO_PT;
  /** word-wrap (word widths are cached; spaces break Devanagari shaping, so summing is exact enough) */
  const wrap = (text: string, maxWmm: number, size: number): string[] => {
    const maxPt = maxWmm * MM_TO_PT;
    const space = pt(" ", size);
    const lines: string[] = [];
    let line = "", lineW = 0;
    for (const w of String(text).split(/\s+/)) {
      if (!w) continue;
      const ww = pt(w, size);
      if (line && lineW + space + ww > maxPt) { lines.push(line); line = w; lineW = ww; }
      else { lineW = line ? lineW + space + ww : ww; line = line ? `${line} ${w}` : w; }
    }
    if (line) lines.push(line);
    return lines;
  };
  /** largest font size (0.25 steps) ≤ maxSize, ≥ minSize at which `text` fits maxWmm */
  const fitSize = (text: string, maxWmm: number, maxSize: number, minSize: number) => {
    const w100 = base(text);
    if (!w100) return maxSize;
    const s = Math.floor(((maxWmm * MM_TO_PT) / w100) * 100 * 4) / 4;
    return Math.max(minSize, Math.min(maxSize, s));
  };
  return { pt, mm, wrap, fitSize };
}
export type Measure = ReturnType<typeof makeMeasure>;

/** Text with a synthetic bold in ONE pass (fill + thin outline). weight = outline width / font size. */
export function drawTextPt(
  page: PDFPage, font: PDFFont, text: string, xPt: number, yPt: number, size: number, color: Rgb, weight = 0.022
) {
  if (!text) return;
  if (weight > 0) {
    page.pushOperators(
      pushGraphicsState(),
      setTextRenderingMode(TextRenderingMode.FillAndOutline),
      setLineWidth(size * weight),
      setStrokingRgbColor(color.r, color.g, color.b)
    );
    page.drawText(text, { x: xPt, y: yPt, size, font, color: rgb(color.r, color.g, color.b) });
    page.pushOperators(popGraphicsState());
  } else {
    page.drawText(text, { x: xPt, y: yPt, size, font, color: rgb(color.r, color.g, color.b) });
  }
}

/** Maroon section banner (left→right gradient, gold underline, white text). Top-left mm coordinates. */
export function drawBanner(
  page: PDFPage, font: PDFFont, text: string, xMm: number, topMm: number, wMm: number,
  o: { dxMm?: number; dyMm?: number; heightMm?: number; fontSize?: number } = {}
) {
  const B = BANNER;
  const h = o.heightMm ?? B.heightMm;
  const size = o.fontSize ?? B.fontSize;
  const x = mmToPt(xMm + (o.dxMm ?? 0));
  const yBottom = mmToPt(PAGE.heightMm - (topMm + (o.dyMm ?? 0) + h));
  const w = mmToPt(wMm);
  const n = B.slices;
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    page.drawRectangle({
      x: x + i * sw, y: yBottom, width: sw + 0.4, height: mmToPt(h),
      color: rgb(B.from.r + (B.to.r - B.from.r) * t, B.from.g + (B.to.g - B.from.g) * t, B.from.b + (B.to.b - B.from.b) * t),
    });
  }
  page.drawLine({ start: { x, y: yBottom }, end: { x: x + w, y: yBottom }, thickness: 0.8, color: rgb(B.lineColor.r, B.lineColor.g, B.lineColor.b) });
  drawTextPt(page, font, text, x + mmToPt(B.padXMm), yBottom + mmToPt(h / 2 - 1.5), size, B.textColor, 0.018);
}
