"use client";

// pdf-lib / @pdf-lib/fontkit ship transpiled async code that references the
// global `regeneratorRuntime`; importing this polyfill defines it.
import "regenerator-runtime/runtime";

/**
 * Prescription Pad PDF generator (millimetre-accurate, A4).
 *
 * Every PDF (Save / Print / Share / WhatsApp) is a COMPLETE page: the Vedic Divine Astro
 * letterhead is drawn as the background of every page, and the patient box, the
 * full Kundali square (grid + houses + planets), the dasha panel, remedies,
 * anushthan, gemstones and notes are all drawn on top. Nothing depends on a
 * pre-printed pad any more, so Print and Save give the identical result.
 *
 * All coordinates come from ./config.ts (mm). Nothing is hardcoded here.
 */

import { PDFDocument, rgb, degrees, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { loadAsset, makeMeasure, drawTextPt, drawBanner, FONT_URL, type Measure } from "./pdfUtil";
import { drawCoverPage } from "./coverPage";
import { toHindi } from "./hindi";
export { preloadPdfAssets } from "./pdfUtil";
import {
  PAGE,
  CONTENT,
  BANNER,
  ABOUT_PAGE,
  CALIBRATION,
  KUNDALI_GRID,
  KUNDALI_PLANET,
  KUNDALI_HOUSE_NUMBER,
  HOUSE_CENTERS,
  DASHA_ORDER,
  SIGNATURE,
  ANUSHTHAN_PRINT_LIMIT,
  REMEDY_BLOCK,
  GEMSTONE_BLOCK,
  ANUSHTHAN_TABLE,
  SECTION_HEADING_COLOR,
  NOTES_FIELD,
  PLANET_COLORS,
  DEFAULT_TEXT_COLOR,
  STONE_HI,
  METAL_HI,
  FINGER_HI,
  DAY_HI,
  MM_TO_PT,
  type PdfMode,
} from "./config";

const mm = (v: number) => v * MM_TO_PT;
const T_MAROON = { r: 0.5, g: 0.07, b: 0.11 };
const T_HEAD = { r: 0.5, g: 0.07, b: 0.11 };
const T_BORDER = { r: 0.8, g: 0.68, b: 0.42 };
const T_ROW_A = { r: 1, g: 0.975, b: 0.9 };
const T_ROW_B = { r: 0.99, g: 0.93, b: 0.8 };
const T_LABEL = { r: 1, g: 0.93, b: 0.72 };
const T_CURRENT = { r: 0.98, g: 0.84, b: 0.8 };

export type PdfPlanet = { name: string; abbr: string; house: number; degree: number; retro?: boolean };
export type PdfRemedyRow = { planet: string; remedyLines: string[]; notes: string };
export type PdfGemRow = { planet: string; stone: string; weight: string; metal: string; finger: string; day: string; rudraksha?: string; price?: string };
export type PdfSection = { id: string; title: string; enabled: boolean; col1?: string; col2?: string; col3?: string };
export type PdfAnushthanRow = { title: string; purpose: string; dakshina: string };

export interface SelectedGemstonePayload {
  gemstoneId: string;
  gemstoneName: string;
  selectedWeight: string;
  selectedPrice: number;
  quality?: string;
}

export type PdfPlanetRow = { name: string; sign: string; degree: string; nakshatra: string; house: number | string };
export type PdfChart = { title: string; ascSign: number; planets: PdfPlanet[] };
export type PdfDashaRow = { lord: string; from: string; to: string; years: number; current: boolean };

export interface PrescriptionPdfData {
  /** Lagna / Moon sign / nakshatra shown in the client-details table. */
  lagna?: string;
  moonSign?: string;
  nakshatra?: string;
  /** Planetary positions table (Ascendant row first). */
  planetTable?: PdfPlanetRow[];
  /** Charts drawn two per row: D1, D9, then any extra vargas the astrologer ticked. */
  charts?: PdfChart[];
  /** Full Vimshottari Mahadasha table. */
  dashaTable?: PdfDashaRow[];
  patientName: string;
  mobile: string;
  gender: string;
  dob: string; // DD/MM/YYYY
  tob: string;
  place: string;
  date: string; // DD/MM/YYYY
  astrologer: string;
  mahadasha: string;
  antardasha: string;
  pratyantar: string;
  dosha: string;
  yog: string;
  /** Planets to place inside the pad's pre-printed Kundali box (no grid is drawn). */
  planets: PdfPlanet[];
  /** Ascendant (Lagna) rashi index (0=Mesha..11=Meena), from the SAME computeKundli()
   *  result shown on screen. House-1 always shows this rashi's own number, and the
   *  rest follow in order — matching the on-screen chart exactly (never recalculated
   *  separately here). Falls back to 0 (Mesha) only for legacy callers that omit it. */
  ascRashi?: number;
  remedyRows: PdfRemedyRow[];
  gemRows: PdfGemRow[];
  /** Admin-defined gemstone selected via RemedyPicker */
  selectedGemstone?: SelectedGemstonePayload;
  /** Admin-defined section order + on/off (both digital & print). Falls back to
   *  anushthan → remedies → gemstones when not provided. */
  sections?: PdfSection[];
  anushthanRows?: PdfAnushthanRow[];
  /** Editable patient-block labels keyed by their padLabels key (falls back to
   *  the built-in Hindi default when absent). */
  labels?: Record<string, string>;
  notes: string;
}

/** top-left mm -> pdf-lib bottom-left pt, applying print-mode calibration. */
function pt(xMm: number, yMm: number, mode: PdfMode) {
  const ox = mode === "print" ? CALIBRATION.offsetXMm : 0;
  const oy = mode === "print" ? CALIBRATION.offsetYMm : 0;
  return { x: mm(xMm + ox), y: mm(PAGE.heightMm - (yMm + oy)) };
}

function drawText(
  page: PDFPage,
  font: PDFFont,
  text: string,
  xMm: number,
  yMm: number,
  mode: PdfMode,
  opts: { size?: number; color?: { r: number; g: number; b: number } } = {}
) {
  if (!text) return;
  const { x, y } = pt(xMm, yMm, mode);
  // synthetic bold in ONE pass (was 3 full draws = 3x slower and 3x the file size)
  drawTextPt(page, font, text, x, y, opts.size ?? 9, opts.color ?? DEFAULT_TEXT_COLOR);
}

/** Draw text shrinking the font (down to minSize) so it never spills past maxWidthMm. */
function drawTextFit(
  page: PDFPage, font: PDFFont, m: Measure, text: string, xMm: number, yMm: number, maxWidthMm: number,
  mode: PdfMode, maxSize: number, minSize: number, color?: { r: number; g: number; b: number }
) {
  if (!text) return;
  drawText(page, font, text, xMm, yMm, mode, { size: m.fitSize(text, maxWidthMm, maxSize, minSize), color });
}

export async function generatePrescriptionPdf(data: PrescriptionPdfData, mode: PdfMode): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  // Devanagari-capable font (Helvetica cannot encode Hindi and would throw).
  const [fontBytes, bgBytes] = await Promise.all([loadAsset(FONT_URL), loadAsset(PAGE.backgroundImagePath)]);
  if (!fontBytes) throw new Error("Devanagari font (/fonts/NotoSansDevanagari.ttf) load nahi ho paya. Internet check karein.");
  const font: PDFFont = await doc.embedFont(fontBytes, { subset: true });
  const m = makeMeasure(font); // cached text measuring (the big speed-up)

  // ---- letterhead background: embedded ONCE, drawn on EVERY page (Save AND Print) ----
  let bgImg: PDFImage | null = null;
  if (!bgBytes) throw new Error(`Original letterhead asset missing: ${PAGE.backgroundImagePath}`);
  try {
    bgImg = PAGE.backgroundImagePath.toLowerCase().endsWith(".png") ? await doc.embedPng(bgBytes) : await doc.embedJpg(bgBytes);
  } catch {
    throw new Error(`Original letterhead could not be embedded: ${PAGE.backgroundImagePath}`);
  }
  const newPage = (): PDFPage => {
    const pg = doc.addPage([PAGE.widthPt, PAGE.heightPt]); // exact A4, no scaling
    if (bgImg) pg.drawImage(bgImg, { x: 0, y: 0, width: PAGE.widthPt, height: PAGE.heightPt });
    return pg;
  };
  // ---- cover page ("About the Astrologer") — digital PDF only; Print stays a straight sheet ----
  if (mode === "digital" && ABOUT_PAGE.inPrescription) {
    await drawCoverPage(doc, newPage(), font, m, {
      title: ABOUT_PAGE.prescriptionTitle,
      subtitle: ABOUT_PAGE.prescriptionSubtitle,
      preparedFor: data.patientName,
      date: data.date,
    });
  }
  const page = newPage();

  const L = (key: string, fallback: string) => data.labels?.[key] ?? fallback;

  // ---- flowing content area: Anushthan / Remedies / Gemstones, in the admin
  //      order (data.sections), each skipped when disabled. A single cursor
  //      advances by the ACTUAL height drawn, so sections never overlap and a
  //      full page starts a fresh sheet before drawing (never mid-block). ----
  const rb = REMEDY_BLOCK;
  type Cursor = { page: PDFPage; yMm: number; pageIndex: number };
  const cursor: Cursor = { page, yMm: CONTENT.topMm, pageIndex: 0 };

  const bottomLimitFor = (pageIndex: number) => (pageIndex === 0 ? rb.bottomLimitMm : rb.continuationBottomMm);

  /** Start a new (blank) page if `neededMm` of content won't fit before the safe bottom edge. */
  const ensureSpace = (neededMm: number) => {
    if (cursor.yMm + neededMm <= bottomLimitFor(cursor.pageIndex)) return;
    cursor.page = newPage(); // continuation page — same letterhead
    cursor.yMm = CONTENT.topMm;
    cursor.pageIndex += 1;
  };

  /** Intentional report section break. Every new page receives the exact same full-page letterhead. */
  const forceReportPage = (targetPageIndex: number) => {
    while (cursor.pageIndex < targetPageIndex) {
      cursor.page = newPage();
      cursor.yMm = CONTENT.topMm;
      cursor.pageIndex += 1;
    }
  };

  const hi = (map: Record<string, string>, v: string) => map[v] ?? v;
  const weightHi = (w: string) => w.replace(/ratti/i, "रत्ती");

  type C = { r: number; g: number; b: number };
  const fillRect = (pg: PDFPage, xMm: number, yTopMm: number, wMm: number, hMm: number, fill?: C, border?: C) => {
    const p = pt(xMm, yTopMm + hMm, mode); // bottom-left of the rect
    pg.drawRectangle({
      x: p.x, y: p.y, width: mm(wMm), height: mm(hMm),
      color: fill ? rgb(fill.r, fill.g, fill.b) : undefined,
      borderColor: border ? rgb(border.r, border.g, border.b) : undefined,
      borderWidth: border ? 0.5 : 0,
    });
  };

  // -- Remedies: one block per planet (heading + indented, wrapped body) --
  /** Maroon banner like the sample. cursor.yMm = baseline of the first text line, so the
   *  banner sits just above it and the cursor ends up where the body text starts. */
  const BANNER_TOP_OFFSET = 4.6, AFTER_BANNER = 7.8;
  /** keepWithMm = height of the content that must stay on the same page as the banner. */
  const drawSectionBanner = (title: string, keepWithMm = rb.lineHeightMm * 2) => {
    ensureSpace(AFTER_BANNER + keepWithMm);
    // never let the banner climb into the letterhead header when a section starts a fresh page
    const top = Math.max(cursor.yMm - BANNER_TOP_OFFSET, CONTENT.topMm);
    drawBanner(cursor.page, font, title, rb.startXMm, top, rb.widthMm, {
      dxMm: mode === "print" ? CALIBRATION.offsetXMm : 0, dyMm: mode === "print" ? CALIBRATION.offsetYMm : 0,
    });
    cursor.yMm += AFTER_BANNER + (top - (cursor.yMm - BANNER_TOP_OFFSET));
  };
  const drawSectionTitle = drawSectionBanner;
  const blockHeightOf = (row: PdfRemedyRow) => {
    const w = rb.widthMm - rb.indentMm;
    const n = row.remedyLines.flatMap((l) => m.wrap(`• ${l}`, w, rb.bodyFontSize)).length + (row.notes ? m.wrap(`टिप्पणी: ${row.notes}`, w, rb.bodyFontSize).length : 0);
    return rb.headingLineHeightMm + n * rb.lineHeightMm;
  };

  const drawRemedies = () => {
    if (data.remedyRows.length === 0) return;
    drawSectionBanner(L("heading_remedies", "ग्रह उपाय"), blockHeightOf(data.remedyRows[0])); // banner never sits alone at a page end
    data.remedyRows.forEach((row) => {
      const remedyLines = row.remedyLines.flatMap((l) => m.wrap(`• ${l}`, rb.widthMm - rb.indentMm, rb.bodyFontSize));
      const notesLines = row.notes ? m.wrap(`टिप्पणी: ${row.notes}`, rb.widthMm - rb.indentMm, rb.bodyFontSize) : [];
      const bodyLines = [...remedyLines, ...notesLines];
      const blockHeightMm = rb.headingLineHeightMm + bodyLines.length * rb.lineHeightMm;
      ensureSpace(blockHeightMm);
      const color = PLANET_COLORS[row.planet] ?? DEFAULT_TEXT_COLOR;
      drawText(cursor.page, font, row.planet, rb.startXMm, cursor.yMm, mode, { size: rb.headingFontSize, color });
      cursor.yMm += rb.headingLineHeightMm;
      bodyLines.forEach((line) => {
        drawText(cursor.page, font, line, rb.startXMm + rb.indentMm, cursor.yMm, mode, { size: rb.bodyFontSize });
        cursor.yMm += rb.lineHeightMm;
      });
      cursor.yMm += rb.blockGapMm;
    });
  };

  // -- Gemstones: dynamic RemedyPicker gemstone selection + standard gem rows --
  const drawGemstones = () => {
    if (data.gemRows.length === 0 && !data.selectedGemstone) return;
    drawSectionTitle(L("heading_gemstones", "रत्न"));
    if (data.selectedGemstone) {
      ensureSpace(GEMSTONE_BLOCK.rowHeightMm * 2);
      const { gemstoneName, selectedWeight, selectedPrice, quality } = data.selectedGemstone;
      const qualStr = quality ? ` (${quality})` : "";
      const selectedLine = `अनुशंसित रत्न: ${gemstoneName} · ${selectedWeight}${qualStr} · मूल्य: ₹${selectedPrice}`;
      drawTextFit(cursor.page, font, m, selectedLine, GEMSTONE_BLOCK.startXMm, cursor.yMm, rb.widthMm, mode, GEMSTONE_BLOCK.fontSize + 1, 7, SECTION_HEADING_COLOR);
      cursor.yMm += GEMSTONE_BLOCK.rowHeightMm + 2;
    }

    data.gemRows.forEach((g) => {
      ensureSpace(GEMSTONE_BLOCK.rowHeightMm);
      const color = PLANET_COLORS[g.planet] ?? DEFAULT_TEXT_COLOR;
      const rowYMm = cursor.yMm;
      const r = GEMSTONE_BLOCK.iconMm / 2;
      const cc = pt(GEMSTONE_BLOCK.startXMm + r, rowYMm - 1.2, mode);
      cursor.page.drawCircle({ x: cc.x, y: cc.y, size: mm(r), color: rgb(color.r, color.g, color.b) });
      cursor.page.drawCircle({ x: cc.x, y: cc.y, size: mm(r), borderColor: rgb(0.25, 0.25, 0.25), borderWidth: 0.4 });
      const rud = g.rudraksha ? ` · रुद्राक्ष: ${g.rudraksha}` : "";
      const price = g.price ? ` · मूल्य: ${g.price}` : "";
      const line = `रत्न: ${g.planet} — ${hi(STONE_HI, g.stone)} · ${weightHi(g.weight)} · ${hi(METAL_HI, g.metal)} · ${hi(FINGER_HI, g.finger)} · ${hi(DAY_HI, g.day)}${rud}${price}`;
      drawTextFit(cursor.page, font, m, line, GEMSTONE_BLOCK.startXMm + GEMSTONE_BLOCK.iconMm + 2, rowYMm, rb.widthMm - GEMSTONE_BLOCK.iconMm - 2, mode, GEMSTONE_BLOCK.fontSize, 7, color);
      cursor.yMm += GEMSTONE_BLOCK.rowHeightMm;
    });
  };

  // -- Anushthan: editable-title + bordered 3-column table (name/purpose/dakshina) --
  const drawAnushthan = (sec: PdfSection) => {
    // Only the first N selected anushthan are printed on the pad.
    const rows = (data.anushthanRows ?? []).slice(0, ANUSHTHAN_PRINT_LIMIT);
    if (rows.length === 0) return;
    const T = ANUSHTHAN_TABLE;
    const x0 = rb.startXMm, w = rb.widthMm;
    const w1 = w * T.col1FracW, w2 = w * T.col2FracW, w3 = w - w1 - w2;
    const cols = [
      { x: x0, w: w1, label: sec.col1 || "अनुष्ठान" },
      { x: x0 + w1, w: w2, label: sec.col2 || "उद्देश्य" },
      { x: x0 + w1 + w2, w: w3, label: sec.col3 || "दक्षिणा" },
    ];
    const totalH = AFTER_BANNER + T.headerHeightMm + rows.length * T.rowHeightMm + 2;
    ensureSpace(totalH);
    // section banner (title editable from admin)
    drawSectionBanner(sec.title || "अनुष्ठान");
    const pg = cursor.page;
    // header row
    const headerTop = cursor.yMm;
    cols.forEach((c) => {
      fillRect(pg, c.x, headerTop, c.w, T.headerHeightMm, T.headerFillColor, T.borderColor);
      drawTextFit(pg, font, m, c.label, c.x + T.cellPadMm, headerTop + T.headerHeightMm - T.cellPadMm, c.w - T.cellPadMm * 2, mode, T.headerFontSize, 6.5, T.headerTextColor);
    });
    cursor.yMm += T.headerHeightMm;
    // data rows
    rows.forEach((rrow, ri) => {
      const rowTop = cursor.yMm;
      const vals = [rrow.title, rrow.purpose, rrow.dakshina];
      cols.forEach((c, ci) => {
        fillRect(pg, c.x, rowTop, c.w, T.rowHeightMm, ri % 2 ? T.rowFillB : T.rowFillA, T.borderColor);
        drawTextFit(pg, font, m, vals[ci] ?? "", c.x + T.cellPadMm, rowTop + T.rowHeightMm - T.cellPadMm, c.w - T.cellPadMm * 2, mode, T.cellFontSize, 6.5);
      });
      cursor.yMm += T.rowHeightMm;
    });
    cursor.yMm += T.afterGapMm; // 5–8mm clear space before the next section (gemstones)
  };

  // ======================= ACHARYA PATHAK LAYOUT =======================
  // Page 1: लग्न कुण्डली (left) + विवरण (right), then उपाय एवं निवारण. All Hindi.
  const maroon = T_MAROON;
  const GOLD = { r: 0.8, g: 0.62, b: 0.22 };
  const drawChart = (pg: PDFPage, xMm: number, topMm: number, sizeMm: number, ascSign: number, planets: PdfPlanet[]) => {
    const G = KUNDALI_GRID, HN = KUNDALI_HOUSE_NUMBER, k = sizeMm / 64;
    const x0 = xMm, y0 = topMm, x1 = xMm + sizeMm, y1 = topMm + sizeMm, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const ln = (a: number, b: number, c: number, d: number, w: number) => pg.drawLine({ start: pt(a, b, mode), end: pt(c, d, mode), thickness: w, color: rgb(G.lineColor.r, G.lineColor.g, G.lineColor.b) });
    const bx = pt(x0, y1, mode);
    pg.drawRectangle({ x: bx.x, y: bx.y, width: mm(sizeMm), height: mm(sizeMm), color: rgb(G.fillColor.r, G.fillColor.g, G.fillColor.b) });
    ln(x0, y0, x1, y1, G.innerWidth); ln(x1, y0, x0, y1, G.innerWidth);
    ln(mx, y0, x0, my, G.innerWidth); ln(x0, my, mx, y1, G.innerWidth); ln(mx, y1, x1, my, G.innerWidth); ln(x1, my, mx, y0, G.innerWidth);
    pg.drawRectangle({ x: bx.x, y: bx.y, width: mm(sizeMm), height: mm(sizeMm), borderColor: rgb(G.lineColor.r, G.lineColor.g, G.lineColor.b), borderWidth: G.outerWidth });
    // decorative gold outer frame + corner / centre ornaments
    const gold = rgb(0.8, 0.62, 0.22), fo = 1.4;
    const fb = pt(x0 - fo, y1 + fo, mode);
    pg.drawRectangle({ x: fb.x, y: fb.y, width: mm(sizeMm + fo * 2), height: mm(sizeMm + fo * 2), borderColor: gold, borderWidth: 1.1 });
    const dot = (cx: number, cy: number, r: number) => { const c = pt(cx, cy, mode); pg.drawCircle({ x: c.x, y: c.y, size: mm(r), color: gold }); };
    [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].forEach(([a, b]) => dot(a, b, 1.1));
    [[mx, y0], [x1, my], [mx, y1], [x0, my]].forEach(([a, b]) => dot(a, b, 0.8));
    dot(mx, my, 1.3);
    const byHouse: Record<number, PdfPlanet[]> = {};
    for (const p of planets) (byHouse[p.house] ||= []).push(p);
    const ps = KUNDALI_PLANET.fontSize * Math.min(1.15, k), lineMm = KUNDALI_PLANET.lineMm * Math.min(1.15, k);
    for (let h = 1; h <= 12; h++) {
      const [fx, fy] = HOUSE_CENTERS[h];
      const cx = x0 + fx * sizeMm, cy = y0 + fy * sizeMm;
      const label = String(((ascSign + (h - 1)) % 12) + 1);
      const lw = m.mm(label, HN.fontSize);
      drawText(pg, font, label, cx - lw / 2, cy + (HN.dyMm[h] ?? -5) * k, mode, { size: HN.fontSize, color: HN.color });
      const arr = byHouse[h];
      if (!arr?.length) continue;
      const startY = cy - ((arr.length - 1) * lineMm) / 2;
      arr.forEach((p, i) => {
        const t = `${p.abbr} ${p.degree}°`;
        const w = m.mm(t, ps);
        const color = PLANET_COLORS[p.name] ?? DEFAULT_TEXT_COLOR;
        drawText(pg, font, t, cx - w / 2, startY + i * lineMm, mode, { size: ps, color });
        if (p.retro) drawText(pg, font, "वक्री", cx - w / 2 + w + 0.3, startY + i * lineMm - 1.8, mode, { size: ps * 0.5, color });
      });
    }
  };

  {
    const X0 = CONTENT.leftMm, TOP = CONTENT.topMm;
    const colW = 90, gap = 10, X1 = X0 + colW + gap, W1 = CONTENT.rightMm - X1;
    const bannerAt = (title: string, x: number, w: number) =>
      drawBanner(cursor.page, font, title, x, TOP, w, { dxMm: mode === "print" ? CALIBRATION.offsetXMm : 0, dyMm: mode === "print" ? CALIBRATION.offsetYMm : 0 });
    const CH = 66;
    const d1 = data.charts?.[0];
    bannerAt(L("heading_kundali", "लग्न कुण्डली"), X0, colW);
    drawChart(cursor.page, X0 + (colW - CH) / 2, TOP + 11.5, CH, d1?.ascSign ?? data.ascRashi ?? 0, d1?.planets ?? data.planets);
    bannerAt("विवरण", X1, W1);

    // details block: "लेबल : मान"
    let y = TOP + 15;
    const lblW = 24;
    const row = (k: string, v: string, labelColor: C = DEFAULT_TEXT_COLOR) => {
      if (!v) return;
      drawText(cursor.page, font, k, X1 + 1, y, mode, { size: 9.5, color: labelColor });
      drawText(cursor.page, font, ":", X1 + lblW - 2, y, mode, { size: 9.5 });
      drawTextFit(cursor.page, font, m, v, X1 + lblW + 1, y, W1 - lblW - 2, mode, 9.5, 6.5);
      y += 6.2;
    };
    row(L("plabel_name", "नाम"), data.patientName);
    row(L("plabel_mobile", "मोबाइल"), data.mobile);
    row(L("plabel_gender", "लिंग"), data.gender);
    row(L("plabel_birth", "जन्म"), `${data.dob}${data.tob ? " " + data.tob : ""}`);
    row(L("plabel_place", "स्थान"), data.place);
    row(L("plabel_date", "दिनांक"), data.date);
    row("जन्म राशि", data.moonSign ? `${data.moonSign}${data.lagna ? ` (${data.lagna} लग्न)` : ""}` : "");

    // thin gold divider, then dasha / dosh / yog
    y += 0.5;
    const ln = pt(X1, y - 3.2, mode), ln2 = pt(X1 + W1, y - 3.2, mode);
    cursor.page.drawLine({ start: ln, end: ln2, thickness: 0.7, color: rgb(GOLD.r, GOLD.g, GOLD.b) });
    y += 2;
    const dashaLabels: Record<string, string> = { mahadasha: L("label_mahadasha", "महादशा"), antardasha: L("label_antardasha", "अन्तर्दशा"), pratyantar: L("label_pratyantar", "प्र० दशा"), dosha: L("label_dosha", "दोष"), yog: L("label_yog", "योग") };
    DASHA_ORDER.forEach((k) => {
      const v = toHindi((data[k] || "").trim());
      if (!v) return;
      const lines = m.wrap(v, W1 - lblW - 2, 9);
      drawText(cursor.page, font, dashaLabels[k], X1 + 1, y, mode, { size: 10, color: maroon });
      drawText(cursor.page, font, "-", X1 + lblW - 3, y, mode, { size: 10, color: maroon });
      lines.slice(0, 3).forEach((l, i) => drawText(cursor.page, font, l, X1 + lblW + 1, y + i * 4.6, mode, { size: 9 }));
      y += Math.max(6.4, Math.min(lines.length, 3) * 4.6 + 1.8);
    });

    cursor.yMm = Math.max(TOP + 11.5 + CH + 4, y) + 8; // below the Kundali and the details
  }

  // -- Remedies in the new layout: pill heading per group (Hindi) + gold-diamond bullets --
  const GROUP_HI: Record<string, string> = { Miscellaneous: "विविध", Special: "विशेष", Lagna: "लग्न", Ascendant: "लग्न" };
  const groupName = (g: string) => GROUP_HI[g] ?? toHindi(g);
  const drawDiamond = (pg: PDFPage, xMm: number, yMm: number, sizeMm: number) => {
    const c = pt(xMm, yMm, mode);
    pg.drawSquare({ x: c.x, y: c.y, size: mm(sizeMm), rotate: degrees(45), color: rgb(T_MAROON.r, T_MAROON.g, T_MAROON.b) });
  };
  const drawRemediesPathak = () => {
    if (data.remedyRows.length === 0) return;
    drawSectionBanner("उपाय एवं निवारण", rb.headingLineHeightMm + rb.lineHeightMm * 2);
    data.remedyRows.forEach((row) => {
      const w = rb.widthMm - rb.indentMm - 2;
      const bodyLines = [
        ...row.remedyLines.map((l) => m.wrap(toHindi(l.replace(/^•\s*/, "")), w, rb.bodyFontSize)),
        ...(row.notes ? [m.wrap(`टिप्पणी: ${toHindi(row.notes)}`, w, rb.bodyFontSize)] : []),
      ];
      const nLines = bodyLines.reduce((a, b) => a + b.length, 0);
      ensureSpace(rb.headingLineHeightMm + 2 + nLines * rb.lineHeightMm);
      const title = `${groupName(row.planet)} :`;
      const tw = m.mm(title, 10.5) + 7;
      // pill
      const pp = pt(rb.startXMm, cursor.yMm + 2, mode);
      cursor.page.drawRectangle({ x: pp.x, y: pp.y, width: mm(tw), height: mm(7), color: rgb(1, 0.93, 0.72), borderColor: rgb(GOLD.r, GOLD.g, GOLD.b), borderWidth: 0.6, borderRadius: mm(3.5) } as never);
      drawText(cursor.page, font, title, rb.startXMm + 3.5, cursor.yMm - 0.2, mode, { size: 10.5, color: T_MAROON });
      cursor.yMm += rb.headingLineHeightMm + 2;
      bodyLines.forEach((wrapped) => {
        wrapped.forEach((line, i) => {
          if (i === 0) drawDiamond(cursor.page, rb.startXMm + 3, cursor.yMm - 1.5, 1.6);
          drawText(cursor.page, font, line, rb.startXMm + rb.indentMm, cursor.yMm, mode, { size: rb.bodyFontSize });
          cursor.yMm += rb.lineHeightMm;
        });
      });
      cursor.yMm += rb.blockGapMm;
    });
  };

  const defaultSections: PdfSection[] = [
    { id: "anushthan", title: "अनुष्ठान", enabled: true },
    { id: "remedies", title: "उपाय", enabled: true },
    { id: "gemstones", title: "रत्न", enabled: true },
  ];
  const sections = data.sections && data.sections.length ? data.sections : defaultSections;
  for (const sec of sections) {
    if (sec.enabled === false) continue;
    if (sec.id === "remedies") drawRemediesPathak();
    else if (sec.id === "gemstones") drawGemstones();
    else if (sec.id === "anushthan") drawAnushthan(sec);
  }

  // ---- notes (flows just below the last section, same cursor) ----
  if (data.notes) {
    const lines = m.wrap(`टिप्पणी: ${data.notes}`, NOTES_FIELD.widthMm, NOTES_FIELD.fontSize);
    ensureSpace(lines.length * NOTES_FIELD.lineHeightMm);
    // Keep the general astrologer Tipanni visually separate from the
    // planet-wise remedy notes above it, with a little breathing room.
    cursor.yMm += NOTES_FIELD.topOffsetMm;
    lines.forEach((line, i) => drawText(cursor.page, font, line, NOTES_FIELD.xMm, cursor.yMm + i * NOTES_FIELD.lineHeightMm, mode, { size: NOTES_FIELD.fontSize }));
    cursor.yMm += lines.length * NOTES_FIELD.lineHeightMm;
  }

  // ---- permanent astrologer signature (EVERY PDF) — right-aligned after the content ----
  // Auto-loaded from /public each time. `no-store` = a replaced file is picked up next time.
  try {
    const sigBytes = await loadAsset(SIGNATURE.path, { optional: true, noStore: true }); // cached for the page's life (a 404 is remembered)
    if (sigBytes) {
      const sig = await doc.embedPng(sigBytes);
      const wPt = mm(SIGNATURE.widthMm);
      const hPt = sig.height * (wPt / sig.width); // proportional height
      const hMm = hPt / MM_TO_PT;
      ensureSpace(hMm + 2);
      const bl = pt(SIGNATURE.rightMm - SIGNATURE.widthMm, cursor.yMm + 2 + hMm, mode); // top-left → bottom-left
      cursor.page.drawImage(sig, { x: bl.x, y: bl.y, width: wPt, height: hPt });
    }
  } catch {
    /* signature file not present yet — skip silently */
  }

  const bytes = await doc.save();
  return new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
}

/** Trigger a browser download of a generated PDF blob. */
export function downloadPdf(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Open a generated PDF blob in a new tab. */
export function openPdfInNewTab(blob: Blob) {
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
}
