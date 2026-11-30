import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getVideo, getVideos } from "@/lib/videos";
import { LocalDate, T } from "@/lib/language";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import MobileNav from "@/components/site/MobileNav";
import ShareButton from "@/components/site/ShareButton";
import VideoCard from "@/components/videos/VideoCard";
import VideoPlayer from "@/components/videos/VideoPlayer";

type Params = Promise<{ id: string }>;

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const id = parseId((await params).id);
  const video = id ? await getVideo(id) : null;
  if (!video) return { title: "వీడియో దొరకలేదు | జనసైన్యం" };
  return {
    title: `${video.title} | జనసైన్యం`,
    description: video.description || undefined,
    alternates: { canonical: `/videos/${video.id}` },
    openGraph: {
      title: video.title,
      description: video.description || undefined,
      type: "video.other",
      images: [{ url: video.thumbnail, width: 480, height: 360 }],
    },
    twitter: { card: "summary_large_image", title: video.title, images: [video.thumbnail] },
  };
}

async function VideoBody({ params }: { params: Params }) {
  const id = parseId((await params).id);
  const video = id ? await getVideo(id) : null;
  if (!video) notFound();

  const more = (await getVideos({ limit: 7 })).filter((v) => v.id !== video.id).slice(0, 6);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
      <article className="min-w-0">
        <Link
          href="/videos"
          className="inline-flex h-10 items-center gap-1.5 rounded-full pr-3 font-telugu text-sm font-semibold text-slate-600 hover:text-brand-900"
        >
          <ArrowLeft className="size-4" />
          <T k="backToVideos" />
        </Link>

        <div className="mt-2">
          <VideoPlayer youtubeId={video.youtubeId} title={video.title} thumbnail={video.thumbnail} priority />
        </div>

        <h1 className="mt-5 font-telugu-serif text-2xl font-bold leading-snug text-ink sm:text-3xl">{video.title}</h1>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-paper-line py-3">
          <p className="font-telugu text-sm text-slate-500">
            <LocalDate date={video.date.slice(0, 10)} format="full" />
          </p>
          <div className="flex flex-wrap gap-2">
            <ShareButton
              variant="whatsapp"
              text={video.title}
              labelKey="whatsapp"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 font-telugu text-sm font-semibold text-white hover:bg-[#1fb857]"
            />
            <ShareButton
              text={video.title}
              labelKey="share"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 font-telugu text-sm font-semibold text-slate-700 ring-1 ring-paper-line hover:ring-brand-900"
            />
          </div>
        </div>

        {video.description && (
          <p className="mt-5 whitespace-pre-line font-telugu text-lg leading-relaxed text-slate-700">{video.description}</p>
        )}

        <a
          href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-full px-1 font-telugu text-sm font-semibold text-slate-600 hover:text-[#ff0000]"
        >
          <ExternalLink className="size-4" />
          <T k="watchOnYoutube" />
        </a>
      </article>

      {more.length > 0 && (
        <aside aria-labelledby="more-videos">
          <h2 id="more-videos" className="border-b-2 border-brand-900 pb-2 font-telugu-serif text-xl font-bold text-brand-900">
            <T k="moreVideos" />
          </h2>
          <div className="divide-y divide-paper-line">
            {more.map((v) => (
              <VideoCard key={v.id} video={v} variant="row" />
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}

function VideoSkeleton() {
  return (
    <div className="max-w-4xl space-y-4 pt-12" aria-hidden>
      <div className="aspect-video animate-pulse rounded-2xl bg-paper-line" />
      <div className="h-8 w-full animate-pulse rounded bg-paper-line" />
      <div className="h-8 w-2/3 animate-pulse rounded bg-paper-line" />
    </div>
  );
}

export default function VideoPage(props: { params: Params }) {
  return (
    <>
      <SiteHeader section="videos" />
      <main className="container-page pt-4 sm:pt-8">
        <Suspense fallback={<VideoSkeleton />}>
          <VideoBody params={props.params} />
        </Suspense>
      </main>
      <SiteFooter />
      <MobileNav />
    </>
  );
}
