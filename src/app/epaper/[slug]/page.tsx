import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getEditionBySlug, getEditions } from "@/lib/editions";
import { formatFullDate } from "@/lib/dates";
import EpaperReader from "@/components/reader/EpaperReader";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const edition = await getEditionBySlug(slug);
  if (!edition) return { title: "పేపర్ దొరకలేదు | జనసైన్యం" };

  const label = formatFullDate(edition.date);
  const title = `జనసైన్యం ఈ-పేపర్ – ${label}`;
  const description = `జనసైన్యం తెలుగు దినపత్రిక ${label} సంచిక. ఫోన్‌లో పూర్తి పేపర్ చదవండి.`;
  return {
    title,
    description,
    alternates: { canonical: `/epaper/${edition.slug}` },
    openGraph: {
      title,
      description,
      type: "article",
      images: edition.coverUrl ? [{ url: edition.coverUrl, width: 700, height: 1024 }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

async function Reader({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const editions = await getEditions();
  const edition = await getEditionBySlug(slug);
  if (!edition) notFound();

  // editions are newest first
  const index = editions.findIndex((e) => e.id === edition.id);
  const pageParam = Number(Array.isArray(query.page) ? query.page[0] : query.page);

  return (
    <EpaperReader
      key={edition.id}
      edition={edition}
      initialPage={Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1}
      newerSlug={index > 0 ? editions[index - 1].slug : null}
      olderSlug={index >= 0 && index < editions.length - 1 ? editions[index + 1].slug : null}
    />
  );
}

function ReaderSkeleton() {
  return (
    <div className="fixed inset-0 flex flex-col bg-reader" aria-busy="true">
      <div className="h-14 bg-brand-900" />
      <div className="flex flex-1 justify-center p-3">
        <div className="aspect-[700/1024] h-full max-w-full animate-pulse rounded bg-white/10" />
      </div>
      <div className="h-16 bg-brand-900" />
    </div>
  );
}

export default function EpaperPage(props: { params: Params; searchParams: SearchParams }) {
  return (
    <Suspense fallback={<ReaderSkeleton />}>
      <Reader {...props} />
    </Suspense>
  );
}
