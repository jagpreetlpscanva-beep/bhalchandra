"use client";

// pdf-lib ships transpiled async code referencing global regeneratorRuntime.
import "regenerator-runtime/runtime";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { PAGE, CONTENT, MM_TO_PT } from "./config";
import { loadAsset, makeMeasure, drawTextPt, drawBanner, preloadPdfAssets, FONT_URL, type Rgb } from "./pdfUtil";
import { drawCoverPage } from "./coverPage";

/**
 * Generic multi-page Hindi report PDF (Kundali Milan + Birth Child Kundali).
 * Same look as the prescription PDF and the approved sample: the Vedic Divine Astro
 * letterhead on EVERY page, a cover page with "About the Astrologer", maroon section
 * banners, striped tables. Real selectable text, automatic pagination.
 */

const mm = (v: number) => v * MM_TO_PT;
const yPt = (topMm: number) => mm(PAGE.heightMm - topMm);

const MAROON: Rgb = { r: 0.5, g: 0.07, b: 0.11 };
const INK: Rgb = { r: 0.13, g: 0.13, b: 0.13 };
const GREY: Rgb = { r: 0.4, g: 0.4, b: 0.4 };
const WHITE: Rgb = { r: 1, g: 1, b: 1 };
const ROW_A = rgb(1, 0.975, 0.9);
const ROW_B = rgb(0.99, 0.93, 0.8);
const BORDER = rgb(0.8, 0.68, 0.42);

export type ReportBlock =
  | { type: "heading"; text: string }
  | { type: "kv"; rows: [string, string][]; cols?: number }
  | { type: "table"; cols: string[]; rows: string[][]; widths?: number[] }
  | { type: "image"; png: Uint8Array; widthMm: number; caption?: string; center?: boolean }
  | { type: "two-images"; a: { png: Uint8Array; caption: string }; b: { png: Uint8Array; caption: string }; widthMm: number }
  | { type: "list"; title?: string; items: string[] }
  | { type: "note"; text: string }
  | { type: "spacer"; mm: number };

export interface ReportDoc {
  brandTitle?: string;   // (unused now — the letterhead carries the branding)
  brandSub?: string;     // cover-page subtitle
  title: string;         // e.g. कुंडली मिलान
  blocks: ReportBlock[];
  footer?: string;       // (unused now — the letterhead carries the footer)
  /** shown on the cover as "PREPARED FOR …" */
  preparedFor?: string;
  /** shown on the cover, e.g. 05 December 2026 (defaults to today) */
  date?: string;
  /** set false to skip the "About the Astrologer" cover page */
  cover?: boolean;
}

// warm font + letterhead + photo as soon as a report screen is opened (not on first click)
preloadPdfAssets();

/**
 * Rasterise an SVG data-URI chart to image bytes (pdf-lib can't embed SVG).
 * Returns JPEG (the old PNG had to be decoded in JavaScript by pdf-lib = slow).
 * The name is kept so existing callers keep working.
 */
export async function svgToPng(svgDataUri: string, size = 700): Promise<Uint8Array> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error("chart image load failed"));
    img.src = svgDataUri;
  });
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("chart encode failed"))), "image/jpeg", 0.92));
  return new Uint8Array(await blob.arrayBuffer());
}

const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8;

const todayLabel = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

export async function generateReportPdf(doc: ReportDoc): Promise<Blob> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const [fontBytes, bgBytes] = await Promise.all([loadAsset(FONT_URL), loadAsset(PAGE.backgroundImagePath)]);
  if (!fontBytes) throw new Error("font load failed");
  const font: PDFFont = await pdf.embedFont(fontBytes, { subset: true });
  const m = makeMeasure(font);

  if (!bgBytes) throw new Error(`Original letterhead asset missing: ${PAGE.backgroundImagePath}`);
  let bg: PDFImage;
  try {
    bg = PAGE.backgroundImagePath.toLowerCase().endsWith(".png") ? await pdf.embedPng(bgBytes) : await pdf.embedJpg(bgBytes);
  } catch {
    throw new Error(`Original letterhead could not be embedded: ${PAGE.backgroundImagePath}`);
  }
  const addPage = (): PDFPage => {
    const pg = pdf.addPage([PAGE.widthPt, PAGE.heightPt]);
    if (bg) pg.drawImage(bg, { x: 0, y: 0, width: PAGE.widthPt, height: PAGE.heightPt });
    return pg;
  };

  const LEFT = CONTENT.leftMm, RIGHT = CONTENT.rightMm, TOP = CONTENT.topMm, BOTTOM = CONTENT.bottomMm;
  const contentW = RIGHT - LEFT;

  // ---- cover page ----
  if (doc.cover !== false) {
    await drawCoverPage(pdf, addPage(), font, m, { title: doc.title, subtitle: doc.brandSub, preparedFor: doc.preparedFor, date: doc.date || todayLabel() });
  }

  let page = addPage();
  let y = TOP;
  const newPage = () => { page = addPage(); y = TOP; };
  const need = (h: number) => { if (y + h > BOTTOM) newPage(); };

  const text = (t: string, xMm: number, baselineMm: number, size: number, color: Rgb = INK, weight = 0.012) =>
    drawTextPt(page, font, t, mm(xMm), yPt(baselineMm), size, color, weight);
  const bold = (t: string, xMm: number, baselineMm: number, size: number, color: Rgb = MAROON) => text(t, xMm, baselineMm, size, color, 0.04);
  /** one line, shrunk to fit */
  const fit = (t: string, xMm: number, baselineMm: number, maxWmm: number, size: number, color: Rgb = INK, weight = 0.012) =>
    text(t, xMm, baselineMm, m.fitSize(t, maxWmm, size, 6), color, weight);

  const embedImg = (bytes: Uint8Array) => (isJpeg(bytes) ? pdf.embedJpg(bytes) : pdf.embedPng(bytes));

  for (const b of doc.blocks) {
    if (b.type === "spacer") { y += b.mm; continue; }

    if (b.type === "heading") {
      need(6.5 + 14); // keep a heading together with the start of what follows
      drawBanner(page, font, b.text, LEFT, y, contentW);
      y += 6.5 + 3;
      continue;
    }

    if (b.type === "note") {
      const lines = m.wrap(b.text, contentW, 8);
      need(lines.length * 4.2 + 2);
      lines.forEach((l) => { text(l, LEFT, y + 3.2, 8, GREY); y += 4.2; });
      y += 1;
      continue;
    }

    if (b.type === "kv") {
      const cols = b.cols ?? 2;
      const colW = contentW / cols;
      for (let i = 0; i < b.rows.length; i += cols) {
        need(6.5);
        for (let c = 0; c < cols; c++) {
          const row = b.rows[i + c];
          if (!row) continue;
          const x = LEFT + c * colW + 1;
          const label = row[0] + ":";
          bold(label, x, y + 4, 8.5);
          const lblW = m.mm(label + " ", 8.5);
          fit(row[1], x + lblW + 1, y + 4, colW - lblW - 4, 8.5);
        }
        page.drawLine({ start: { x: mm(LEFT), y: yPt(y + 6) }, end: { x: mm(RIGHT), y: yPt(y + 6) }, thickness: 0.3, color: BORDER });
        y += 6.2;
      }
      y += 2;
      continue;
    }

    if (b.type === "table") {
      const raw = b.widths ?? b.cols.map(() => 1);
      const sum = raw.reduce((a, v) => a + v, 0);
      const widths = raw.map((w) => (w / sum) * contentW); // always exactly the content width
      const rowH = 6.4, headH = 7;
      need(headH + rowH * 2);
      let x = LEFT;
      b.cols.forEach((c, i) => {
        page.drawRectangle({ x: mm(x), y: yPt(y + headH), width: mm(widths[i]), height: mm(headH), color: rgb(MAROON.r, MAROON.g, MAROON.b), borderColor: BORDER, borderWidth: 0.4 });
        fit(c, x + 1.5, y + headH - 2, widths[i] - 3, 8, WHITE, 0.03);
        x += widths[i];
      });
      y += headH;
      b.rows.forEach((r, ri) => {
        if (y + rowH > BOTTOM) {
          newPage();
          // repeat the header on the new page
          let hx = LEFT;
          b.cols.forEach((c, i) => {
            page.drawRectangle({ x: mm(hx), y: yPt(y + headH), width: mm(widths[i]), height: mm(headH), color: rgb(MAROON.r, MAROON.g, MAROON.b), borderColor: BORDER, borderWidth: 0.4 });
            fit(c, hx + 1.5, y + headH - 2, widths[i] - 3, 8, WHITE, 0.03);
            hx += widths[i];
          });
          y += headH;
        }
        x = LEFT;
        r.forEach((cell, i) => {
          page.drawRectangle({ x: mm(x), y: yPt(y + rowH), width: mm(widths[i]), height: mm(rowH), color: ri % 2 ? ROW_B : ROW_A, borderColor: BORDER, borderWidth: 0.3 });
          fit(String(cell ?? ""), x + 1.5, y + rowH - 1.9, widths[i] - 3, 8);
          x += widths[i];
        });
        y += rowH;
      });
      y += 3;
      continue;
    }

    if (b.type === "list") {
      if (b.title) { need(7); bold(b.title, LEFT, y + 4, 10); y += 6; }
      b.items.forEach((it, idx) => {
        const lines = m.wrap(`${idx + 1}. ${it}`, contentW - 4, 9);
        need(lines.length * 4.6);
        lines.forEach((l, li) => { text(l, LEFT + (li ? 4 : 0), y + 3.4, 9); y += 4.6; });
      });
      y += 1;
      continue;
    }

    if (b.type === "image") {
      const embed = await embedImg(b.png);
      const wMm = Math.min(b.widthMm, contentW), hMm = (embed.height / embed.width) * wMm;
      need(hMm + (b.caption ? 6 : 2));
      if (b.caption) { bold(b.caption, LEFT, y + 3.5, 9); y += 5; }
      const x = b.center ? LEFT + (contentW - wMm) / 2 : LEFT;
      page.drawImage(embed, { x: mm(x), y: yPt(y + hMm), width: mm(wMm), height: mm(hMm) });
      y += hMm + 3;
      continue;
    }

    if (b.type === "two-images") {
      const [ea, eb] = await Promise.all([embedImg(b.a.png), embedImg(b.b.png)]);
      const gap = 6;
      const wMm = Math.min(b.widthMm, (contentW - gap) / 2); // two charts must fit side by side
      const hMm = (ea.height / ea.width) * wMm;
      need(hMm + 7);
      const x2 = LEFT + wMm + gap;
      fit(b.a.caption, LEFT, y + 3.5, wMm, 9, MAROON, 0.04);
      fit(b.b.caption, x2, y + 3.5, wMm, 9, MAROON, 0.04);
      y += 5;
      page.drawImage(ea, { x: mm(LEFT), y: yPt(y + hMm), width: mm(wMm), height: mm(hMm) });
      page.drawImage(eb, { x: mm(x2), y: yPt(y + hMm), width: mm(wMm), height: mm(hMm) });
      y += hMm + 3;
      continue;
    }
  }

  // page numbers (content pages only — the cover stays clean), tucked left of the lotus
  const pages = pdf.getPages();
  const first = doc.cover !== false ? 1 : 0;
  const total = pages.length - first;
  pages.forEach((p, i) => {
    if (i < first) return;
    const pn = `पृष्ठ ${i - first + 1} / ${total}`;
    drawTextPt(p, font, pn, mm(LEFT), yPt(BOTTOM + 5), 7, GREY, 0.01);
  });

  const bytes = await pdf.save();
  return new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
}

/** Download / open / share helpers (reused across reports). */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Share a PDF via the Web Share API when supported; else download. Returns how it was handled. */
export async function shareOrDownloadPdf(blob: Blob, filename: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], filename, { type: "application/pdf" });
  const navAny = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
  if (typeof navigator !== "undefined" && navAny.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] } as ShareData);
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
      // fall through to download
    }
  }
  downloadBlob(blob, filename);
  return "downloaded";
}
