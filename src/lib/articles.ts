// News articles written in the admin portal (stored as WordPress posts).
import { cacheLife, cacheTag } from "next/cache";
import sanitizeHtml from "sanitize-html";
import { getVideoCategoryId, VIDEO_CATEGORY_SLUG } from "./videos";

export interface ArticleCategory {
  id: number;
  name: string;
  slug: string;
}

export interface ArticleSummary {
  id: number;
  title: string;
  excerpt: string;
  date: string;
  image: string | null;
  imageAlt: string;
  categories: ArticleCategory[];
  readingMinutes: number;
}

export interface Article extends ArticleSummary {
  /** Sanitised body HTML, safe to render. */
  html: string;
  modified: string;
}

interface WpPost {
  id: number;
  date: string;
  modified: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  _embedded?: {
    "wp:featuredmedia"?: Array<{
      source_url?: string;
      alt_text?: string;
      media_details?: { sizes?: Record<string, { source_url: string }> };
    }>;
    "wp:term"?: Array<Array<{ id: number; name: string; slug: string; taxonomy: string }>>;
  };
}

function baseUrl(): string | null {
  const url = process.env.WORDPRESS_API_URL || process.env.NEXT_PUBLIC_WORDPRESS_API_URL;
  return url ? url.replace(/\/+$/, "") : null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function toText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

// Only what the admin editor produces: paragraphs, subheadings, emphasis,
// quotes, lists, links and images.
function cleanBody(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "blockquote", "ul", "ol", "li", "a", "img", "figure", "figcaption"],
    allowedAttributes: { a: ["href"], img: ["src", "alt", "width", "height"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, target: "_blank", rel: "noopener noreferrer nofollow" },
      }),
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", decoding: "async" } }),
    },
    exclusiveFilter: (frame) => frame.tag === "p" && !frame.text.trim() && !frame.mediaChildren.length,
  });
}

function toSummary(post: WpPost): ArticleSummary {
  const media = post._embedded?.["wp:featuredmedia"]?.[0];
  const sizes = media?.media_details?.sizes;
  const terms = (post._embedded?.["wp:term"] ?? [])
    .flat()
    .filter((t) => t.taxonomy === "category" && t.slug !== "uncategorized" && t.slug !== VIDEO_CATEGORY_SLUG);
  const words = toText(post.content.rendered).split(" ").filter(Boolean).length;

  return {
    id: post.id,
    title: toText(post.title.rendered),
    excerpt: toText(post.excerpt.rendered).replace(/\s*\[(…|&hellip;|\.\.\.)\]\s*$/, "…"),
    date: post.date,
    image: sizes?.medium_large?.source_url ?? sizes?.large?.source_url ?? media?.source_url ?? null,
    imageAlt: media?.alt_text ?? "",
    categories: terms.map((t) => ({ id: t.id, name: toText(t.name), slug: t.slug })),
    // Telugu reads slower per word than English; ~150 wpm is a fair average.
    readingMinutes: Math.max(1, Math.round(words / 150)),
  };
}

async function wpGet<T>(path: string): Promise<T | null> {
  const base = baseUrl();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/wp-json/wp/v2${path}`, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (error) {
    console.error("WordPress request failed:", path, error);
    return null;
  }
}

const EMBED = "_embed=wp:featuredmedia,wp:term";

/** Latest published articles, optionally in one category. */
export async function getArticles(options: { category?: number; limit?: number } = {}): Promise<ArticleSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  const params = new URLSearchParams({ per_page: String(options.limit ?? 30), status: "publish" });
  if (options.category) params.set("categories", String(options.category));
  // Videos are posts too – keep them out of the news.
  const videoCat = await getVideoCategoryId();
  if (videoCat) params.set("categories_exclude", String(videoCat));
  const posts = await wpGet<WpPost[]>(`/posts?${params}&${EMBED}`);
  return Array.isArray(posts) ? posts.map(toSummary) : [];
}

export async function getArticle(id: number): Promise<Article | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  const post = await wpGet<WpPost & { status?: string }>(`/posts/${id}?${EMBED}`);
  if (!post || !post.id) return null;
  return { ...toSummary(post), html: cleanBody(post.content.rendered), modified: post.modified };
}

/** Categories that have at least one published article. */
export async function getArticleCategories(): Promise<(ArticleCategory & { count: number })[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");

  const cats = await wpGet<(ArticleCategory & { count: number })[]>(
    "/categories?per_page=100&hide_empty=true&orderby=count&order=desc&_fields=id,name,slug,count"
  );
  return Array.isArray(cats)
    ? cats.filter((c) => c.slug !== "uncategorized" && c.slug !== VIDEO_CATEGORY_SLUG).map((c) => ({ ...c, name: toText(c.name) }))
    : [];
}
