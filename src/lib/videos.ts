// YouTube videos added in the admin portal. Each one is a WordPress post in the
// "videos" category whose body is the YouTube link (janasainyam_admin,
// src/lib/videos.ts writes them). Articles leave this category out.
import { cacheLife, cacheTag } from "next/cache";

export const VIDEO_CATEGORY_SLUG = "videos";

export interface Video {
  id: number;
  title: string;
  description: string;
  youtubeId: string;
  date: string;
  thumbnail: string;
}

interface WpPost {
  id: number;
  date: string;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
}

const ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Video ID from any common YouTube link (watch, youtu.be, shorts, live, embed). */
export function parseYouTubeId(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim().replace(/&amp;/g, "&"));
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1] || null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else id = url.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/?#]+)/)?.[1] ?? null;
  }
  return id && ID_RE.test(id) ? id : null;
}

/** hqdefault exists for every video; maxres doesn't. */
export function youTubeThumb(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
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

function toVideo(post: WpPost): Video | null {
  // WordPress may render the link as an embed iframe, an <a>, or plain text.
  const urls = post.content.rendered.match(/https?:\/\/[^\s"'<>]+/g) ?? [];
  const youtubeId = urls.map(parseYouTubeId).find(Boolean);
  if (!youtubeId) return null;
  return {
    id: post.id,
    title: toText(post.title.rendered),
    description: toText(post.excerpt.rendered).replace(/\s*\[(…|\.\.\.)\]\s*$/, "…"),
    youtubeId,
    date: post.date,
    thumbnail: youTubeThumb(youtubeId),
  };
}

function baseUrl(): string | null {
  const url = process.env.WORDPRESS_API_URL || process.env.NEXT_PUBLIC_WORDPRESS_API_URL;
  return url ? url.replace(/\/+$/, "") : null;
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

/** Id of the "videos" category, or null until the first video is added. */
export async function getVideoCategoryId(): Promise<number | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("videos");

  const cats = await wpGet<{ id: number }[]>(`/categories?slug=${VIDEO_CATEGORY_SLUG}&_fields=id`);
  return Array.isArray(cats) && cats[0]?.id ? cats[0].id : null;
}

const FIELDS = "_fields=id,date,title,excerpt,content";

/** Latest published videos, newest first. */
export async function getVideos(options: { limit?: number } = {}): Promise<Video[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  const cat = await getVideoCategoryId();
  if (!cat) return [];
  const posts = await wpGet<WpPost[]>(`/posts?categories=${cat}&per_page=${options.limit ?? 24}&status=publish&${FIELDS}`);
  return Array.isArray(posts) ? posts.map(toVideo).filter((v): v is Video => v !== null) : [];
}

export async function getVideo(id: number): Promise<Video | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("videos");

  const cat = await getVideoCategoryId();
  const post = await wpGet<WpPost & { categories?: number[] }>(`/posts/${id}?${FIELDS},categories`);
  if (!post?.id || !cat || !post.categories?.includes(cat)) return null;
  return toVideo(post);
}
