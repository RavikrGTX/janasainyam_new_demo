import { NextRequest, NextResponse } from "next/server";
import { getEditions } from "@/lib/editions";

// /epaper always opens the newest edition. This is a route handler (decided per
// request, using the cached edition list) rather than a page: a page's
// redirect gets frozen into the static build and would keep pointing at an
// old paper.
export async function GET(request: NextRequest) {
  const [latest] = await getEditions();
  const target = new URL(latest ? `/epaper/${latest.slug}` : "/", request.url);
  return NextResponse.redirect(target, { status: 307, headers: { "Cache-Control": "no-store" } });
}
