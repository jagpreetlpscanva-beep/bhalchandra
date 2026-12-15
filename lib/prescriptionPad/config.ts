/**
 * PRESCRIPTION PAD — PDF CONFIG (single source of truth, all in mm)
 * =================================================================
 * The PDF is a COMPLETE document: the Acharya Bhalchandra D Pathak letterhead (header +
 * "Five Elements" side strip + services footer) is drawn as the page background on
 * EVERY page, and the patient box,
 * Kundali chart box, dasha panel, remedies, gemstones etc. are all drawn on top
 * of it. Save, Print, Share and WhatsApp all produce the same full page.
 *
 * Coordinates are millimetres from the TOP-LEFT of the page. generatePdf.ts
 * converts them to pdf-lib's bottom-left points. Tune here only.
 *
 * Letterhead image: 1055 x 1491 px = A4 (JPEG, ~240 KB — keep it a JPEG: a PNG
 * letterhead is 8x bigger and slow to decode in the browser). Its header ends at
 * ~62 mm, the "Five Elements" strip covers x < 28 mm and the services footer
 * starts at ~250 mm, so all content lives in the free band below.
 */

export const MM_TO_PT = 2.83464567;
const mm = (v: number) => v * MM_TO_PT;

/** Physical page — A4 (matches the letterhead artwork). Print at 100% / Actual Size. */
export const PAGE = {
  widthMm: 210,
  heightMm: 297,
  get widthPt() { return mm(this.widthMm); },
  get heightPt() { return mm(this.heightMm); },
  /** Acharya Bhalchandra D Pathak letterhead — drawn full-page behind every page of the PDF. */
  backgroundImagePath: "/prescription/letterhead-pathak.jpg",
};

/** Optional printer nudge applied to every field (mm). Leave 0 unless a test print is off. */
export const CALIBRATION = { offsetXMm: 0, offsetYMm: 0 };

export type Box = { xMm: number; yMm: number; widthMm: number; heightMm: number };

/** Free band: right of the "Five Elements" strip, below the header, above the footer. */
export const CONTENT = { leftMm: 10, rightMm: 200, topMm: 72, bottomMm: 257 };
const CONTENT_W = CONTENT.rightMm - CONTENT.leftMm; // 164

/* ---- Patient details box (top of page 1) ---- */
export const PATIENT_BOX: Box = { xMm: CONTENT.leftMm, yMm: CONTENT.topMm, widthMm: CONTENT_W, heightMm: 24 };
export const PATIENT_BLOCK = { padXMm: 4, firstLineMm: 5.8, lineHeightMm: 5.1, fontSize: 9.5, colGapMm: 82 };
export const BOX_STYLE = {
  borderColor: { r: 0.55, g: 0.08, b: 0.08 },
  fillColor: { r: 1, g: 0.975, b: 0.9 },
  borderWidth: 1,
};

/* ---- Section banner (maroon bar, white text) — same look as the approved sample ---- */
export const BANNER = {
  heightMm: 6.5,
  fontSize: 10.5,
  padXMm: 3.5,
  from: { r: 0.42, g: 0.05, b: 0.09 },
  to: { r: 0.66, g: 0.1, b: 0.17 },
  textColor: { r: 1, g: 1, b: 1 },
  lineColor: { r: 0.82, g: 0.62, b: 0.22 },
  slices: 24,
};

/* ---- Lagna Kundali — a REAL square box with the full North-Indian grid drawn ---- */
/** yMm = TOP of the banner above the chart. */
export const KUNDALI_TITLE = { xMm: CONTENT.leftMm, yMm: 94, fontSize: BANNER.fontSize };
export const KUNDALI_BOX: Box = { xMm: CONTENT.leftMm, yMm: 102, widthMm: 64, heightMm: 64 };
export const KUNDALI_GRID = {
  fillColor: { r: 1, g: 0.99, b: 0.955 },
  lineColor: { r: 0.55, g: 0.08, b: 0.08 },
  outerWidth: 1.6,
  innerWidth: 0.8,
};
export const KUNDALI_PLANET = { fontSize: 8.5, lineMm: 3.5 };
/** Small rashi number (1–12) printed in each house, above the planet labels. */
export const KUNDALI_HOUSE_NUMBER = {
  fontSize: 6,
  color: { r: 0.45, g: 0.45, b: 0.45 },
  /** vertical offset (mm) from the house centre — chosen per house shape so the
   *  number never sits on a grid line: diamonds above, top triangles below,
   *  bottom triangles just above the base, side triangles slightly above. */
  dyMm: { 1: -6.4, 4: -6.4, 7: -6.4, 10: -6.4, 2: 5, 12: 5, 6: -3.4, 8: -3.4, 3: -4.5, 5: -4.5, 9: -4.5, 11: -4.5 } as Record<number, number>,
};
/** House centres as fractions of the box (North-Indian layout, house1 = top diamond). */
export const HOUSE_CENTERS: Record<number, [number, number]> = {
  1: [0.5, 0.24], 2: [0.25, 0.11], 3: [0.11, 0.25], 4: [0.25, 0.5], 5: [0.11, 0.75],
  6: [0.25, 0.89], 7: [0.5, 0.76], 8: [0.75, 0.89], 9: [0.89, 0.75], 10: [0.75, 0.5],
  11: [0.89, 0.25], 12: [0.75, 0.11],
};

/* ---- Dasha panel (right of the Kundali): 5 bordered rows, label | value ---- */
export const DASHA_PANEL = {
  xMm: 102,
  yMm: 102,
  widthMm: CONTENT.rightMm - 102, // 94
  heightMm: 64,
  labelWidthMm: 28,
  cellPadMm: 2.5,
  titleFontSize: BANNER.fontSize,
  titleYMm: 94, // TOP of the banner
  labelFontSize: 10,
  valueFontSize: 9.5,
  valueMinFontSize: 7,
  maxValueLines: 3,
  lineHeightMm: 4.2,
  labelFill: { r: 1, g: 0.93, b: 0.72 },
  valueFill: { r: 1, g: 1, b: 1 },
};
export const DASHA_ORDER = ["mahadasha", "antardasha", "pratyantar", "dosha", "yog"] as const;

/** Astrologer's permanent digital signature (transparent PNG). Drawn once, on the
 *  last page, right-aligned just after the content. Replace the file (same name)
 *  and every future PDF picks it up. Missing file = silently skipped. */
export const SIGNATURE = {
  path: "/signatures/vedic-divine-astro-signature.png",
  widthMm: 32,
  rightMm: CONTENT.rightMm,
};
/** PDF: cap the Anushthan table to the first N selected rows. */
export const ANUSHTHAN_PRINT_LIMIT = 3;

/* ---- Flowing content (remedies / anushthan / gemstones / notes) ---- */
export const REMEDY_BLOCK = {
  startXMm: CONTENT.leftMm,
  startYMm: 177, // first block on page 1 (just below the Kundali + dasha row)
  widthMm: CONTENT_W,
  indentMm: 6,
  headingFontSize: 11.5,
  bodyFontSize: 11,
  lineHeightMm: 6,
  headingLineHeightMm: 8,
  blockGapMm: 4,
  bottomLimitMm: CONTENT.bottomMm,
  /** overflow pages carry the same letterhead, so they start under its header too. */
  continuationTopMm: CONTENT.topMm,
  continuationBottomMm: CONTENT.bottomMm,
};

/* ---- Gemstones — each row with a small colour gem marker ---- */
export const GEMSTONE_BLOCK = { startXMm: CONTENT.leftMm, startYMm: 176, rowHeightMm: 7, fontSize: 9.5, iconMm: 4 };

/* ---- Anushthan (अनुष्ठान) — bordered 3-column table (name / purpose / dakshina). ---- */
export const ANUSHTHAN_TABLE = {
  headingFontSize: 11.5,
  headerFontSize: 9.5,
  headerTextColor: { r: 1, g: 1, b: 1 },
  rowFillA: { r: 1, g: 0.975, b: 0.9 },
  rowFillB: { r: 0.99, g: 0.93, b: 0.8 },
  cellFontSize: 9.5,
  headerHeightMm: 6.5,
  rowHeightMm: 6.5,
  col1FracW: 1 / 3,
  col2FracW: 1 / 3,
  cellPadMm: 1.8,
  afterGapMm: 6,
  borderColor: { r: 0.8, g: 0.68, b: 0.42 },
  headerFillColor: { r: 0.5, g: 0.07, b: 0.11 },
};

/* ---- Heading colour used for drawn section titles. ---- */
export const SECTION_HEADING_COLOR = { r: 0.63, g: 0.08, b: 0.08 };

/* ---- Free-text notes (flows after the last section) ---- */
export const NOTES_FIELD = { xMm: CONTENT.leftMm, widthMm: CONTENT_W, fontSize: 8.5, lineHeightMm: 4.2, topOffsetMm: 2.5 };

/* ---- Gemstone term → Hindi (astrologer's saved data is usually English) ---- */
export const STONE_HI: Record<string, string> = {
  "Ruby (Manik)": "माणिक", "Pearl (Moti)": "मोती", "Red Coral (Moonga)": "मूंगा",
  "Emerald (Panna)": "पन्ना", "Yellow Sapphire (Pukhraj)": "पुखराज", "Diamond (Heera)": "हीरा",
  "Blue Sapphire (Neelam)": "नीलम", "Hessonite (Gomed)": "गोमेद", "Cat's Eye (Lehsunia)": "लहसुनिया",
};
export const METAL_HI: Record<string, string> = {
  "Gold": "सोना", "Silver": "चांदी", "Copper": "तांबा",
  "Gold / Copper": "सोना/तांबा", "Copper / Gold": "तांबा/सोना", "Silver / Platinum": "चांदी/प्लैटिनम",
};
export const FINGER_HI: Record<string, string> = {
  "Ring Finger": "अनामिका", "Little Finger": "कनिष्ठा", "Index Finger": "तर्जनी", "Middle Finger": "मध्यमा",
};
export const DAY_HI: Record<string, string> = {
  "Sunday": "रविवार", "Monday": "सोमवार", "Tuesday": "मंगलवार", "Wednesday": "बुधवार",
  "Thursday": "गुरुवार", "Friday": "शुक्रवार", "Saturday": "शनिवार",
};

/* ---- Traditional planet colours (RGB 0-1). Keyed by BOTH English & Hindi. ---- */
const C = {
  sun: { r: 0.89, g: 0.4, b: 0.1 },
  moon: { r: 0.36, g: 0.42, b: 0.55 },
  mars: { r: 0.8, g: 0.13, b: 0.13 },
  mercury: { r: 0.1, g: 0.56, b: 0.24 },
  jupiter: { r: 0.72, g: 0.52, b: 0.04 },
  venus: { r: 0.75, g: 0.15, b: 0.64 },
  saturn: { r: 0.1, g: 0.14, b: 0.32 },
  rahu: { r: 0.33, g: 0.33, b: 0.33 },
  ketu: { r: 0.48, g: 0.29, b: 0.12 },
};
export const PLANET_COLORS: Record<string, { r: number; g: number; b: number }> = {
  Sun: C.sun, "सूर्य": C.sun,
  Moon: C.moon, "चंद्र": C.moon, "चन्द्र": C.moon,
  Mars: C.mars, "मंगल": C.mars,
  Mercury: C.mercury, "बुध": C.mercury,
  Jupiter: C.jupiter, "गुरु": C.jupiter,
  Venus: C.venus, "शुक्र": C.venus,
  Saturn: C.saturn, "शनि": C.saturn,
  Rahu: C.rahu, "राहु": C.rahu,
  Ketu: C.ketu, "केतु": C.ketu,
};
export const DEFAULT_TEXT_COLOR = { r: 0.13, g: 0.13, b: 0.13 };

export type PdfMode = "digital" | "print";

/* ---- "About the Astrologer" cover page (first page of reports) ----
   Edit the text / photo here; every report picks it up. Wrap words in **double
   asterisks** to make them bold. The photo is /public/prescription/astrologer.jpg
   (replace the file, same name). Missing photo = the box is drawn without it. */
export const ABOUT_PAGE = {
  /** Also put the cover page in the digital Prescription PDF (not in Print). */
  inPrescription: false,
  photoPath: "/prescription/astrologer.jpg",
  photoWidthMm: 26,
  heading: "ABOUT THE ASTROLOGER",
  subheading: "Vedic Astrologer | Numerologist | Vastu Consultant | Spiritual Guide",
  paragraphs: [
    "**Ricky Bansal (Ram Krishan Bansal)** is a Vedic Astrologer, Numerologist, Vastu Consultant and Spiritual Guide, operating from Canada and serving a diverse clientele across the globe.",
    "His fascination with astrology dates back to his childhood, which gradually evolved into a lifelong passion and professional pursuit. With more than a decade of professional experience in astrology, he combines traditional Vedic wisdom with practical insights and a deep sense of spiritual understanding.",
    "Before entering the professional field of astrology, he practised law at the High Court for nearly 13 years. His legal background has further strengthened his analytical thinking, logical reasoning and ability to understand complex human situations.",
    "He holds prestigious titles including **Jyotish Shiromani, Jyotish Bhushan and Jyotish Shri**, reflecting his dedication to the study and practice of Vedic Astrology.",
    "Having guided over **10,000 satisfied clients worldwide**, Ricky Bansal brings together traditional astrological knowledge, numerology, Vastu principles and a strong analytical approach.",
    "A deeply spiritual and grounded individual, he believes that astrology should empower people rather than create fear. His philosophy is centred on providing meaningful insights, practical solutions and clarity during life's uncertainties.",
    "His approach combines spiritual wisdom with logical reasoning, helping individuals navigate life's challenges with greater awareness, confidence, harmony and inner peace.",
  ],
  tagline: "Beyond Predictions  •  Beyond Fear  •  Towards Clarity, Purpose & Inner Peace",
  preparedForLabel: "PREPARED FOR",
  dateLabel: "Consultation date:",
  prescriptionTitle: "जन्म कुंडली रिपोर्ट",
  prescriptionSubtitle: "Vedic Birth Chart Analysis",
};
/** Cover-page layout (mm from top-left). */
export const COVER_LAYOUT = {
  titleY: 76, subtitleY: 83.5, preparedY: 95, nameY: 105.5, dateY: 112.5,
  box: { xMm: CONTENT.leftMm, yMm: 118, widthMm: CONTENT_W, heightMm: 114 },
  photoY: 120, headingGap: 6.5, bodyFontSize: 5.8, bodyLineMm: 2.45, paraGapMm: 1.0, taglineFromBottomMm: 4.5,
};
