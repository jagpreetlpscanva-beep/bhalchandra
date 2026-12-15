"use client";

import "regenerator-runtime/runtime";
import { rgb, type PDFDocument, type PDFFont, type PDFPage } from "pdf-lib";
import { PAGE, ABOUT_PAGE, COVER_LAYOUT, CONTENT, MM_TO_PT } from "./config";
import { loadAsset, drawTextPt, type Measure, type Rgb } from "./pdfUtil";

/**
 * Cover page: report title, "PREPARED FOR <name>", and the "ABOUT THE ASTROLOGER"
 * box with photo. Text + photo live in config.ts (ABOUT_PAGE). The letterhead is
 * already on the page (drawn by the caller).
 */

const MAROON: Rgb = { r: 0.5, g: 0.07, b: 0.11 };
const GOLD_TXT: Rgb = { r: 0.6, g: 0.42, b: 0.1 };
const GREY: Rgb = { r: 0.35, g: 0.35, b: 0.35 };
const INK: Rgb = { r: 0.17, g: 0.15, b: 0.14 };

const mm = (v: number) => v * MM_TO_PT;
const yPt = (topMm: number) => mm(PAGE.heightMm - topMm);

export interface CoverOpts {
  title: string;
  subtitle?: string;
  preparedFor?: string;
  date?: string;
}

export async function drawCoverPage(doc: PDFDocument, page: PDFPage, font: PDFFont, m: Measure, o: CoverOpts) {
  const L = COVER_LAYOUT, A = ABOUT_PAGE;
  const cx = (CONTENT.leftMm + CONTENT.rightMm) / 2;
  const maxW = CONTENT.rightMm - CONTENT.leftMm;

  /** centred single line, shrunk to fit the content width */
  const centred = (text: string, topMm: number, size: number, color: Rgb, weight: number) => {
    if (!text) return;
    const s = m.fitSize(text, maxW, size, 8);
    drawTextPt(page, font, text, mm(cx - m.mm(text, s) / 2), yPt(topMm), s, color, weight);
  };

  centred(o.title, L.titleY, 19, MAROON, 0.045);
  if (o.subtitle) centred(o.subtitle, L.subtitleY, 9, GOLD_TXT, 0.012);
  if (o.preparedFor) {
    centred(A.preparedForLabel, L.preparedY, 7.5, GOLD_TXT, 0.012);
    centred(o.preparedFor, L.nameY, 20, MAROON, 0.045);
  }
  if (o.date) centred(`${A.dateLabel} ${o.date}`, L.dateY, 8.5, GREY, 0.01);

  // ---- About box ----
  const B = L.box;
  page.drawRectangle({
    x: mm(B.xMm), y: yPt(B.yMm + B.heightMm), width: mm(B.widthMm), height: mm(B.heightMm),
    color: rgb(1, 0.985, 0.94), borderColor: rgb(0.82, 0.66, 0.3), borderWidth: 0.8,
  });

  // photo (optional) — centred, thin gold frame
  let y = B.yMm + 6;
  const photoBytes = await loadAsset(A.photoPath, { optional: true });
  if (photoBytes) {
    try {
      const img = await doc.embedJpg(photoBytes);
      const w = A.photoWidthMm, h = (img.height / img.width) * w;
      const x = cx - w / 2, top = L.photoY;
      page.drawImage(img, { x: mm(x), y: yPt(top + h), width: mm(w), height: mm(h) });
      page.drawRectangle({ x: mm(x), y: yPt(top + h), width: mm(w), height: mm(h), borderColor: rgb(0.75, 0.55, 0.15), borderWidth: 1 });
      y = top + h + 5.5;
    } catch { /* bad photo file — draw the box without it */ }
  }

  centred(A.heading, y, 11.5, MAROON, 0.04);
  y += 5;
  centred(A.subheading, y, 7, GOLD_TXT, 0.03);
  y += 6.5;

  // ---- paragraphs (with **bold** runs), word-wrapped inside the box ----
  const x0 = B.xMm + 6, wMm = B.widthMm - 12, size = L.bodyFontSize;
  const space = m.pt(" ", size);
  for (const para of A.paragraphs) {
    // glue = no space before this word (e.g. a full stop right after a bold run)
    const words: { t: string; b: boolean; glue: boolean }[] = [];
    let prevEndsSpace = true; // start of paragraph
    para.split(/(\*\*[^*]+\*\*)/).forEach((seg) => {
      if (!seg) return;
      const bold = seg.startsWith("**") && seg.endsWith("**") && seg.length > 4;
      const body = bold ? seg.slice(2, -2) : seg;
      const startsSpace = /^\s/.test(body);
      body.split(/\s+/).filter(Boolean).forEach((t, i) => words.push({ t, b: bold, glue: i === 0 && !startsSpace && !prevEndsSpace }));
      prevEndsSpace = /\s$/.test(body);
    });
    let lineW = 0, line: { t: string; b: boolean; x: number }[] = [];
    const flush = () => {
      line.forEach((w) => drawTextPt(page, font, w.t, mm(x0) + w.x, yPt(y), size, w.b ? MAROON : INK, w.b ? 0.05 : 0.012));
      y += L.bodyLineMm; line = []; lineW = 0;
    };
    for (const w of words) {
      const ww = m.pt(w.t, size);
      const gap = w.glue ? 0 : space;
      if (line.length && lineW + gap + ww > mm(wMm)) flush();
      const x = line.length ? lineW + gap : 0;
      line.push({ ...w, x });
      lineW = x + ww;
    }
    if (line.length) flush();
    y += L.paraGapMm;
  }

  // tagline pinned to the bottom of the box
  const tag = A.tagline;
  const ts = m.fitSize(tag, wMm, 7.5, 6);
  drawTextPt(page, font, tag, mm(cx - m.mm(tag, ts) / 2), yPt(B.yMm + B.heightMm - L.taglineFromBottomMm), ts, MAROON, 0.03);
}
