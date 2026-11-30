import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getVideos } from "@/lib/videos";
import { T } from "@/lib/language";
import VideoCard from "@/components/videos/VideoCard";

/** Home-page video strip: swipeable row on phones, grid on desktop. Hidden if empty. */
export default async function LatestVideos() {
  const videos = await getVideos({ limit: 8 });
  if (videos.length === 0) return null;

  return (
    <section className="container-page pt-12" aria-labelledby="videos-heading">
      <div className="flex items-end justify-between gap-3 border-b-2 border-brand-900 pb-3">
        <div>
          <h2 id="videos-heading" className="font-telugu-serif text-2xl font-bold text-brand-900 sm:text-3xl">
            <T k="videos" />
          </h2>
          <p className="font-telugu text-sm text-slate-500">
            <T k="latestVideosSub" />
          </p>
        </div>
        <Link
          href="/videos"
          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full px-3 font-telugu text-sm font-semibold text-brand-900 hover:bg-white"
        >
          <T k="allVideos" />
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pt-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-8 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {videos.slice(0, 4).map((v) => (
          <li key={v.id} className="w-[78%] shrink-0 snap-start sm:w-auto">
            <VideoCard video={v} />
          </li>
        ))}
      </ul>
    </section>
  );
}
