import { REPORTS, type Report } from "./content";

/**
 * Server-safe content model + seed data (no "use client" — usable from both the
 * API route handlers and the client hook).
 */

export const POOJA_CATEGORIES = [
  "Upcoming",
  "Grah Shanti",
  "Vrat Online",
  "Festival Special",
  "Generic Puja",
  "Personalized Lagna",
  "Dosh Nivaran",
] as const;

export type PoojaCategory = (typeof POOJA_CATEGORIES)[number];

export interface Pooja {
  id: string;
  title: string;
  category: PoojaCategory;
  description: string;
  venue: string;
  /** Human-readable date shown on the card, e.g. "21 June 2026". */
  date: string;
  /** Optional ISO date (YYYY-MM-DD) — drives the live countdown when set. */
  eventDate?: string;
  image?: string;
  accent: [string, string];
  /** Banner text across the top of the card. */
  badge: string;
}

export type StoredReport = Report & { id: string };

const UJJAIN = "Pardeshwar Mandir, Ujjain";

export const DEFAULT_POOJAS: Pooja[] = [
  // ---- Upcoming ----
  {
    id: "pooja-rinmukti",
    title: "Rin Mukti (Karz Mukti Hanuman) Puja",
    category: "Upcoming",
    description: "To remove debts and financial obstacles with Hanuman's divine blessings.",
    venue: UJJAIN,
    date: "21 June 2026",
    eventDate: "2026-06-21",
    accent: ["#B23A2E", "#6E1C16"],
    badge: "Upcoming Puja • Limited Slots",
  },
  {
    id: "pooja-pitradosh",
    title: "Pitra Dosh Nivaran Puja",
    category: "Upcoming",
    description: "Resolve ancestral doshas and invite harmony & blessings into your home.",
    venue: "Ram Ghat, Ujjain",
    date: "18 June 2026",
    eventDate: "2026-06-18",
    accent: ["#C58A2E", "#7A4E12"],
    badge: "Upcoming Puja • Limited Slots",
  },
  {
    id: "pooja-sarvakarya",
    title: "Sarva Karya Siddhi Puja",
    category: "Upcoming",
    description: "For success in life, career, and spirituality. Remove blockages, delays and setbacks.",
    venue: UJJAIN,
    date: "20 June 2026",
    eventDate: "2026-06-20",
    accent: ["#A23B5B", "#5E1B33"],
    badge: "Upcoming Puja • Limited Slots",
  },

  // ---- Grah Shanti ----
  {
    id: "pooja-navagraha",
    title: "Navagraha Shanti Puja",
    category: "Grah Shanti",
    description: "Balance all nine planets in your chart to reduce obstacles and restore harmony.",
    venue: "Mahakaleshwar, Ujjain",
    date: "24 June 2026",
    eventDate: "2026-06-24",
    accent: ["#1F7A6B", "#0C3B34"],
    badge: "Grah Shanti • Limited Slots",
  },
  {
    id: "pooja-shani",
    title: "Shani Shanti Puja",
    category: "Grah Shanti",
    description: "Pacify Saturn to ease hardships, clear delays and steady your path.",
    venue: "Shani Mandir, Ujjain",
    date: "28 June 2026",
    eventDate: "2026-06-28",
    accent: ["#3A4A66", "#1B2436"],
    badge: "Grah Shanti • Limited Slots",
  },

  // ---- Vrat Online ----
  {
    id: "pooja-ekadashi",
    title: "Ekadashi Vrat Puja",
    category: "Vrat Online",
    description: "Observe Ekadashi with a guided sankalp for health, prosperity and inner peace.",
    venue: "Online · Sankalp in your name",
    date: "26 June 2026",
    eventDate: "2026-06-26",
    accent: ["#6B3FA0", "#36205C"],
    badge: "Vrat Online • Limited Slots",
  },
  {
    id: "pooja-pradosh",
    title: "Pradosh Vrat Puja",
    category: "Vrat Online",
    description: "Invoke Lord Shiva's blessings for peace, health and removal of sins.",
    venue: "Online · Sankalp in your name",
    date: "30 June 2026",
    accent: ["#2B6CB0", "#163E66"],
    badge: "Vrat Online • Limited Slots",
  },

  // ---- Festival Special ----
  {
    id: "pooja-gurupurnima",
    title: "Guru Purnima Special Puja",
    category: "Festival Special",
    description: "Honour your guru and seek wisdom, clarity and guidance for the year ahead.",
    venue: UJJAIN,
    date: "10 July 2026",
    eventDate: "2026-07-10",
    accent: ["#C08A2E", "#7A5212"],
    badge: "Festival Special • Limited Slots",
  },
  {
    id: "pooja-nagpanchami",
    title: "Nag Panchami Puja",
    category: "Festival Special",
    description: "Worship the serpent deities for protection, prosperity and family well-being.",
    venue: "Ujjain",
    date: "8 August 2026",
    eventDate: "2026-08-08",
    accent: ["#1F5A57", "#0E3331"],
    badge: "Festival Special • Limited Slots",
  },

  // ---- Generic Puja ----
  {
    id: "pooja-satyanarayan",
    title: "Satyanarayan Puja",
    category: "Generic Puja",
    description: "Invoke Lord Vishnu for prosperity, peace and the fulfilment of your wishes.",
    venue: "At your home / Online",
    date: "Any auspicious day",
    accent: ["#C58A2E", "#7A4E12"],
    badge: "Generic Puja • Book Anytime",
  },
  {
    id: "pooja-ganesh",
    title: "Ganesh Puja",
    category: "Generic Puja",
    description: "Remove obstacles and invite auspicious new beginnings into your life.",
    venue: "At your home / Online",
    date: "Any auspicious day",
    accent: ["#B23A2E", "#6E1C16"],
    badge: "Generic Puja • Book Anytime",
  },

  // ---- Personalized Lagna ----
  {
    id: "pooja-lagnadosh",
    title: "Lagna Dosha Nivaran Puja",
    category: "Personalized Lagna",
    description: "Strengthen your ascendant for confidence, direction and steady progress.",
    venue: UJJAIN,
    date: "On your personal muhurat",
    accent: ["#6B3FA0", "#36205C"],
    badge: "Personalized • Your Muhurat",
  },
  {
    id: "pooja-kundlimilan",
    title: "Kundli Milan Puja",
    category: "Personalized Lagna",
    description: "Harmonize horoscopes and seek blessings for a happy, lasting married life.",
    venue: "Online · Sankalp in your name",
    date: "On your personal muhurat",
    accent: ["#A23B5B", "#5E1B33"],
    badge: "Personalized • Your Muhurat",
  },

  // ---- Dosh Nivaran ----
  {
    id: "pooja-mangaldosh",
    title: "Mangal Dosha Nivaran Puja",
    category: "Dosh Nivaran",
    description: "Clear Mangal (Mars) dosha and remove delays and obstacles in marriage.",
    venue: "Ujjain",
    date: "22 June 2026",
    eventDate: "2026-06-22",
    accent: ["#B23A2E", "#6E1C16"],
    badge: "Dosh Nivaran • Limited Slots",
  },
  {
    id: "pooja-kaalsarp",
    title: "Kaal Sarp Dosh Nivaran Puja",
    category: "Dosh Nivaran",
    description: "Release the grip of Kaal Sarp dosha for a smoother, unobstructed life flow.",
    venue: "Trimbakeshwar",
    date: "25 June 2026",
    eventDate: "2026-06-25",
    accent: ["#1B6E5E", "#0C3B34"],
    badge: "Dosh Nivaran • Limited Slots",
  },
  {
    id: "pooja-rahuketu",
    title: "Rahu–Ketu Shanti Puja",
    category: "Dosh Nivaran",
    description: "Pacify the shadow planets to clear karmic blocks and restore clarity.",
    venue: "Ujjain",
    date: "27 June 2026",
    eventDate: "2026-06-27",
    accent: ["#3A4A66", "#1B2436"],
    badge: "Dosh Nivaran • Limited Slots",
  },
];

export const DEFAULT_REPORTS: StoredReport[] = REPORTS.map((r, i) => ({
  id: `report-${i + 1}`,
  ...r,
}));

/* ---------------- Courses ---------------- */

export const COURSE_CATEGORIES = [
  "Astrology",
  "Numerology",
  "Vastu",
  "Palmistry",
  "Spiritual",
] as const;
export type CourseCategory = (typeof COURSE_CATEGORIES)[number];

export interface Course {
  id: string;
  title: string;
  category: CourseCategory;
  description: string;
  level: string;
  lessons: string;
  price: string;
  thumbnail?: string;
  /** Recorded-session link (YouTube/Vimeo/Drive/MP4). */
  videoUrl?: string;
  accent: [string, string];
  badge?: string;
  /** Optional extras used by the redesigned courses grid — all optional so older records keep working. */
  rating?: number;
  reviewCount?: number;
  originalPrice?: string;
  certificate?: boolean;
  lifetimeAccess?: boolean;
  downloadableResources?: boolean;
  mobileFriendly?: boolean;
}

export const DEFAULT_COURSES: Course[] = [
  {
    id: "course-vedic-foundation",
    title: "Vedic Astrology Foundation",
    category: "Astrology",
    description: "Learn the fundamentals of Vedic astrology — houses, planets, signs and how to read a chart.",
    level: "Beginner",
    lessons: "14 lessons · 8h",
    price: "₹2,999",
    accent: ["#3B4FA0", "#1E2A66"],
    badge: "Bestseller",
    rating: 4.8,
    reviewCount: 128,
    certificate: true,
    lifetimeAccess: true,
    mobileFriendly: true,
  },
  {
    id: "course-predictive",
    title: "Predictive Astrology Mastery",
    category: "Astrology",
    description: "Master dashas, transits and yogas to make accurate, confident predictions.",
    level: "Advanced",
    lessons: "20 lessons · 12h",
    price: "₹5,499",
    accent: ["#6B3FA0", "#36205C"],
    rating: 4.9,
    reviewCount: 86,
    certificate: true,
    lifetimeAccess: true,
  },
  {
    id: "course-numerology-basics",
    title: "Numerology Basics",
    category: "Numerology",
    description: "Understand numbers and their powerful impact on your life and destiny.",
    level: "Beginner",
    lessons: "10 lessons · 5h",
    price: "₹1,999",
    accent: ["#1F7A6B", "#0C3B34"],
    rating: 4.6,
    reviewCount: 74,
    lifetimeAccess: true,
    mobileFriendly: true,
  },
  {
    id: "course-name-numerology",
    title: "Advanced Name Numerology",
    category: "Numerology",
    description: "Correct and design names for harmony, success and prosperity.",
    level: "Intermediate",
    lessons: "12 lessons · 6h",
    price: "₹3,499",
    accent: ["#2B6CB0", "#163E66"],
    rating: 4.7,
    reviewCount: 41,
    certificate: true,
  },
  {
    id: "course-vastu-home",
    title: "Vastu Shastra Masterclass",
    category: "Vastu",
    description: "Create positive energy in your space and attract health, wealth & peace.",
    level: "Intermediate",
    lessons: "16 lessons · 9h",
    price: "₹2,199",
    accent: ["#C08A2E", "#7A5212"],
    rating: 4.6,
    reviewCount: 52,
    lifetimeAccess: true,
    mobileFriendly: true,
  },
  {
    id: "course-vastu-business",
    title: "Vastu for Business",
    category: "Vastu",
    description: "Optimize your workplace layout for growth, focus and financial success.",
    level: "Intermediate",
    lessons: "11 lessons · 6h",
    price: "₹3,999",
    accent: ["#A23B5B", "#5E1B33"],
    rating: 4.5,
    reviewCount: 33,
  },
  {
    id: "course-palmistry-essentials",
    title: "Palmistry – The Complete Guide",
    category: "Palmistry",
    description: "Learn the art of palm reading and decode the secrets of hand lines.",
    level: "Intermediate",
    lessons: "18 lessons · 10h",
    price: "₹2,499",
    accent: ["#B23A2E", "#6E1C16"],
    rating: 4.7,
    reviewCount: 64,
    certificate: true,
    downloadableResources: true,
  },
  {
    id: "course-palmistry-advanced",
    title: "Advanced Palm Reading",
    category: "Palmistry",
    description: "Go deeper into signs, timing and combinations for precise readings.",
    level: "Advanced",
    lessons: "14 lessons · 7h",
    price: "₹3,299",
    accent: ["#3A4A66", "#1B2436"],
    rating: 4.6,
    reviewCount: 28,
  },
  {
    id: "course-mantra-meditation",
    title: "Spiritual Growth & Meditation",
    category: "Spiritual",
    description: "Elevate your consciousness and connect with your higher self.",
    level: "All levels",
    lessons: "16 lessons · 6h",
    price: "₹1,499",
    accent: ["#1F5A57", "#0E3331"],
    badge: "New",
    rating: 4.8,
    reviewCount: 47,
    lifetimeAccess: true,
    mobileFriendly: true,
  },
  {
    id: "course-chakra-healing",
    title: "Chakra Healing & Balancing",
    category: "Spiritual",
    description: "Understand the seven chakras and techniques to cleanse and balance your energy.",
    level: "Intermediate",
    lessons: "12 lessons · 6h",
    price: "₹2,799",
    accent: ["#8E2D22", "#4E140F"],
    rating: 4.5,
    reviewCount: 22,
  },
  {
    id: "course-kp-astrology",
    title: "KP Astrology Advanced",
    category: "Astrology",
    description: "Learn Krishnamurti Paddhati (KP) for precise predictions.",
    level: "Advanced",
    lessons: "18 lessons · 11h",
    price: "₹4,799",
    accent: ["#1F7A4A", "#0C3B22"],
    rating: 4.8,
    reviewCount: 39,
    certificate: true,
  },
  {
    id: "course-remedies-healing",
    title: "Remedies & Planetary Healing",
    category: "Astrology",
    description: "Simple and effective remedies to reduce doshas and attract blessings.",
    level: "Beginner",
    lessons: "10 lessons · 5h",
    price: "₹1,999",
    accent: ["#C0512E", "#7A2E12"],
    rating: 4.7,
    reviewCount: 35,
    mobileFriendly: true,
  },
];

/* ---------------- Consultations ---------------- */

export interface Consultation {
  id: string;
  title: string;
  description: string;
  duration: string;
  mode: string;
  price: string;
  image?: string;
  accent: [string, string];
  badge?: string;
}

export const DEFAULT_CONSULTATIONS: Consultation[] = [
  {
    id: "offline-consultation",
    title: "Offline Consultation",
    description: "Meet Dr. Rahul Raj in person for a detailed, one-on-one consultation and direct guidance.",
    duration: "45 mins",
    mode: "In-Person Meeting",
    price: "₹500",
    accent: ["#A67320", "#5E4013"],
    badge: "In-Person",
  },
  {
    id: "online-consultation",
    title: "Online Consultation",
    description: "Connect with Dr. Rahul Raj from anywhere over a video call and get expert guidance.",
    duration: "30 mins",
    mode: "Virtual Meeting",
    price: "₹1,000",
    accent: ["#C8902C", "#82591A"],
    badge: "Virtual",
  },
  {
    id: "consult-life",
    title: "Complete Life Reading",
    description: "A full birth-chart consultation covering career, money, marriage, health and timing.",
    duration: "60 mins",
    mode: "Video / Call",
    price: "₹1,999",
    accent: ["#6B3FA0", "#36205C"],
    badge: "Most Popular",
  },
  {
    id: "consult-career",
    title: "Career & Business Consultation",
    description: "Find your right direction, ideal timing for jobs, switches and business moves.",
    duration: "30 mins",
    mode: "Video / Call",
    price: "₹999",
    accent: ["#3B4FA0", "#1E2A66"],
  },
  {
    id: "consult-marriage",
    title: "Marriage & Relationship Consultation",
    description: "Compatibility, timing of marriage and remedies for lasting harmony.",
    duration: "30 mins",
    mode: "Video / Call",
    price: "₹999",
    accent: ["#A23B5B", "#5E1B33"],
  },
  {
    id: "consult-health",
    title: "Health & Wellness Consultation",
    description: "Sensitive periods for health and lifestyle guidance aligned to your chart.",
    duration: "30 mins",
    mode: "Video / Call",
    price: "₹899",
    accent: ["#1F7A6B", "#0C3B34"],
  },
  {
    id: "consult-wealth",
    title: "Wealth & Finance Consultation",
    description: "Map your wealth potential, auspicious windows and money remedies.",
    duration: "30 mins",
    mode: "Video / Call",
    price: "₹999",
    accent: ["#C08A2E", "#7A5212"],
  },
  {
    id: "consult-kundli",
    title: "Kundli (Birth Chart) Analysis",
    description: "An in-depth reading of your birth chart, doshas, yogas and remedies.",
    duration: "45 mins",
    mode: "Video / Call",
    price: "₹1,299",
    accent: ["#B23A2E", "#6E1C16"],
  },
  {
    id: "consult-muhurat",
    title: "Muhurat & Auspicious Timing",
    description: "Pick the most auspicious date and time for any important event.",
    duration: "20 mins",
    mode: "Chat / Call",
    price: "₹699",
    accent: ["#2B6CB0", "#163E66"],
  },
];

/* ---------------- Gallery (awards & recognition) ---------------- */

export interface GalleryItem {
  id: string;
  /** Caption shown on the photo. */
  title: string;
  /** Upload a photo in the admin and its URL is stored here. */
  image?: string;
  accent: [string, string];
}

export const DEFAULT_GALLERY: GalleryItem[] = [
  { id: "g1", title: "Jyotish Bhushan — Amar Ujala Jyotish Mahakumbh 2017", accent: ["#B5651D", "#6E3A10"] },
  { id: "g2", title: "Felicitated by CM Harish Rawat — Jyotish Shree", accent: ["#8E2D22", "#4E140F"] },
  { id: "g3", title: "Honoured by Dr. Dinesh Sharma", accent: ["#6B3FA0", "#36205C"] },
  { id: "g4", title: "Jyotish Vibhushan — Amar Ujala (CM Trivendra Singh Rawat)", accent: ["#1F7A6B", "#0C3B34"] },
  { id: "g5", title: "Felicitation ceremony with dignitaries", accent: ["#C08A2E", "#7A5212"] },
];

/* ---------------- Consultation slots ---------------- */

export interface Slot {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** e.g. "10:30 AM" */
  time: string;
  booked?: boolean;
  /** Which consultation mode this slot is for. Defaults to "online" if unset. */
  type?: "online" | "offline";
}

export const DEFAULT_SLOTS: Slot[] = [
  { id: "s1", date: "2026-06-18", time: "10:30 AM" },
  { id: "s2", date: "2026-06-18", time: "11:30 AM" },
  { id: "s3", date: "2026-06-18", time: "04:00 PM" },
  { id: "s4", date: "2026-06-19", time: "10:30 AM" },
  { id: "s5", date: "2026-06-19", time: "12:30 PM" },
  { id: "s6", date: "2026-06-19", time: "05:00 PM" },
  { id: "s7", date: "2026-06-20", time: "11:00 AM" },
  { id: "s8", date: "2026-06-20", time: "03:00 PM" },
];

/* ---------------- Hero slides (carousel) ---------------- */

export const HERO_VISUALS = ["astrologer", "book"] as const;
export type HeroVisual = (typeof HERO_VISUALS)[number];

export interface HeroSlide {
  id: string;
  /** Headline (wraps across lines). */
  title: string;
  badge: string;
  subtitle: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
  visual: HeroVisual;
  /** Upload an image in the admin (served from /api/uploads) or use a /public path. */
  image?: string;
  /** Floating credibility cards — "value | label" per entry (astrologer slide). */
  stats?: string[];
}

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "hero-1",
    title: "The Right Timing Changes Everything",
    badge: "Vedic Astrology & Spiritual Guidance",
    subtitle:
      "Personalized Vedic guidance for your career, relationships, business and overall well-being.",
    primaryLabel: "Book Consultation",
    primaryHref: "/book/consultation/quick",
    secondaryLabel: "WhatsApp Now",
    secondaryHref: "#contact",
    visual: "astrologer",
    image: "/hero-astrologer.png",
    stats: ["15+ | Years Experience", "40k+ | Consultations", "4.9/5 | Rating"],
  },
  {
    id: "hero-2",
    title: "Get Your Personalized Kundali Now!",
    badge: "Premium Personalized Report",
    subtitle:
      "A detailed, accurate and fully personalized Janam Kundli, hand-prepared by Astro Rahul Raj.",
    primaryLabel: "Get My Kundli",
    primaryHref: "/book/report/quick",
    secondaryLabel: "Talk to Astrologer",
    secondaryHref: "/book/consultation/quick",
    visual: "book",
    image: "/hero-kundli.png",
  },
  {
    id: "hero-3",
    title: "Get Your Career & Business Report Now",
    badge: "Premium Report",
    subtitle:
      "Find your right direction with a focused, strategic career & business report for lasting success.",
    primaryLabel: "Get My Report",
    primaryHref: "/book/report/quick",
    secondaryLabel: "Book a Consultation",
    secondaryHref: "/book/consultation/quick",
    visual: "book",
    image: "/hero-career.png",
  },
];

/* ---------------- Add-ons (upsells shown at checkout) ---------------- */

export interface Addon {
  id: string;
  title: string;
  description: string;
  /** Numeric amount in ₹ (added to the order total). */
  price: number;
}

export const DEFAULT_ADDONS: Addon[] = [
  { id: "addon-gem", title: "Gemstone Recommendation", description: "Personalized lucky gemstone with wearing method.", price: 299 },
  { id: "addon-remedies", title: "Detailed Remedies PDF", description: "Mantras, donations and rituals tailored to your chart.", price: 199 },
  { id: "addon-express", title: "Express Delivery (24 hrs)", description: "Get your report within 24 hours.", price: 149 },
  { id: "addon-call", title: "15-min Explanation Call", description: "A short call to walk you through your report.", price: 499 },
];

/** Custom image tiles for the Online Puja page hero (the fanned-out arc). */
export interface ArcTile {
  id: string;
  title: string;
  image?: string;
  accent: [string, string];
  /** Optional link when the tile is clicked. */
  href?: string;
}

export const DEFAULT_ARC_TILES: ArcTile[] = [
  { id: "arc-1", title: "Banner 1", accent: ["#8E2D22", "#4E140F"], href: "#poojas" },
  { id: "arc-2", title: "Banner 2", accent: ["#B5651D", "#6E3A10"], href: "#poojas" },
  { id: "arc-3", title: "Banner 3", accent: ["#9A3324", "#5A1B12"], href: "#poojas" },
  { id: "arc-4", title: "Banner 4", accent: ["#B5651D", "#6E3A10"], href: "#poojas" },
  { id: "arc-5", title: "Banner 5", accent: ["#8E2D22", "#4E140F"], href: "#poojas" },
];

/** Customer reviews (submitted by visitors, moderated in admin). */
export interface Review {
  id: string;
  name: string;
  email?: string;
  location?: string;
  initials?: string;
  rating: number;
  text: string;
  status: "pending" | "approved" | "rejected";
  featured?: boolean;
  date: string;
}

export const DEFAULT_REVIEWS: Review[] = [
  { id: "rev-1", name: "Priya S.", location: "Mumbai", initials: "PS", rating: 5, text: "Rahul sir gave me the clarity I was looking for in my career. Highly grateful!", status: "approved", featured: true, date: "2026-05-27" },
  { id: "rev-2", name: "Rajat K.", location: "Delhi", initials: "RK", rating: 5, text: "His guidance helped me improve my business and take the right decisions.", status: "approved", date: "2026-05-25" },
  { id: "rev-3", name: "Neha & Amit", location: "Bengaluru", initials: "NA", rating: 5, text: "We got the solutions to our marriage problems. Thank you Rahul sir!", status: "approved", date: "2026-05-20" },
  { id: "rev-4", name: "Anjali M.", location: "Pune", initials: "AM", rating: 5, text: "Very accurate predictions and practical remedies. Truly life-changing!", status: "approved", date: "2026-05-14" },
];

/** Podcast / YouTube videos shown on the site. */
export interface Podcast {
  id: string;
  title: string;
  videoUrl: string;
  description?: string;
}

export const DEFAULT_PODCASTS: Podcast[] = [
  {
    id: "pod-1",
    title: "Astro Rahul Raj — Podcast",
    videoUrl: "https://youtu.be/kcQQeZlu208",
    description: "Watch our latest conversation on Vedic astrology, life and clarity.",
  },
];

/** Hero side decorations (lotus, diya, books, etc.) uploaded in admin. */
export interface DecorItem {
  id: string;
  title: string;
  image?: string;
}

export const DEFAULT_DECOR: DecorItem[] = [
  { id: "courses-left", title: "Courses hero — Left image" },
  { id: "courses-right", title: "Courses hero — Right image" },
  { id: "pooja-left", title: "Pooja hero — Left image" },
  { id: "pooja-right", title: "Pooja hero — Right image" },
];

/** Discount coupon usable at checkout. `title` is the coupon code. */
export interface Coupon {
  id: string;
  title: string; // the coupon CODE (case-insensitive)
  type: "Percent" | "Flat";
  value: number; // % when Percent, ₹ amount when Flat
  minAmount?: number; // minimum order total to qualify
  expires?: string; // ISO date (YYYY-MM-DD); empty = never expires
  status: "Active" | "Disabled";
}

export const DEFAULT_COUPONS: Coupon[] = [
  { id: "coupon-welcome", title: "WELCOME20", type: "Percent", value: 20, status: "Active" },
];

/** Make a URL slug from a title. */
export function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

/** A blog post (editable from admin). `content` is plain text: blank lines = new
 * paragraph, lines starting with "## " become sub-headings, "- " become bullets. */
export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image?: string;
  author: string;
  date: string; // ISO date (YYYY-MM-DD)
  category?: string;
  status: "Published" | "Draft";
}

export const DEFAULT_BLOG: BlogPost[] = [
  {
    id: "blog-marriage-muhurat-2026",
    title: "Best Marriage Muhurat in Lucknow 2026",
    slug: "best-marriage-muhurat-lucknow-2026",
    excerpt:
      "Auspicious vivah muhurat dates for 2026 and how Dr. Rahul Raj helps Lucknow families choose the right time for marriage.",
    content:
      "Choosing the right marriage muhurat is one of the most important decisions for any family. In Vedic astrology, the shubh muhurat aligns the couple's charts with favourable planetary positions for a happy, lasting married life.\n\n## How a muhurat is chosen\nA good muhurat considers the bride and groom's birth charts, the tithi, nakshatra, and the position of Jupiter and Venus. A generic calendar date is not enough — the muhurat should suit your family's kundlis.\n\n## Book a personalised muhurat\nDr. Rahul Raj prepares personalised vivah muhurat for families across Lucknow — Gomti Nagar, Hazratganj, Aliganj and nearby areas. Call +91 94153 12590 or book a consultation online.",
    author: "Dr. Rahul Raj",
    date: "2026-01-05",
    category: "Muhurat",
    status: "Published",
  },
  {
    id: "blog-kundli-lucknow",
    title: "Where to Get Your Kundli Made in Lucknow",
    slug: "get-kundli-made-lucknow",
    excerpt:
      "A simple guide to getting an accurate Janam Kundli in Lucknow, and what a good reading should include.",
    content:
      "Your Janam Kundli is the blueprint of your life. An accurate kundli needs your exact date, time and place of birth.\n\n## What a good reading includes\n- Planetary positions and dasha analysis\n- Career, marriage and health insights\n- Practical remedies you can follow\n\n## Get your kundli in Lucknow\nVisit Dr. Rahul Raj at LDA Colony, Lucknow, or get your kundli made online. Book on +91 94153 12590.",
    author: "Dr. Rahul Raj",
    date: "2026-01-12",
    category: "Kundli",
    status: "Published",
  },
  {
    id: "blog-griha-pravesh-2026",
    title: "Griha Pravesh Muhurat 2026 for Lucknow Homes",
    slug: "griha-pravesh-muhurat-2026-lucknow",
    excerpt:
      "How to pick an auspicious griha pravesh date in 2026 for your new home in Lucknow, and what to keep in mind.",
    content:
      "Moving into a new home is a fresh beginning. A griha pravesh done at the right muhurat invites peace, health and prosperity into the house.\n\n## What makes a good griha pravesh muhurat\nThe date should fall on a favourable tithi and nakshatra, avoid inauspicious periods, and ideally suit the head of the family's birth chart. Jupiter and the Sun's positions are given special importance.\n\n## Types of griha pravesh\n- Apoorva — entering a newly built house for the first time\n- Sapoorva — re-entering after travel or renovation\n- Dwandwah — entering after repairs\n\n## Get your personal date\nDr. Rahul Raj prepares personalised griha pravesh muhurat for families across Lucknow. Call +91 94153 12590 or book online.",
    author: "Dr. Rahul Raj",
    date: "2026-01-18",
    category: "Muhurat",
    status: "Published",
  },
  {
    id: "blog-manglik-dosha",
    title: "Manglik Dosha: Meaning, Check & Remedies",
    slug: "manglik-dosha-check-remedies-lucknow",
    excerpt:
      "What Manglik (Mangal) Dosha means, how to check if you have it, and simple remedies — explained by a Lucknow astrologer.",
    content:
      "Manglik Dosha, or Mangal Dosha, forms when Mars sits in certain houses of the birth chart. It is often discussed at the time of marriage.\n\n## How to check\nManglik Dosha is judged from the position of Mars in the 1st, 4th, 7th, 8th or 12th house from the ascendant, moon and Venus. Only a proper chart reading can confirm it — online 'calculators' can be misleading.\n\n## Common remedies\n- Matching with a compatible chart\n- Specific pujas such as Mangal Shanti\n- Fasting and mantra as advised\n\n## Get a proper check in Lucknow\nBefore worrying, get your chart checked by Dr. Rahul Raj in Lucknow — in person at LDA Colony or online. Call +91 94153 12590.",
    author: "Dr. Rahul Raj",
    date: "2026-01-24",
    category: "Dosha",
    status: "Published",
  },
  {
    id: "blog-vastu-lucknow",
    title: "Vastu Tips for Homes & Shops in Lucknow",
    slug: "vastu-tips-home-shop-lucknow",
    excerpt:
      "Simple, practical Vastu tips for your home or shop in Lucknow to invite positivity and prosperity.",
    content:
      "Vastu Shastra aligns your space with natural energies. Small corrections can improve the feel of a home or the footfall of a shop.\n\n## Quick tips\n- Keep the north-east corner clean, light and clutter-free\n- The main entrance should be well-lit and welcoming\n- Place the cash box or locker so it opens towards the north\n- Avoid keeping broken items and dead plants\n\n## Every space is different\nThese are general tips. A proper Vastu visit studies your exact layout and direction. Dr. Rahul Raj offers Vastu consultation for homes and shops across Lucknow. Book on +91 94153 12590.",
    author: "Dr. Rahul Raj",
    date: "2026-02-02",
    category: "Vastu",
    status: "Published",
  },
  {
    id: "blog-vehicle-muhurat-2026",
    title: "Auspicious Days to Buy a Vehicle in 2026",
    slug: "vehicle-purchase-muhurat-2026-lucknow",
    excerpt:
      "How to choose a shubh muhurat for buying a car or bike in 2026, for buyers in Lucknow.",
    content:
      "Buying a vehicle is a happy milestone. A purchase made on an auspicious day is believed to bring safety and good use.\n\n## Favourable factors\nCertain weekdays, tithis and nakshatras are considered good for vehicle purchase, while a few are best avoided. Your own birth chart can further refine the timing.\n\n## A simple approach\n- Prefer bright, waxing-moon days over dark-moon periods\n- Avoid known inauspicious yogas\n- Confirm the date against your personal chart\n\n## Get your date\nFor a personalised vehicle-purchase muhurat in Lucknow, consult Dr. Rahul Raj on +91 94153 12590 or book online.",
    author: "Dr. Rahul Raj",
    date: "2026-02-10",
    category: "Muhurat",
    status: "Published",
  },
];

/* ---------------- Prescription pad: planets, remedies, gemstones ---------------- */

export const PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"] as const;
export type PlanetName = (typeof PLANETS)[number];

/** One saved remedy for a planet. A planet can have many (astrologer picks some).
 *  `title` holds the remedy text (named `title` to fit the generic CMS manager). */
export interface PlanetRemedy {
  id: string;
  planet: string;
  title: string;
  /** When false the remedy is hidden on the pad (still kept in admin). Absent = shown. */
  enabled?: boolean;
}

/** One selectable rate/price option on a Gemstone or Upratna, e.g.
 *  "1 Ratti" → ₹5000. Admin can add unlimited rate options per item. */
export interface GemstoneRate {
  id: string;
  label: string;
  price: number;
}

/** Gemstone / Upratna recommendation for a planet (one row per planet,
 *  editable). `rates` holds unlimited admin-defined price options; the
 *  astrologer picks one on the pad and its label + price are snapshotted
 *  onto the saved prescription so later admin edits never change old
 *  prescriptions' prices. */
export interface Gemstone {
  id: string;
  kind?: "gemstone" | "upratna";
  planet: string;
  title: string;
  stone: string;
  weight: string;
  metal: string;
  finger: string;
  day: string;
  rates?: GemstoneRate[];
  rateA?: number;
  rateB?: number;
  rateC?: number;
}

/** Editable remedy categories shown as the accordion in the pad admin + the
 *  planet dropdown on the pad. `key` is the stable value stored on each remedy's
 *  `planet` field (or "Miscellaneous" for the special category); `title` is the
 *  Hindi label the astrologer can rename. Admins can add / reorder / disable. */
export interface RemedyCategory {
  id: string;
  key: string;
  title: string;
  enabled?: boolean;
}

export const DEFAULT_REMEDY_CATEGORIES: RemedyCategory[] = [
  { id: "cat-sun", key: "Sun", title: "सूर्य", enabled: true },
  { id: "cat-moon", key: "Moon", title: "चंद्र", enabled: true },
  { id: "cat-mars", key: "Mars", title: "मंगल", enabled: true },
  { id: "cat-mercury", key: "Mercury", title: "बुध", enabled: true },
  { id: "cat-jupiter", key: "Jupiter", title: "गुरु", enabled: true },
  { id: "cat-venus", key: "Venus", title: "शुक्र", enabled: true },
  { id: "cat-saturn", key: "Saturn", title: "शनि", enabled: true },
  { id: "cat-rahu", key: "Rahu", title: "राहु", enabled: true },
  { id: "cat-ketu", key: "Ketu", title: "केतु", enabled: true },
  { id: "cat-lagna", key: "Lagna", title: "लग्न", enabled: true },
  { id: "cat-misc", key: "Miscellaneous", title: "विशेष उपाय", enabled: true },
];

const REMEDY_SEED: Record<string, string[]> = {
  Sun: ["प्रतिदिन प्रातः सूर्य को जल अर्पित करें", "आदित्य हृदय स्तोत्र का पाठ करें", "रविवार को गुड़-गेहूँ का दान करें", "तांबे का कड़ा धारण करें", "ॐ सूर्याय नमः — 108 बार जाप करें"],
  Moon: ["शिव जी को जल चढ़ाएं", "चांदी धारण करें", "सोमवार को दूध/चावल का दान करें", "ॐ चन्द्राय नमः — 108 बार जाप करें", "माता का आशीर्वाद लें"],
  Mars: ["हनुमान चालीसा का पाठ करें", "मंगलवार का व्रत रखें", "मसूर की दाल का दान करें", "सुन्दरकाण्ड का पाठ करें", "ॐ मंगलाय नमः — 108 बार जाप करें"],
  Mercury: ["विष्णु सहस्रनाम का पाठ करें", "बुधवार को हरी वस्तु/मूँग का दान करें", "गणेश जी की पूजा करें", "ॐ बुधाय नमः — 108 बार जाप करें", "कन्या/विद्यार्थियों की सहायता करें"],
  Jupiter: ["गुरुवार का व्रत रखें", "पीपल को जल दें", "चने की दाल / हल्दी का दान करें", "विष्णु/गुरु मंत्र का जाप करें", "ॐ गुरवे नमः — 108 बार जाप करें"],
  Venus: ["शुक्रवार को लक्ष्मी पूजा करें", "सफेद वस्त्र/मिष्ठान्न का दान करें", "शुक्र मंत्र का जाप करें", "गौ सेवा करें", "ॐ शुक्राय नमः — 108 बार जाप करें"],
  Saturn: ["शनि को सरसों का तेल अर्पित करें", "शनिवार का व्रत रखें", "काले तिल/उड़द का दान करें", "हनुमान जी की पूजा करें", "पीपल के नीचे दीप जलाएं", "ॐ शं शनैश्चराय नमः — 108 बार जाप करें", "कौवे/गरीब को भोजन कराएं"],
  Rahu: ["राहु मंत्र का जाप करें", "नीले/साबुत उड़द का दान करें", "भैरव जी की पूजा करें", "ॐ राम राहवे नमः — 108 बार जाप करें", "कम्बल का दान करें"],
  Ketu: ["केतु मंत्र का जाप करें", "कुत्ते को रोटी खिलाएं", "गणेश जी की पूजा करें", "ॐ कें केतवे नमः — 108 बार जाप करें", "दो-रंगी कम्बल का दान करें"],
};

export const DEFAULT_PLANET_REMEDIES: PlanetRemedy[] = PLANETS.flatMap((p) =>
  (REMEDY_SEED[p] ?? []).map((title, i) => ({ id: `rem-${p.toLowerCase()}-${i + 1}`, planet: p, title }))
);

/** Turns a plain list of prices into admin-editable {id,label,price} rate rows.
 *  Sorted highest price first so the priciest stone is always "Grade A"
 *  (Grade A = best quality = costliest, per trade convention), then B, C ... */
const mkRates = (gemId: string, prices: number[]): GemstoneRate[] =>
  [...prices]
    .sort((a, b) => b - a)
    .map((price, i) => ({
      id: `${gemId}-rate-${i + 1}`,
      label: `Grade ${String.fromCharCode(65 + i)}`,
      price,
    }));

const gem = (
  id: string,
  planet: string,
  stone: string,
  weight: string,
  metal: string,
  finger: string,
  day: string,
  prices: number[] = [],
  kind: "gemstone" | "upratna" = "gemstone"
): Gemstone => ({
  id,
  kind,
  planet,
  title: `${planet} — ${stone}`,
  stone,
  weight,
  metal,
  finger,
  day,
  rates: mkRates(id, prices),
});

export const DEFAULT_GEMSTONES: Gemstone[] = [
  gem("gem-sun", "Sun", "Ruby (Manik)", "5 Ratti", "Gold / Copper", "Ring Finger", "Sunday",
    [4500, 8500, 12000, 16500, 22500, 27000, 35000, 41000]),
  gem("gem-moon", "Moon", "Pearl (Moti)", "6 Ratti", "Silver", "Little Finger", "Monday",
    [2500, 4500, 6500, 11500, 18000, 22000]),
  gem("gem-mars", "Mars", "Red Coral (Moonga)", "7 Ratti", "Copper / Gold", "Ring Finger", "Tuesday",
    [8000, 12000, 14000, 20000, 25000, 28000]),
  gem("gem-mercury", "Mercury", "Emerald (Panna)", "5 Ratti", "Gold", "Little Finger", "Wednesday",
    []),
  gem("gem-jupiter", "Jupiter", "Yellow Sapphire (Pukhraj)", "5 Ratti", "Gold", "Index Finger", "Thursday",
    [60000, 80000, 100000, 130000, 150000]),
  gem("gem-jupiter-upratna", "Jupiter", "Pukhraj Upratna", "5 Ratti", "Gold", "Index Finger", "Thursday",
    [3500, 4500, 6000, 5500], "upratna"),
  gem("gem-venus", "Venus", "Diamond (Heera)", "1 Ratti", "Silver / Platinum", "Middle Finger", "Friday",
    []),
  gem("gem-venus-opal", "Venus", "Opal", "5 Ratti", "Silver / Platinum", "Middle Finger", "Friday",
    [15000, 25000, 30000, 35000, 40000]),
  gem("gem-venus-opal-upratna", "Venus", "Opal Upratna", "5 Ratti", "Silver", "Middle Finger", "Friday",
    [5500, 6500, 7000], "upratna"),
  gem("gem-saturn", "Saturn", "Blue Sapphire (Neelam)", "7 Ratti", "Silver", "Middle Finger", "Saturday",
    [60000, 100000, 110000, 120000]),
  gem("gem-saturn-upratna", "Saturn", "Neelam Upratna", "7 Ratti", "Silver", "Middle Finger", "Saturday",
    [4000, 6000, 8000, 11000], "upratna"),
  gem("gem-rahu", "Rahu", "Hessonite (Gomed)", "7 Ratti", "Silver", "Middle Finger", "Saturday",
    [5500, 8500, 12000, 15000, 20000]),
  gem("gem-ketu", "Ketu", "Cat's Eye (Lahsuniya)", "7 Ratti", "Silver", "Little Finger", "Wednesday",
    [3000, 4500, 5500, 7500, 11000]),
];

/* ---------------- Prescription pad: Anushthan (अनुष्ठान) catalog ----------------
 *  A ritual/jaap the astrologer can add to a prescription. Fully admin-editable.
 *  `title` = ritual name (अनुष्ठान), `purpose` = उद्देश्य, `dakshina` = दक्षिणा. */
export interface Anushthan {
  id: string;
  title: string;
  purpose: string;
  dakshina: string;
  /** Optional manual Hindi override for the name. When blank, the English `title`
   *  is auto-converted to Hindi for display on the pad/PDF. */
  titleHi?: string;
}

export const DEFAULT_ANUSHTHAN: Anushthan[] = [
  { id: "anu-rahu", title: "Rahu Jap", purpose: "18,000 Jap", dakshina: "₹7,000" },
  { id: "anu-shani", title: "Shani Shanti", purpose: "23,000 Jap", dakshina: "₹9,000" },
  { id: "anu-mangal", title: "Mangal Shanti", purpose: "10,000 Jap", dakshina: "₹5,000" },
];

/* ---------------- Prescription pad: section layout (order / enable / labels) ----
 *  Controls the vertical order and on/off state of the movable prescription
 *  sections in BOTH the digital PDF and the print output. `id` is fixed
 *  ("anushthan" | "gemstones" | "remedies"); `title` is the printed heading.
 *  The col1/col2/col3 labels are only used by the Anushthan table. */
export interface PadSection {
  id: string;
  title: string;
  enabled: boolean;
  col1?: string;
  col2?: string;
  col3?: string;
}

export const DEFAULT_PAD_SECTIONS: PadSection[] = [
  { id: "anushthan", title: "अनुष्ठान", enabled: true, col1: "अनुष्ठान", col2: "उद्देश्य", col3: "दक्षिणा" },
  { id: "remedies", title: "उपाय", enabled: true },
  { id: "gemstones", title: "रत्न", enabled: true },
];

/* ---------------- Prescription pad: editable labels / headings / banner text ----
 *  Every fixed piece of text on the pad (section headings, dasha & patient
 *  labels, the letterhead and footer lines) is a row here. `key` is the stable
 *  slot the code looks up; `title` is the shown text (edit this); `enabled:false`
 *  hides that piece. Unknown/deleted rows simply fall back to the built-in
 *  default via resolveLabel(), so nothing ever breaks. */
export interface PadLabel {
  id: string;
  key: string;
  title: string;
  enabled?: boolean;
}

export const DEFAULT_PAD_LABELS: PadLabel[] = [
  // on-screen section headings
  { id: "lbl-h-kundali", key: "heading_kundali", title: "लग्न कुण्डली", enabled: true },
  { id: "lbl-h-remedies", key: "heading_remedies", title: "ग्रह उपाय", enabled: true },
  { id: "lbl-h-anushthan", key: "heading_anushthan", title: "अनुष्ठान", enabled: true },
  { id: "lbl-h-gemstones", key: "heading_gemstones", title: "रत्न", enabled: true },
  { id: "lbl-h-notes", key: "heading_notes", title: "अतिरिक्त टिप्पणी", enabled: true },
  // dasha / dosh / yog row labels
  { id: "lbl-mahadasha", key: "label_mahadasha", title: "महादशा", enabled: true },
  { id: "lbl-antardasha", key: "label_antardasha", title: "अन्तर्दशा", enabled: true },
  { id: "lbl-pratyantar", key: "label_pratyantar", title: "प्र० दशा", enabled: true },
  { id: "lbl-dosha", key: "label_dosha", title: "दोष", enabled: true },
  { id: "lbl-yog", key: "label_yog", title: "योग", enabled: true },
  // patient block labels (used in the PDF)
  { id: "lbl-p-name", key: "plabel_name", title: "नाम", enabled: true },
  { id: "lbl-p-yajman", key: "plabel_yajman", title: "यजमान", enabled: true },
  { id: "lbl-p-mobile", key: "plabel_mobile", title: "मोबाइल", enabled: true },
  { id: "lbl-p-gender", key: "plabel_gender", title: "लिंग", enabled: true },
  { id: "lbl-p-birth", key: "plabel_birth", title: "जन्म", enabled: true },
  { id: "lbl-p-place", key: "plabel_place", title: "स्थान", enabled: true },
  { id: "lbl-p-date", key: "plabel_date", title: "दिनांक", enabled: true },
  { id: "lbl-astrologer-name", key: "astrologer_name", title: "Vedic Divine Astro", enabled: true },
  // letterhead
  { id: "lbl-lh-name", key: "lh_name", title: "Vedic Divine Astro", enabled: true },
  { id: "lbl-lh-qual", key: "lh_qual", title: "पी.एच.डी., गोल्ड मेडलिस्ट", enabled: true },
  { id: "lbl-lh-titles", key: "lh_titles", title: "ज्योतिष पारिजात · ज्योतिष रत्नश्री · ज्योतिष भास्कर", enabled: true },
  { id: "lbl-lh-shishya", key: "lh_shishya", title: "शिष्य — पं० के.ए. दूबे पद्मेश", enabled: true },
  { id: "lbl-lh-call", key: "lh_call", title: "परामर्श हेतु कॉल करें", enabled: true },
  { id: "lbl-lh-phone", key: "lh_phone", title: "Vedic Divine Astro", enabled: true },
  { id: "lbl-lh-office", key: "lh_office", title: "कार्यालय/निवास: डी-10, श्रवण अपार्टमेंट के सामने, सेक्टर-ई, लखनऊ", enabled: true },
  { id: "lbl-lh-branch", key: "lh_branch", title: "शाखा: ‘ज्योतिष योग’ सी-100, सेक्टर-डी, एल.डी.ए. कालोनी, कानपुर रोड, लखनऊ", enabled: true },
  // footer
  { id: "lbl-ft-title", key: "ft_title", title: ": सम्पर्क समय :", enabled: true },
  { id: "lbl-ft-note", key: "ft_note", title: "(केवल अपॉइंटमेंट हेतु)", enabled: true },
  { id: "lbl-ft-timings", key: "ft_timings", title: "प्रातः 11:00 से 1:00 · सायं 06:00 से 8:00 · रविवार सायं अवकाश", enabled: true },
  { id: "lbl-ft-services", key: "ft_services", title: "कुण्डली निर्माण, वास्तु दोष निवारण एवं सिद्ध रत्न, रुद्राक्ष एवं यन्त्रों की सुविधा।", enabled: true },
  { id: "lbl-ft-warning", key: "ft_warning", title: "कृपया टोने-टोटके, वशीकरण इत्यादि के लिए सम्पर्क न करें।", enabled: true },
  { id: "lbl-ft-website", key: "ft_website", title: "Vedic Divine Astro", enabled: true },
];

/** Resolve a pad label by key: hidden when enabled===false, else the row's text,
 *  else the built-in fallback (so deleting a row safely reverts to default). */
export function resolveLabel(labels: PadLabel[] | undefined, key: string, fallback: string): string {
  const f = labels?.find((l) => l.key === key);
  if (!f) return fallback;
  if (f.enabled === false) return "";
  return f.title || fallback;
}

/* ---------------- Prescription pad: gemstone grades + carat options ----------------
 *  Grades (A/B/C) whose labels are editable; each gemstone stores a per-grade
 *  rate (rateA/rateB/rateC). Carat options feed the pad's carat dropdown. */
export interface GemGrade {
  id: string;
  title: string;
}

export const DEFAULT_GEM_GRADES: GemGrade[] = [
  { id: "grade-a", title: "A" },
  { id: "grade-b", title: "B" },
  { id: "grade-c", title: "C" },
];

export interface CaratOption {
  id: string;
  title: string;
}

export const DEFAULT_CARATS: CaratOption[] = ["3", "5", "7", "9", "11"].map((title, i) => ({
  id: `carat-${i + 1}`,
  title,
}));

/** General ("grah upay") remedies that are not tied to any one planet —
 *  managed independently from the planet-wise remedies above. `title` holds
 *  the remedy text, matching the generic CMS manager's `Item` shape. */
export interface MiscRemedy {
  id: string;
  title: string;
  /** When false the remedy is hidden on the pad (still kept in admin). Absent = shown. */
  enabled?: boolean;
}

/** Value used for the "planet" slot on the prescription pad when the
 *  astrologer is picking a general/Miscellaneous remedy instead of a
 *  planet-specific one. */
export const MISC_REMEDY_CATEGORY = "Miscellaneous";

const MISC_REMEDY_SEED: string[] = [
  "प्रतिदिन प्रातः स्नान के बाद तुलसी को जल अर्पित करें",
  "प्रतिदिन गायत्री मंत्र का जाप करें",
  "प्रत्येक सोमवार शिवालय में दर्शन करें",
  "घर के मुख्य द्वार पर स्वस्तिक बनाएं",
  "प्रतिदिन ज़रूरतमंदों को भोजन/अन्न का दान करें",
];

export const DEFAULT_MISC_REMEDIES: MiscRemedy[] = MISC_REMEDY_SEED.map((title, i) => ({
  id: `rem-misc-${i + 1}`,
  title,
}));

/** Configurable count/frequency options for repeatable remedies (Path, Jaap,
 *  etc.) — e.g. 3, 7, 11, 21 or any custom value the admin adds. `title`
 *  holds the displayed value, matching the generic CMS manager's shape. */
export interface RemedyCountOption {
  id: string;
  title: string;
}

const REMEDY_COUNT_SEED = ["3", "7", "11", "21"];

export const DEFAULT_REMEDY_COUNTS: RemedyCountOption[] = REMEDY_COUNT_SEED.map((title, i) => ({
  id: `count-${i + 1}`,
  title,
}));

/** Collections exposed by the CMS API, with their seed data. */
export const COLLECTIONS = {
  poojas: DEFAULT_POOJAS,
  reports: DEFAULT_REPORTS,
  courses: DEFAULT_COURSES,
  consultations: DEFAULT_CONSULTATIONS,
  gallery: DEFAULT_GALLERY,
  slots: DEFAULT_SLOTS,
  hero: DEFAULT_HERO_SLIDES,
  addons: DEFAULT_ADDONS,
  poojaBanner: DEFAULT_ARC_TILES,
  reviews: DEFAULT_REVIEWS,
  podcasts: DEFAULT_PODCASTS,
  decor: DEFAULT_DECOR,
  coupons: DEFAULT_COUPONS,
  blog: DEFAULT_BLOG,
  planetRemedies: DEFAULT_PLANET_REMEDIES,
  remedyCategories: DEFAULT_REMEDY_CATEGORIES,
  miscRemedies: DEFAULT_MISC_REMEDIES,
  remedyCounts: DEFAULT_REMEDY_COUNTS,
  gemstones: DEFAULT_GEMSTONES,
  anushthan: DEFAULT_ANUSHTHAN,
  padSections: DEFAULT_PAD_SECTIONS,
  padLabels: DEFAULT_PAD_LABELS,
  gemGrades: DEFAULT_GEM_GRADES,
  carats: DEFAULT_CARATS,
} as const;

export type CollectionKey = keyof typeof COLLECTIONS;

export function isCollectionKey(key: string): key is CollectionKey {
  return key in COLLECTIONS;
}

export function newId(prefix = "item") {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}
