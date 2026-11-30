"use client";

import Link from "next/link";
import { Archive, BookOpen, Home, MonitorPlay, Newspaper } from "lucide-react";
import { useLang } from "@/lib/language";

const item =
  "flex flex-1 flex-col items-center justify-center gap-0.5 font-telugu text-[11px] font-medium text-slate-600 active:bg-slate-100";

/** Thumb-reachable navigation for phones. */
export default function MobileNav() {
  const { t } = useLang();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-paper-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      aria-label={t("mainMenu")}
    >
      <div className="flex h-16 items-stretch">
        <Link href="/" className={item}>
          <Home className="size-5" />
          {t("home")}
        </Link>
        <Link href="/articles" className={item}>
          <Newspaper className="size-5" />
          {t("news")}
        </Link>
        <Link href="/epaper" prefetch className="flex flex-1 items-center justify-center">
          <span className="-mt-6 flex size-16 flex-col items-center justify-center rounded-full bg-accent font-telugu text-[11px] font-semibold text-white shadow-lg ring-4 ring-white">
            <BookOpen className="size-5" />
            {t("read")}
          </span>
        </Link>
        <Link href="/videos" className={item}>
          <MonitorPlay className="size-5" />
          {t("videos")}
        </Link>
        <Link href="/#archive" className={item}>
          <Archive className="size-5" />
          {t("pastPapers")}
        </Link>
      </div>
    </nav>
  );
}
