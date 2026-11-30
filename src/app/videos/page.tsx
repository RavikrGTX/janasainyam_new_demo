import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getVideos } from "@/lib/videos";
import { LocalDate, T } from "@/lib/language";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import MobileNav from "@/components/site/MobileNav";
import VideoCard from "@/components/videos/VideoCard";
import VideoPlayer from "@/components/videos/VideoPlayer";

export const metadata: Metadata = {
  title: "వీడియోలు | జనసైన్యం",
  description: "జనసైన్యం వీడియో వార్తలు – Video news from Janasainyam",
  alternates: { canonical: "/videos" },
};

async function VideoList() {
  const videos = await getVideos({ limit: 30 });

  if (videos.length === 0) {
    return (
      <p className="py-16 text-center font-telugu text-slate-500">
        <T k="noVideosYet" />
      </p>
    );
  }

  const [lead, ...rest] = videos;
  return (
    <>
      {/* Newest video, playable right here */}
      <section className="grid gap-5 pt-6 lg:grid-cols-[1.6fr_1fr] lg:gap-8">
        <VideoPlayer youtubeId={lead.youtubeId} title={lead.title} thumbnail={lead.thumbnail} priority />
        <div className="lg:pt-2">
          <Link href={`/videos/${lead.id}`} className="hover:text-brand-700">
            <h2 className="font-telugu-serif text-2xl font-bold leading-snug text-ink sm:text-3xl">{lead.title}</h2>
          </Link>
          <p className="mt-2 font-telugu text-sm text-slate-500">
            <LocalDate date={lead.date.slice(0, 10)} format="full" />
          </p>
          {lead.description && (
            <p className="mt-3 line-clamp-5 font-telugu leading-relaxed text-slate-600">{lead.description}</p>
          )}
        </div>
      </section>

      {rest.length > 0 && (
        <ul className="grid gap-x-6 gap-y-8 pt-10 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((v) => (
            <li key={v.id}>
              <VideoCard video={v} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-5 pt-6 lg:grid-cols-[1.6fr_1fr] lg:gap-8" aria-hidden>
      <div className="aspect-video animate-pulse rounded-2xl bg-paper-line" />
      <div className="space-y-3">
        <div className="h-8 w-full animate-pulse rounded bg-paper-line" />
        <div className="h-8 w-2/3 animate-pulse rounded bg-paper-line" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-paper-line" />
      </div>
    </div>
  );
}

export default function VideosPage() {
  return (
    <>
      <SiteHeader section="videos" />
      <main className="container-page pt-6 sm:pt-10">
        <header className="border-b-2 border-brand-900 pb-3">
          <h1 className="font-telugu-serif text-3xl font-bold text-brand-900 sm:text-4xl">
            <T k="videos" />
          </h1>
          <p className="font-telugu text-sm text-slate-500">
            <T k="videosPageSub" />
          </p>
        </header>
        <Suspense fallback={<ListSkeleton />}>
          <VideoList />
        </Suspense>
      </main>
      <SiteFooter />
      <MobileNav />
    </>
  );
}
