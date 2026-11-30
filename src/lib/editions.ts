// Newspaper editions, read from PDFs in the WordPress media library.
//
// The admin portal writes structured metadata into each PDF's caption:
//   edition_date=2026-10-30; pages=12; region=ప్రధాన సంచిక
// Older uploads without it fall back to a date found in the title / file
// name, then to the upload date.
import { cacheLife, cacheTag } from "next/cache";
import { extractDate } from "./dates";

export interface Edition {
  id: number;
  /** URL segment: the date, or "date-id" when several editions share a date. */
  slug: string;
  /** Edition (publication) date, "YYYY-MM-DD". */
  date: string;
  title: string;
  region: string | null;
  pageCount: number | null;
  pdfUrl: string;
  /** Same-origin URL the in-browser reader loads (supports Range requests). */
  readerUrl: string;
  coverUrl: string | null;
  coverThumbUrl: string | null;
  fileSizeMb: string | null;
}

interface WpSize {
  source_url?: string;
}

interface WpMedia {
  id: number;
  date: string;
  slug: string;
  mime_type: string;
  source_url: string;
  title?: { rendered?: string };
  caption?: { rendered?: string };
  media_details?: {
    filesize?: number;
    sizes?: { full?: WpSize; large?: WpSize; medium?: WpSize; thumbnail?: WpSize };
  };
}

function wordPressBaseUrl(): string | null {
  const url = process.env.WORDPRESS_API_URL || process.env.NEXT_PUBLIC_WORDPRESS_API_URL;
  return url ? url.replace(/\/+$/, "") : null;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .trim();
}

function parseCaptionMeta(captionHtml: string): Record<string, string> {
  const text = decodeHtml(captionHtml);
  const meta: Record<string, string> = {};
  for (const pair of text.split(/[;\n]/)) {
    const idx = pair.indexOf("=");
    if (idx > 0) meta[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
  }
  return meta;
}

/** A raw upload title like "30-10-26-jana-sainyam" isn't fit to show readers. */
function looksLikeFileName(title: string): boolean {
  return !/[ఀ-౿]/.test(title) && /[-_]/.test(title) && !/\s/.test(title);
}

function toEdition(media: WpMedia): Omit<Edition, "slug"> {
  const rawTitle = decodeHtml(media.title?.rendered ?? "");
  const meta = parseCaptionMeta(media.caption?.rendered ?? "");
  const date =
    extractDate(meta.edition_date ?? "") ??
    extractDate(rawTitle) ??
    extractDate(media.slug) ??
    extractDate(media.source_url.split("/").pop() ?? "") ??
    media.date.slice(0, 10);

  const sizes = media.media_details?.sizes;
  const pages = Number(meta.pages);
  const bytes = media.media_details?.filesize;

  return {
    id: media.id,
    date,
    title: rawTitle && !looksLikeFileName(rawTitle) ? rawTitle : "జనసైన్యం దినపత్రిక",
    // Admin default is "ప్రధాన సంచిక (Main Edition)" – readers only need the Telugu.
    region: meta.region?.replace(/\s*\([^)]*\)\s*$/, "") || null,
    pageCount: Number.isFinite(pages) && pages > 0 ? pages : null,
    pdfUrl: media.source_url,
    readerUrl: `/api/pdf-proxy?url=${encodeURIComponent(media.source_url)}`,
    coverUrl: sizes?.large?.source_url ?? sizes?.full?.source_url ?? null,
    coverThumbUrl:
      sizes?.medium?.source_url ?? sizes?.large?.source_url ?? sizes?.thumbnail?.source_url ?? null,
    fileSizeMb: bytes ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : null,
  };
}

/** All editions, newest edition date first. Cached; refreshed every minute. */
export async function getEditions(): Promise<Edition[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("editions");

  const base = wordPressBaseUrl();
  if (!base) {
    console.error("WORDPRESS_API_URL is not set – no editions can be loaded.");
    return [];
  }

  const query = new URLSearchParams({
    mime_type: "application/pdf",
    orderby: "date",
    order: "desc",
    per_page: "100",
    _fields: "id,date,slug,mime_type,source_url,title,caption,media_details",
  });

  try {
    const res = await fetch(`${base}/wp-json/wp/v2/media?${query}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`WordPress media request failed: ${res.status}`);
      return [];
    }
    const items: unknown = await res.json();
    if (!Array.isArray(items)) return [];

    const editions = (items as WpMedia[])
      .filter((m) => m.mime_type === "application/pdf" && m.source_url)
      .map(toEdition)
      // Newest paper first; for the same date, the latest upload first.
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

    const seenDates = new Set<string>();
    return editions.map((e) => {
      const slug = seenDates.has(e.date) ? `${e.date}-${e.id}` : e.date;
      seenDates.add(e.date);
      return { ...e, slug };
    });
  } catch (error) {
    console.error("Could not load editions from WordPress:", error);
    return [];
  }
}

/** Accepts "2026-10-30" (latest upload for that date) or "2026-10-30-15". */
export async function getEditionBySlug(slug: string): Promise<Edition | null> {
  const editions = await getEditions();
  return (
    editions.find((e) => e.slug === slug) ??
    editions.find((e) => `${e.date}-${e.id}` === slug) ??
    null
  );
}
