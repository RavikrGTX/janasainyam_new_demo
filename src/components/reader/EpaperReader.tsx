"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  LayoutGrid,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scissors,
  Share2,
  Check,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Edition } from "@/lib/editions";
import { formatFullDate } from "@/lib/dates";
import { useLang } from "@/lib/language";
import type { TranslationKey } from "@/lib/i18n";
import LanguageToggle from "@/components/site/LanguageToggle";
import ClippingModal from "./ClippingModal";
import PagesSheet from "./PagesSheet";
import { makeClipping } from "./clipping";

interface EpaperReaderProps {
  edition: Edition;
  initialPage?: number;
  newerSlug?: string | null;
  olderSlug?: string | null;
}

const MIN_ZOOM = 1; // 1 = page fits the screen width
const MAX_ZOOM = 4;
// iOS Safari refuses canvases above ~16.7M pixels; stay under it.
const MAX_CANVAS_PIXELS = 16_000_000;

const clampZoom = (z: number) => Math.min(Math.max(z, MIN_ZOOM), MAX_ZOOM);

function storageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // private mode etc. – not important
  }
}

export default function EpaperReader({
  edition,
  initialPage = 1,
  newerSlug,
  olderSlug,
}: EpaperReaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const pageBoxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);

  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(edition.pageCount ?? 0);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Natural size of the current page (PDF points) and the width it must fit.
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null);
  const [availWidth, setAvailWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rendered, setRendered] = useState(false);

  const [pagesOpen, setPagesOpen] = useState(false);
  const [clipMode, setClipMode] = useState(false);
  const [clipRect, setClipRect] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [clipImage, setClipImage] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  // Stored as a dictionary key so it follows a language switch.
  const [toast, setToast] = useState<TranslationKey | null>(null);
  const [resumePage, setResumePage] = useState<number | null>(null);

  const fitScale = pageSize && availWidth ? availWidth / pageSize.w : 0;
  const scale = fitScale * zoom;
  const boxW = pageSize ? Math.floor(pageSize.w * scale) : 0;
  const boxH = pageSize ? Math.floor(pageSize.h * scale) : 0;

  const { t, lang } = useLang();
  const dateLabel = formatFullDate(edition.date, lang);
  const storageKey = `janasainyam:last-page:${edition.id}`;

  const showToast = useCallback((key: TranslationKey) => {
    setToast(key);
    window.setTimeout(() => setToast((current) => (current === key ? null : current)), 2600);
  }, []);

  // ---------------------------------------------------------------- loading
  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;

    (async () => {
      setError(false);
      setProgress(0);
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const task = pdfjs.getDocument({
          url: edition.readerUrl,
          cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/",
          cMapPacked: true,
          // pdf.js streams the file in one request and, because the proxy
          // supports Range, fetches any part it needs first in parallel.
          // (Range-only mode was ~2x slower against the WordPress host.)
          rangeChunkSize: 256 * 1024,
        });
        destroy = () => void task.destroy();
        task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
          if (!cancelled && total) setProgress(Math.min(loaded / total, 1));
        };
        const pdf = await task.promise;
        if (cancelled) return;
        setDoc(pdf);
        setNumPages(pdf.numPages);
        setPage((p) => Math.min(p, pdf.numPages));

        // Offer to continue where the reader stopped last time. (The saved
        // page is only overwritten once the document is open – see below.)
        const last = Number(storageGet(storageKey));
        if (initialPage <= 1 && last > 1 && last <= pdf.numPages) setResumePage(last);

        // One-time gesture hint on touch devices.
        if (window.matchMedia("(pointer: coarse)").matches && !storageGet("janasainyam:hint-seen")) {
          storageSet("janasainyam:hint-seen", "1");
          showToast("gestureHint");
        }
      } catch (err) {
        if (!cancelled) {
          console.error("PDF load failed", err);
          setError(true);
        }
      } finally {
        if (!cancelled) setProgress(null);
      }
    })();

    return () => {
      cancelled = true;
      destroy?.();
      setDoc(null);
    };
    // Runs once per edition; initialPage/storageKey are fixed for its lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [edition.readerUrl, reloadKey]);

  // Track the width the page should fit.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const pad = window.innerWidth < 640 ? 16 : 48;
      setAvailWidth(Math.max(240, Math.min(el.clientWidth - pad, 960)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Natural size of the current page.
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    doc.getPage(page).then((p) => {
      if (cancelled) return;
      const vp = p.getViewport({ scale: 1 });
      setPageSize((prev) => (prev && prev.w === vp.width && prev.h === vp.height ? prev : { w: vp.width, h: vp.height }));
    });
    return () => {
      cancelled = true;
    };
  }, [doc, page]);

  // ---------------------------------------------------------------- render
  useEffect(() => {
    if (!doc || !scale || !canvasRef.current) return;
    let cancelled = false;

    // Debounce so pinch/zoom bursts only render once.
    const timer = window.setTimeout(async () => {
      try {
        renderTaskRef.current?.cancel();
        const pdfPage = await doc.getPage(page);
        if (cancelled) return;

        const viewport = pdfPage.getViewport({ scale });
        let ratio = window.devicePixelRatio || 1;
        const pixels = viewport.width * viewport.height * ratio * ratio;
        if (pixels > MAX_CANVAS_PIXELS) ratio *= Math.sqrt(MAX_CANVAS_PIXELS / pixels);

        // Render off-screen, then swap in: no white flash between pages.
        const off = document.createElement("canvas");
        off.width = Math.floor(viewport.width * ratio);
        off.height = Math.floor(viewport.height * ratio);
        const offCtx = off.getContext("2d");
        if (!offCtx) return;

        const task = pdfPage.render({
          canvasContext: offCtx,
          viewport,
          transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined,
        });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled || !canvasRef.current) return;

        const canvas = canvasRef.current;
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.getContext("2d")?.drawImage(off, 0, 0);
        setRendered(true);

        // Warm up the next page so turning feels instant.
        if (page < doc.numPages) doc.getPage(page + 1).catch(() => {});
      } catch (err) {
        if ((err as { name?: string })?.name !== "RenderingCancelledException") {
          console.error("Page render failed", err);
        }
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [doc, page, scale]);

  // Keep URL + "last page" in sync so links and refreshes land on this page.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (page > 1) url.searchParams.set("page", String(page));
    else url.searchParams.delete("page");
    window.history.replaceState(window.history.state, "", url);
    // Don't forget the saved place while the "continue?" offer is still open.
    if (doc && !(resumePage && page === 1)) storageSet(storageKey, String(page));
  }, [page, storageKey, doc, resumePage]);

  // ------------------------------------------------------------- navigation
  const goTo = useCallback(
    (target: number) => {
      const max = numPages || 1;
      const next = Math.min(Math.max(target, 1), max);
      setPage((current) => {
        if (current === next) return current;
        viewportRef.current?.scrollTo({ top: 0, left: 0 });
        return next;
      });
      setResumePage(null);
    },
    [numPages]
  );
  const nextPage = useCallback(() => goTo(page + 1), [goTo, page]);
  const prevPage = useCallback(() => goTo(page - 1), [goTo, page]);

  // Zoom keeping a focal point (viewport coordinates) steady.
  const pendingFocus = useRef<{ fx: number; fy: number; cx: number; cy: number } | null>(null);
  const zoomTo = useCallback(
    (target: number, focus?: { x: number; y: number }) => {
      const vp = viewportRef.current;
      const box = pageBoxRef.current;
      const z = clampZoom(target);
      if (vp && box) {
        const vpRect = vp.getBoundingClientRect();
        const boxRect = box.getBoundingClientRect();
        const cx = focus ? focus.x - vpRect.left : vp.clientWidth / 2;
        const cy = focus ? focus.y - vpRect.top : vp.clientHeight / 2;
        pendingFocus.current = {
          fx: (vpRect.left + cx - boxRect.left) / boxRect.width,
          fy: (vpRect.top + cy - boxRect.top) / boxRect.height,
          cx,
          cy,
        };
      }
      setZoom(z);
    },
    []
  );

  useLayoutEffect(() => {
    const f = pendingFocus.current;
    const vp = viewportRef.current;
    const box = pageBoxRef.current;
    if (!f || !vp || !box) return;
    pendingFocus.current = null;
    vp.scrollLeft = box.offsetLeft + f.fx * box.offsetWidth - f.cx;
    vp.scrollTop = box.offsetTop + f.fy * box.offsetHeight - f.cy;
  }, [zoom]);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "Escape") {
        if (clipImage) setClipImage(null);
        else if (pagesOpen) setPagesOpen(false);
        else if (clipMode) setClipMode(false);
      } else if (e.key === "ArrowRight" || e.key === "PageDown") nextPage();
      else if (e.key === "ArrowLeft" || e.key === "PageUp") prevPage();
      else if (e.key === "+" || e.key === "=") zoomTo(zoom + 0.5);
      else if (e.key === "-") zoomTo(zoom - 0.5);
      else if (e.key === "0") zoomTo(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [clipImage, pagesOpen, clipMode, nextPage, prevPage, zoom, zoomTo]);

  useEffect(() => {
    const onChange = () => setIsFullScreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // --------------------------------------------------------------- gestures
  // Touch: pinch zooms (previewed with a CSS transform, rendered on release),
  // a horizontal swipe turns the page when not zoomed in, double tap zooms.
  const gesture = useRef<{
    mode: "none" | "swipe" | "pinch";
    startX: number;
    startY: number;
    startDist: number;
    midX: number;
    midY: number;
    ratio: number;
    lastTap: number;
  }>({ mode: "none", startX: 0, startY: 0, startDist: 0, midX: 0, midY: 0, ratio: 1, lastTap: 0 });

  const lastTouchAt = useRef(0);

  const onTouchStart = (e: React.TouchEvent) => {
    lastTouchAt.current = Date.now();
    if (clipMode) return;
    const g = gesture.current;
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      g.mode = "pinch";
      g.startDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      g.midX = (a.clientX + b.clientX) / 2;
      g.midY = (a.clientY + b.clientY) / 2;
      g.ratio = 1;
      const box = pageBoxRef.current;
      if (box) {
        const r = box.getBoundingClientRect();
        box.style.transformOrigin = `${g.midX - r.left}px ${g.midY - r.top}px`;
      }
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      const now = Date.now();
      if (now - g.lastTap < 300) {
        g.lastTap = 0;
        g.mode = "none";
        zoomTo(zoom > 1.2 ? 1 : 2.2, { x: t.clientX, y: t.clientY });
        return;
      }
      g.lastTap = now;
      g.mode = "swipe";
      g.startX = t.clientX;
      g.startY = t.clientY;
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const g = gesture.current;
    if (g.mode !== "pinch" || e.touches.length !== 2) return;
    const [a, b] = [e.touches[0], e.touches[1]];
    const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    g.ratio = Math.min(Math.max(dist / g.startDist, MIN_ZOOM / zoom), MAX_ZOOM / zoom);
    if (pageBoxRef.current) pageBoxRef.current.style.transform = `scale(${g.ratio})`;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const g = gesture.current;
    if (g.mode === "pinch") {
      if (e.touches.length > 0) return;
      if (pageBoxRef.current) pageBoxRef.current.style.transform = "";
      zoomTo(zoom * g.ratio, { x: g.midX, y: g.midY });
      g.mode = "none";
      return;
    }
    if (g.mode === "swipe" && zoom <= 1.02) {
      const t = e.changedTouches[0];
      const dx = t.clientX - g.startX;
      const dy = t.clientY - g.startY;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0) nextPage();
        else prevPage();
      }
    }
    g.mode = "none";
  };

  // Mouse drag to pan on desktop when zoomed.
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const onMouseDown = (e: React.MouseEvent) => {
    if (clipMode || e.button !== 0 || !viewportRef.current) return;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      left: viewportRef.current.scrollLeft,
      top: viewportRef.current.scrollTop,
    };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    const d = drag.current;
    const vp = viewportRef.current;
    if (!d || !vp) return;
    vp.scrollLeft = d.left - (e.clientX - d.x);
    vp.scrollTop = d.top - (e.clientY - d.y);
  };
  const endDrag = () => {
    drag.current = null;
  };

  // --------------------------------------------------------------- clipping
  const clipStart = useRef<{ x: number; y: number } | null>(null);
  const toCanvasPoint = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return {
      x: Math.min(Math.max(e.clientX - r.left, 0), r.width),
      y: Math.min(Math.max(e.clientY - r.top, 0), r.height),
    };
  };
  const onClipDown = (e: React.PointerEvent) => {
    if (!canvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toCanvasPoint(e);
    clipStart.current = p;
    setClipRect({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  };
  const onClipMove = (e: React.PointerEvent) => {
    if (!clipStart.current || !canvasRef.current) return;
    const p = toCanvasPoint(e);
    setClipRect({ x0: clipStart.current.x, y0: clipStart.current.y, x1: p.x, y1: p.y });
  };
  const onClipUp = () => {
    const rect = clipRect;
    clipStart.current = null;
    setClipRect(null);
    if (!rect || !canvasRef.current) return;
    const x = Math.min(rect.x0, rect.x1);
    const y = Math.min(rect.y0, rect.y1);
    const w = Math.abs(rect.x1 - rect.x0);
    const h = Math.abs(rect.y1 - rect.y0);
    if (w < 30 || h < 30) return;
    setClipImage(
      makeClipping(canvasRef.current, { x, y, w, h }, { dateLabel, site: window.location.host, footer: t("clipFooter") })
    );
    setClipMode(false);
  };

  // ----------------------------------------------------------------- actions
  const share = async () => {
    const url = window.location.href;
    const text = t("readerShareText", { date: dateLabel }) + (page > 1 ? t("pageSuffix", { n: page }) : "");
    if (navigator.share) {
      try {
        await navigator.share({ title: t("readerTitle"), text, url });
      } catch {
        // cancelled
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast("linkCopied");
    } catch {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`${text}\n${url}`)}`, "_blank");
    }
  };

  const toggleFullScreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
  };

  const clipBox =
    clipRect && {
      left: Math.min(clipRect.x0, clipRect.x1),
      top: Math.min(clipRect.y0, clipRect.y1),
      width: Math.abs(clipRect.x1 - clipRect.x0),
      height: Math.abs(clipRect.y1 - clipRect.y0),
    };

  const coverAspect = pageSize ? `${pageSize.w} / ${pageSize.h}` : "700 / 1024";

  // ------------------------------------------------------------------- view
  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex h-dvh flex-col bg-reader text-white select-none"
    >
      {/* Top bar */}
      <header className="z-20 flex h-14 shrink-0 items-center gap-2 border-b border-white/10 bg-brand-900 px-2 sm:px-4">
        <Link
          href="/"
          className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
          aria-label={t("backHome")}
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate font-telugu-serif text-[15px] font-bold sm:text-base">
            <span className="sm:hidden">{t("brand")}</span>
            <span className="hidden sm:inline">{t("readerTitle")}</span>
          </p>
          <p className="truncate font-telugu text-xs text-blue-100/80">{dateLabel}</p>
        </div>
        <LanguageToggle variant="dark" compact className="mr-1" />
        <button
          onClick={share}
          className="grid size-11 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
          aria-label={t("share")}
          title={t("share")}
        >
          <Share2 className="size-5" />
        </button>
        <a
          href={edition.pdfUrl}
          download
          target="_blank"
          rel="noopener noreferrer"
          className="grid size-11 place-items-center rounded-full hover:bg-white/10 active:bg-white/20"
          aria-label={t("downloadPdf")}
          title={`${t("downloadPdf")}${edition.fileSizeMb ? ` (${edition.fileSizeMb})` : ""}`}
        >
          <Download className="size-5" />
        </a>
        <button
          onClick={toggleFullScreen}
          className="hidden size-11 place-items-center rounded-full hover:bg-white/10 sm:grid"
          aria-label={isFullScreen ? t("exitFullscreen") : t("fullscreen")}
        >
          {isFullScreen ? <Minimize2 className="size-5" /> : <Maximize2 className="size-5" />}
        </button>
      </header>

      {/* Loading bar */}
      {progress !== null && (
        <div className="absolute inset-x-0 top-14 z-30 h-1 bg-white/10" role="progressbar" aria-label={t("loading")}>
          <div
            className={`h-full bg-accent transition-[width] duration-200 ${progress === 0 ? "w-1/3 animate-loading" : ""}`}
            style={progress > 0 ? { width: `${Math.max(progress * 100, 8)}%` } : undefined}
          />
        </div>
      )}

      {/* Page viewport */}
      <div
        ref={viewportRef}
        className={`relative flex-1 overflow-auto overscroll-contain ${zoom > 1.02 && !clipMode ? "cursor-grab active:cursor-grabbing" : ""}`}
        style={{ touchAction: clipMode ? "none" : "pan-x pan-y" }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={endDrag}
        onMouseLeave={endDrag}
        onDoubleClick={(e) => {
          // Touch double-taps are handled in onTouchStart; ignore the synthetic dblclick.
          if (clipMode || Date.now() - lastTouchAt.current < 800) return;
          zoomTo(zoom > 1.2 ? 1 : 2, { x: e.clientX, y: e.clientY });
        }}
      >
        {error ? (
          <div className="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-telugu text-lg font-semibold">{t("loadErrorTitle")}</p>
            <p className="font-telugu text-sm text-white/70">
              {t("loadErrorBody")}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setReloadKey((k) => k + 1)}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 font-telugu font-semibold text-brand-900"
              >
                <RotateCcw className="size-4" /> {t("retry")}
              </button>
              <a
                href={edition.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 px-5 font-telugu font-semibold"
              >
                <Download className="size-4" /> PDF
              </a>
            </div>
          </div>
        ) : (
          <div className="flex min-h-full min-w-fit items-start justify-center px-2 py-3 sm:px-6 sm:py-6">
            <div
              ref={pageBoxRef}
              className="relative shrink-0 bg-white shadow-[0_8px_40px_rgba(0,0,0,.45)] will-change-transform"
              style={
                boxW
                  ? { width: boxW, height: boxH }
                  : { width: availWidth || "100%", aspectRatio: coverAspect }
              }
            >
              {/* The cover image appears instantly while page 1 loads. */}
              {!rendered && page === 1 && edition.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={edition.coverUrl}
                  alt=""
                  className="absolute inset-0 size-full object-cover object-top"
                  draggable={false}
                />
              )}
              {!rendered && !(page === 1 && edition.coverUrl) && (
                <div className="absolute inset-0 animate-pulse bg-slate-200" />
              )}
              <canvas
                ref={canvasRef}
                className={`absolute inset-0 size-full ${rendered ? "" : "opacity-0"}`}
                aria-label={t("pageN", { n: page })}
              />

              {clipMode && (
                <div
                  className="absolute inset-0 z-10 cursor-crosshair bg-black/25"
                  style={{ touchAction: "none" }}
                  onPointerDown={onClipDown}
                  onPointerMove={onClipMove}
                  onPointerUp={onClipUp}
                  onPointerCancel={() => {
                    clipStart.current = null;
                    setClipRect(null);
                  }}
                >
                  {clipBox && (
                    <div
                      className="absolute border-2 border-dashed border-accent bg-white/10 shadow-[0_0_0_9999px_rgba(0,0,0,.35)]"
                      style={clipBox}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Desktop side arrows */}
        {!error && numPages > 1 && (
          <>
            <button
              onClick={prevPage}
              disabled={page <= 1}
              className="fixed left-4 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70 disabled:opacity-0 lg:grid"
              aria-label={t("prevPage")}
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              onClick={nextPage}
              disabled={page >= numPages}
              className="fixed right-4 top-1/2 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur hover:bg-black/70 disabled:opacity-0 lg:grid"
              aria-label={t("nextPage")}
            >
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>

      {/* Floating notices */}
      <div className="pointer-events-none absolute inset-x-0 bottom-24 z-30 flex flex-col items-center gap-2 px-4">
        {clipMode && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-accent px-4 py-2 font-telugu text-sm font-semibold shadow-lg">
            <Scissors className="size-4" />
            {t("clipHint")}
            <button onClick={() => setClipMode(false)} aria-label={t("cancel")} className="-mr-1 grid size-7 place-items-center rounded-full bg-white/20">
              <X className="size-4" />
            </button>
          </div>
        )}
        {resumePage && !clipMode && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-white py-1.5 pl-4 pr-1.5 font-telugu text-sm text-slate-800 shadow-lg">
            {t("resumeAt", { n: resumePage })}
            <button
              onClick={() => goTo(resumePage)}
              className="rounded-full bg-brand-900 px-3 py-1.5 font-semibold text-white"
            >
              {t("continue")}
            </button>
            <button onClick={() => setResumePage(null)} aria-label={t("close")} className="grid size-8 place-items-center rounded-full text-slate-500">
              <X className="size-4" />
            </button>
          </div>
        )}
        {toast && (
          <div className="flex items-center gap-2 rounded-full bg-black/80 px-4 py-2 font-telugu text-sm shadow-lg backdrop-blur">
            <Check className="size-4 text-emerald-400" /> {t(toast)}
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <nav className="z-20 shrink-0 border-t border-white/10 bg-brand-900 pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex h-16 max-w-xl items-center justify-between gap-1 px-2">
          <button
            onClick={prevPage}
            disabled={page <= 1}
            className="grid h-12 w-14 place-items-center rounded-xl hover:bg-white/10 disabled:opacity-30"
            aria-label={t("prevPage")}
          >
            <ChevronLeft className="size-6" />
          </button>

          <button
            onClick={() => setPagesOpen(true)}
            className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-white/10 px-3 font-telugu hover:bg-white/15"
          >
            <LayoutGrid className="size-4 shrink-0 text-blue-200" />
            <span className="text-sm">
              {t("page")} <b className="text-base tabular-nums">{page}</b>
              {numPages > 0 && <span className="text-white/60"> / {numPages}</span>}
            </span>
          </button>

          <button
            onClick={nextPage}
            disabled={numPages > 0 && page >= numPages}
            className="grid h-12 w-14 place-items-center rounded-xl hover:bg-white/10 disabled:opacity-30"
            aria-label={t("nextPage")}
          >
            <ChevronRight className="size-6" />
          </button>

          <span className="mx-1 h-8 w-px bg-white/15" />

          <button
            onClick={() => zoomTo(zoom - 0.5)}
            disabled={zoom <= MIN_ZOOM}
            className="hidden h-12 w-11 place-items-center rounded-xl hover:bg-white/10 disabled:opacity-30 sm:grid"
            aria-label={t("zoomOut")}
          >
            <ZoomOut className="size-5" />
          </button>
          <button
            onClick={() => zoomTo(zoom + 0.5)}
            disabled={zoom >= MAX_ZOOM}
            className="hidden h-12 w-11 place-items-center rounded-xl hover:bg-white/10 disabled:opacity-30 sm:grid"
            aria-label={t("zoomIn")}
          >
            <ZoomIn className="size-5" />
          </button>

          <button
            onClick={() => {
              setClipMode((m) => !m);
              setResumePage(null);
            }}
            disabled={!rendered}
            className={`flex h-12 flex-col items-center justify-center rounded-xl px-3 font-telugu text-[11px] leading-none disabled:opacity-30 ${clipMode ? "bg-accent" : "hover:bg-white/10"}`}
            aria-pressed={clipMode}
          >
            <Scissors className="mb-1 size-5" />
            {t("clip")}
          </button>
        </div>
      </nav>

      <PagesSheet
        open={pagesOpen}
        onClose={() => setPagesOpen(false)}
        doc={doc}
        numPages={numPages}
        currentPage={page}
        onSelect={(p) => {
          goTo(p);
          setPagesOpen(false);
        }}
        dateLabel={dateLabel}
        newerSlug={newerSlug}
        olderSlug={olderSlug}
      />

      {clipImage && (
        <ClippingModal
          imageUrl={clipImage}
          dateLabel={dateLabel}
          page={page}
          onClose={() => setClipImage(null)}
        />
      )}
    </div>
  );
}
