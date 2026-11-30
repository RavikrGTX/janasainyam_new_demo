// Pure date helpers for Telugu / English display. Edition dates are plain "YYYY-MM-DD"
// strings; we never pass them through the local time zone, so a paper dated
// 30 Oct shows as 30 Oct for every reader regardless of where they are.

export const TELUGU_MONTHS = [
  "జనవరి",
  "ఫిబ్రవరి",
  "మార్చి",
  "ఏప్రిల్",
  "మే",
  "జూన్",
  "జూలై",
  "ఆగస్టు",
  "సెప్టెంబర్",
  "అక్టోబర్",
  "నవంబర్",
  "డిసెంబర్",
];

export const TELUGU_DAYS = [
  "ఆదివారం",
  "సోమవారం",
  "మంగళవారం",
  "బుధవారం",
  "గురువారం",
  "శుక్రవారం",
  "శనివారం",
];

export type Lang = "te" | "en";

const ENGLISH_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const ENGLISH_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parts(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { y, m, d, weekday };
}

const monthName = (m: number, lang: Lang) => (lang === "en" ? ENGLISH_MONTH_NAMES : TELUGU_MONTHS)[m - 1];

/** "30 అక్టోబర్ 2026" / "30 October 2026" */
export function formatDate(isoDate: string, lang: Lang = "te"): string {
  const { y, m, d } = parts(isoDate);
  return `${d} ${monthName(m, lang)} ${y}`;
}

/** "శుక్రవారం" / "Friday" */
export function formatWeekday(isoDate: string, lang: Lang = "te"): string {
  return (lang === "en" ? ENGLISH_DAYS : TELUGU_DAYS)[parts(isoDate).weekday];
}

/** "30 అక్టోబర్ 2026, శుక్రవారం" / "Friday, 30 October 2026" */
export function formatFullDate(isoDate: string, lang: Lang = "te"): string {
  return lang === "en"
    ? `${formatWeekday(isoDate, lang)}, ${formatDate(isoDate, lang)}`
    : `${formatDate(isoDate, lang)}, ${formatWeekday(isoDate, lang)}`;
}

/** "అక్టోబర్ 2026" / "October 2026" from "YYYY-MM" */
export function formatMonth(yearMonth: string, lang: Lang = "te"): string {
  const [y, m] = yearMonth.split("-").map(Number);
  return `${monthName(m, lang)} ${y}`;
}

/** Today's date in India as "YYYY-MM-DD". */
export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function daysBetween(a: string, b: string): number {
  const pa = parts(a);
  const pb = parts(b);
  return Math.round(
    (Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86_400_000
  );
}

/** Days from isoDate to today: 0 = today, 1 = yesterday, … */
export function daysAgo(isoDate: string, today: string): number {
  return daysBetween(isoDate, today);
}

const ISO_RE = /(20\d{2})[-_./](\d{1,2})[-_./](\d{1,2})/;
const DMY_RE = /(?:^|\D)(\d{1,2})[-_./](\d{1,2})[-_./](\d{2}|\d{4})(?!\d)/;
const TELUGU_RE = new RegExp(`(\\d{1,2})\\s*(${TELUGU_MONTHS.join("|")})\\s*,?\\s*(\\d{4})`);
const ENGLISH_MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const ENGLISH_RE = /(\d{1,2})(?:st|nd|rd|th)?[\s-]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s,-]*(\d{4})/i;

function toIso(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCMonth() !== m - 1) return null; // e.g. 31-02
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/**
 * Find an edition date inside free text such as a file name or title.
 * Understands "2026-10-30", "30-10-26", "30.10.2026", "30 Nov 2026" and
 * "30 అక్టోబర్ 2026".
 */
export function extractDate(text: string): string | null {
  if (!text) return null;
  let m = text.match(ISO_RE);
  if (m) return toIso(+m[1], +m[2], +m[3]);
  m = text.match(TELUGU_RE);
  if (m) return toIso(+m[3], TELUGU_MONTHS.indexOf(m[2]) + 1, +m[1]);
  m = text.match(ENGLISH_RE);
  if (m) return toIso(+m[3], ENGLISH_MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
  m = text.match(DMY_RE);
  if (m) return toIso(+m[3], +m[2], +m[1]);
  return null;
}
