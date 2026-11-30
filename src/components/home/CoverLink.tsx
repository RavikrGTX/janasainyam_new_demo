"use client";

import Image from "next/image";
import Link from "next/link";
import { BookOpen, FileText } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { useLang } from "@/lib/language";

/** The big front-page cover on the home page; opens the reader. */
export default function CoverLink({ href, date, coverUrl }: { href: string; date: string; coverUrl: string | null }) {
  const { t, lang } = useLang();
  const label = formatDate(date, lang);

  return (
    <Link
      href={href}
      prefetch
      className="group relative mx-auto block w-full max-w-[420px]"
      aria-label={t("readPaperFor", { date: label })}
    >
      <div className="absolute -inset-x-2 -bottom-2 top-3 -z-10 rotate-2 rounded-lg bg-paper-line" aria-hidden />
      <div className="relative aspect-[700/1024] overflow-hidden rounded-lg bg-white shadow-[0_18px_50px_-12px_rgba(15,43,92,.35)] ring-1 ring-black/5">
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={t("frontPageOf", { date: label })}
            fill
            priority
            sizes="(max-width: 768px) 92vw, 420px"
            className="object-cover object-top transition duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="grid size-full place-items-center text-slate-300">
            <FileText className="size-16" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/60 to-transparent p-4 pt-16">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 font-telugu font-semibold text-brand-900 shadow-lg transition group-hover:bg-accent group-hover:text-white">
            <BookOpen className="size-5" />
            {t("openAndRead")}
          </span>
        </div>
      </div>
    </Link>
  );
}
