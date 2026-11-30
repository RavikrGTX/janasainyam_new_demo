"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLang } from "@/lib/language";

interface PagesSheetProps {
  open: boolean;
  onClose: () => void;
  doc: PDFDocumentProxy | null;
  numPages: number;
  currentPage: number;
  onSelect: (page: number) => void;
  dateLabel: string;
  newerSlug?: string | null;
  olderSlug?: string | null;
}

/** Bottom sheet (mobile) / side panel (desktop) with every page as a thumbnail. */
export default function PagesSheet({
  open,
  onClose,
  doc,
  numPages,
  currentPage,
  onSelect,
  dateLabel,
  newerSlug,
  olderSlug,
}: PagesSheetProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const { t } = useLang();

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-page="${currentPage}"]`)
      ?.scrollIntoView({ block: "center" });
  }, [open, currentPage]);

  return (
    <div
      className={`fixed inset-0 z-40 transition ${open ? "visible" : "invisible pointer-events-none"}`}
      aria-hidden={!open}
    >
      <div
        className={`absolute inset-0 bg-black/60 transition-opacity ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-label={t("pages")}
        className={`absolute inset-x-0 bottom-0 flex max-h-[80dvh] flex-col rounded-t-3xl bg-white text-slate-900 shadow-2xl transition-transform duration-300 sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[380px] sm:rounded-none ${
          open ? "translate-y-0 sm:translate-x-0" : "translate-y-full sm:translate-x-full sm:translate-y-0"
        }`}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" />
        <header className="flex items-center justify-between gap-2 px-5 pb-3 pt-3">
          <div>
            <h2 className="font-telugu text-lg font-bold">{t("allPages")}</h2>
            <p className="font-telugu text-xs text-slate-500">{dateLabel}</p>
          </div>
          <button
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full bg-slate-100 hover:bg-slate-200"
            aria-label={t("close")}
          >
            <X className="size-5" />
          </button>
        </header>

        <div ref={listRef} className="grid flex-1 grid-cols-3 gap-3 overflow-y-auto px-5 pb-4">
          {numPages === 0 && (
            <p className="col-span-3 py-8 text-center font-telugu text-sm text-slate-500">{t("loading")}</p>
          )}
          {Array.from({ length: numPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              data-page={p}
              onClick={() => onSelect(p)}
              className="group text-center"
              aria-current={p === currentPage ? "page" : undefined}
            >
              <div
                className={`overflow-hidden rounded-lg border-2 bg-slate-100 transition ${
                  p === currentPage ? "border-accent ring-2 ring-accent/30" : "border-slate-200 group-hover:border-brand-900"
                }`}
              >
                <Thumbnail doc={doc} page={p} active={open} />
              </div>
              <span className={`mt-1 block font-telugu text-xs ${p === currentPage ? "font-bold text-accent" : "text-slate-600"}`}>
                {t("pageN", { n: p })}
              </span>
            </button>
          ))}
        </div>

        {(newerSlug || olderSlug) && (
          <footer className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
            {olderSlug ? (
              <Link
                href={`/epaper/${olderSlug}`}
                className="flex h-12 items-center justify-center gap-1 rounded-xl bg-slate-100 font-telugu text-sm font-semibold hover:bg-slate-200"
              >
                <ChevronLeft className="size-4" /> {t("prevDayPaper")}
              </Link>
            ) : (
              <span />
            )}
            {newerSlug ? (
              <Link
                href={`/epaper/${newerSlug}`}
                className="flex h-12 items-center justify-center gap-1 rounded-xl bg-slate-100 font-telugu text-sm font-semibold hover:bg-slate-200"
              >
                {t("nextDayPaper")} <ChevronRight className="size-4" />
              </Link>
            ) : (
              <span />
            )}
          </footer>
        )}
      </section>
    </div>
  );
}

/** Renders a small page preview once it scrolls into view. */
function Thumbnail({ doc, page, active }: { doc: PDFDocumentProxy | null; page: number; active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active || visible || !ref.current) return;
    const io = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setVisible(true),
      { rootMargin: "200px" }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [active, visible]);

  useEffect(() => {
    if (!doc || !visible || done) return;
    let cancelled = false;
    (async () => {
      try {
        const p = await doc.getPage(page);
        const base = p.getViewport({ scale: 1 });
        const viewport = p.getViewport({ scale: 220 / base.width });
        const canvas = ref.current;
        if (cancelled || !canvas) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        await p.render({ canvasContext: canvas.getContext("2d")!, viewport }).promise;
        if (!cancelled) setDone(true);
      } catch {
        // leave the placeholder
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, page, visible, done]);

  return (
    <canvas
      ref={ref}
      width={220}
      height={322}
      className={`block aspect-[700/1024] w-full ${done ? "" : "animate-pulse"}`}
    />
  );
}
