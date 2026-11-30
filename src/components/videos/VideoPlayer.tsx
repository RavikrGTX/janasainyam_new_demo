"use client";

import Image from "next/image";
import { useState } from "react";
import { useLang } from "@/lib/language";
import PlayBadge from "./PlayBadge";

interface VideoPlayerProps {
  youtubeId: string;
  title: string;
  thumbnail: string;
  priority?: boolean;
}

/**
 * Shows the thumbnail until the reader taps play, then loads YouTube.
 * Loading a dozen YouTube players up front would make the page crawl on
 * phones; youtube-nocookie also keeps tracking cookies away until play.
 */
export default function VideoPlayer({ youtubeId, title, thumbnail, priority = false }: VideoPlayerProps) {
  const { t } = useLang();
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-lg">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={t("playVideo", { title })}
          className="group absolute inset-0 size-full"
        >
          <Image
            src={thumbnail}
            alt=""
            fill
            priority={priority}
            sizes="(max-width: 768px) 100vw, 900px"
            className="object-cover"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <span className="absolute inset-0 grid place-items-center">
            <PlayBadge size="lg" />
          </span>
        </button>
      )}
    </div>
  );
}
