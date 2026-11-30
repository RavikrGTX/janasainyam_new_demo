import { NextRequest, NextResponse } from "next/server";

// Same-origin passthrough for edition PDFs (the WordPress host sends no CORS
// headers, so pdf.js can't read it directly). The body is streamed and Range
// requests are forwarded, so pdf.js can show page 1 before the whole file has
// downloaded.

function allowedHosts(): Set<string> {
  const hosts = new Set(["janasainyam.in", "www.janasainyam.in", "epaper.janasainyam.in"]);
  const wp = process.env.WORDPRESS_API_URL || process.env.NEXT_PUBLIC_WORDPRESS_API_URL;
  if (wp) {
    try {
      hosts.add(new URL(wp).hostname);
    } catch {
      // ignore malformed env value
    }
  }
  return hosts;
}

const PASS_THROUGH_HEADERS = [
  "content-length",
  "content-range",
  "accept-ranges",
  "etag",
  "last-modified",
];

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url");
  if (!raw) {
    return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });
  }

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  if (
    target.protocol !== "https:" ||
    !allowedHosts().has(target.hostname) ||
    !target.pathname.startsWith("/wp-content/uploads/") ||
    !target.pathname.toLowerCase().endsWith(".pdf")
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const upstreamHeaders: HeadersInit = { "User-Agent": "Janasainyam-Reader/1.0" };
  const range = request.headers.get("range");
  if (range) upstreamHeaders["Range"] = range;

  let upstream: Response;
  try {
    upstream = await fetch(target, { headers: upstreamHeaders, cache: "no-store" });
  } catch {
    return NextResponse.json({ error: "Could not reach the PDF host" }, { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    return NextResponse.json(
      { error: `Upstream error: ${upstream.status}` },
      { status: upstream.status === 416 ? 416 : 502 }
    );
  }

  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": "inline",
    // An uploaded PDF never changes at the same URL, so browsers and CDNs can
    // keep it for a long time.
    "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable",
  });
  // fetch() transparently decompresses, so an upstream length for a gzipped
  // body would be wrong; drop it in that case.
  const encoded = Boolean(upstream.headers.get("content-encoding"));
  for (const name of PASS_THROUGH_HEADERS) {
    if (encoded && name === "content-length") continue;
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  // The WordPress host answers Range requests with 206 but doesn't advertise
  // it; pdf.js only uses ranges when this header is present.
  if (!headers.has("accept-ranges") && !encoded) headers.set("Accept-Ranges", "bytes");

  return new Response(upstream.body, { status: upstream.status, headers });
}
