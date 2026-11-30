import Image from "next/image";
import Link from "next/link";
import type { Video } from "@/lib/videos";
import { LocalDate } from "@/lib/language";
import PlayBadge from "./PlayBadge";

interface VideoCardProps {
  video: Video;
  /** "row" = compact list item next to a thumbnail. */
  variant?: "card" | "row";
  priority?: boolean;
}

export default function VideoCard({ video, variant = "card", priority = false }: VideoCardProps) {
  const href = `/videos/${video.id}`;
  const date = video.date.slice(0, 10);

  if (variant === "row") {
    return (
      <Link href={href} className="group flex gap-3 py-3">
        <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-black sm:w-40">
          <Image src={video.thumbnail} alt="" fill sizes="160px" className="object-cover" />
          <span className="absolute inset-0 grid place-items-center bg-black/10">
            <PlayBadge size="sm" />
          </span>
        </div>
        <div className="min-w-0">
          <h3 className="line-clamp-3 font-telugu text-sm font-bold leading-snug text-ink group-hover:text-brand-700 sm:text-base">
            {video.title}
          </h3>
          <p className="mt-1 font-telugu text-xs text-slate-500">
            <LocalDate date={date} />
          </p>
        </div>
      </Link>
    );
  }

  return (
    <Link href={href} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
        <Image
          src={video.thumbnail}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
          className="object-cover transition duration-500 group-hover:scale-[1.04]"
        />
        <span className="absolute inset-0 grid place-items-center bg-black/10 transition-colors group-hover:bg-black/25">
          <PlayBadge />
        </span>
      </div>
      <h3 className="mt-3 line-clamp-2 font-telugu text-lg font-bold leading-snug text-ink group-hover:text-brand-700">
        {video.title}
      </h3>
      <p className="mt-1 font-telugu text-xs text-slate-500">
        <LocalDate date={date} />
      </p>
    </Link>
  );
}
