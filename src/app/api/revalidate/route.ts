import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

// Called by the admin portal after it saves an article, edition or video, so the
// change shows on the site immediately instead of within the next minute.
const ALLOWED_TAGS = new Set(["articles", "editions", "videos"]);

function secretMatches(given: string | null): boolean {
  const expected = process.env.REVALIDATE_SECRET;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!secretMatches(request.headers.get("x-revalidate-secret"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const tags: string[] = Array.isArray(body?.tags) ? body.tags.filter((t: unknown) => ALLOWED_TAGS.has(String(t))) : [];
  if (tags.length === 0) return NextResponse.json({ error: "No valid tags" }, { status: 400 });

  // expire: 0 – the next visitor gets fresh data rather than the stale copy.
  for (const tag of tags) revalidateTag(tag, { expire: 0 });
  return NextResponse.json({ revalidated: tags });
}
