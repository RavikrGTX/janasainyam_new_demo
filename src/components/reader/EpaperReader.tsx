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
import CropOverlay, { type CropRect } from "./CropOverlay";
import PagesSheet from "./PagesSheet";
import { makeClipping, preloadClippingLogo } from "./clipping";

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

// A zoom this close to "fit" snaps back to it (and allows page swipes again).
const FIT_SNAP = 1.05;
const TURN_MS = 280;

const clampZoom = (z: number) => {
  const c = Math.min(Math.max(z, MIN_ZOOM), MAX_ZOOM);
  return c < FIT_SNAP ? 1 : c;
};

type CachedPage = { scale: number; canvas: HTMLCanvasElement };

function paintCanvas(target: HTMLCanvasElement | null, source: HTMLCanvasElement) {
  if (!target) return;
  target.width = source.width;
  target.height = source.height;
  target.getContext("2d")?.drawImage(source, 0, 0);
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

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
  // Page turning: the slider carries the page plus its neighbours left/right.
  const sliderRef = useRef<HTMLDivElement>(null);
  const prevCanvasRef = useRef<HTMLCanvasElement>(null);
  const nextCanvasRef = useRef<HTMLCanvasElement>(null);
  const turningRef = useRef(false);
  // Fit-width renders of the current page and its neighbours, for instant turns.
  const cacheRef = useRef(new Map<number, CachedPage>());
  const [cacheTick, setCacheTick] = useState(0);

  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(edition.pageCount ?? 0);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Natural size of the current page (PDF points) and the width it must fit.
  const [pageSize, setPageSize] = useState<{ w: number; h: number } | null>(null);
  const [availWidth, setAvailWidth] = useState(0);
  const [vpWidth, setVpWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rendered, setRendered] = useState(false);
  // Top/bottom bars; a tap on the page hides them for distraction-free reading.
  const [chrome, setChrome] = useState(true);

  const [pagesOpen, setPagesOpen] = useState(false);
  const [clipMode, setClipMode] = useState(false);
  // The crop box's starting position (a new key remounts it there); the live
  // position is kept in cropRectRef so dragging doesn't re-render the reader.
  const [cropInit, setCropInit] = useState<{ key: number; rect: CropRect } | null>(null);
  const cropRectRef = useRef<CropRect>({ x: 0, y: 0, w: 1, h: 1 });
  const [clipImage, setClipImage] = useState<string | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  // Stored as a dictionary key so it follows a language switch.
  const [toast, setToast] = useState<TranslationKey | null>(null);
  const [resumePage, setResumePage] = useState<number | null>(null);

  const fitScale = pageSize && availWidth ? availWidth / pageSize.w : 0;
  const scale = fitScale * zoom;
  const boxW = pageSize ? Math.floor(pageSize.w * scale) : 0;
  const boxH = pageSize ? Math.floor(pageSize.h * scale) : 0;
  const atFit = zoom === 1;
  // Neighbours sit just beyond the screen edge, so a turn slides one screen.
  const sideGap = Math.max(24, (vpWidth - boxW) / 2 + 24);
  const slideDistance = boxW + sideGap;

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
      setVpWidth(el.clientWidth);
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
  /** Renders one page off-screen at the given scale (CSS px per PDF point). */
  const renderOffscreen = useCallback(
    async (n: number, s: number, onTask: (task: RenderTask) => void) => {
      if (!doc) return null;
      const pdfPage = await doc.getPage(n);
      const viewport = pdfPage.getViewport({ scale: s });
      let ratio = window.devicePixelRatio || 1;
      const pixels = viewport.width * viewport.height * ratio * ratio;
      if (pixels > MAX_CANVAS_PIXELS) ratio *= Math.sqrt(MAX_CANVAS_PIXELS / pixels);

      const off = document.createElement("canvas");
      off.width = Math.floor(viewport.width * ratio);
      off.height = Math.floor(viewport.height * ratio);
      const ctx = off.getContext("2d");
      if (!ctx) return null;
      const task = pdfPage.render({
        canvasContext: ctx,
        viewport,
        transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : undefined,
      });
      onTask(task);
      await task.promise;
      return off;
    },
    [doc]
  );

  const getCached = useCallback(
    (n: number) => {
      const entry = cacheRef.current.get(n);
      return entry && fitScale && entry.scale === fitScale ? entry.canvas : null;
    },
    [fitScale]
  );

  useEffect(() => {
    if (!doc || !scale || !canvasRef.current) return;
    let cancelled = false;
    const extraTasks: RenderTask[] = [];

    // Neighbours at fit width, in the background, so turning is instant.
    const prefetch = async () => {
      const keep = new Set([page - 1, page, page + 1]);
      for (const [n, entry] of cacheRef.current) {
        if (!keep.has(n) || entry.scale !== fitScale) cacheRef.current.delete(n);
      }
      for (const n of [page + 1, page - 1]) {
        if (cancelled || n < 1 || n > doc.numPages || getCached(n)) continue;
        try {
          const off = await renderOffscreen(n, fitScale, (task) => extraTasks.push(task));
          if (cancelled || !off) return;
          cacheRef.current.set(n, { scale: fitScale, canvas: off });
          setCacheTick((tick) => tick + 1);
        } catch {
          return; // cancelled or failed – the page renders normally when opened
        }
      }
    };

    // A fit-width copy shows at once (sharp at fit, a preview when zoomed).
    const cached = getCached(page);
    if (cached) {
      paintCanvas(canvasRef.current, cached); // goTo() already marked it rendered
      if (scale === fitScale) {
        void prefetch();
        return () => {
          cancelled = true;
          extraTasks.forEach((task) => task.cancel());
        };
      }
    }

    // Debounce so pinch/zoom bursts only render once.
    const timer = window.setTimeout(async () => {
      try {
        renderTaskRef.current?.cancel();
        // Render off-screen, then swap in: no white flash between pages.
        const off = await renderOffscreen(page, scale, (task) => (renderTaskRef.current = task));
        if (cancelled || !off || !canvasRef.current) return;
        paintCanvas(canvasRef.current, off);
        setRendered(true);
        if (scale === fitScale) cacheRef.current.set(page, { scale, canvas: off });
        void prefetch();
      } catch (err) {
        if ((err as { name?: string })?.name !== "RenderingCancelledException") {
          console.error("Page render failed", err);
        }
      }
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      extraTasks.forEach((task) => task.cancel());
    };
  }, [doc, page, scale, fitScale, getCached, renderOffscreen]);

  // Paint the neighbour pages that slide in during a swipe.
  useEffect(() => {
    if (!atFit) return;
    for (const [ref, n] of [
      [prevCanvasRef, page - 1],
      [nextCanvasRef, page + 1],
    ] as const) {
      const cached = getCached(n);
      if (!ref.current) continue;
      if (cached) paintCanvas(ref.current, cached);
      else ref.current.width = 0; // blank page placeholder until it's ready
    }
  }, [page, atFit, boxW, cacheTick, getCached]);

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
      setResumePage(null);
      if (next === page) return;
      // Show the new page immediately if it's pre-rendered; otherwise a
      // placeholder rather than the old page under the new number.
      const cached = getCached(next);
      if (cached) paintCanvas(canvasRef.current, cached);
      setRendered(Boolean(cached));
      viewportRef.current?.scrollTo({ top: 0, left: 0 });
      setPage(next);
    },
    [numPages, page, getCached]
  );

  const snapBack = useCallback(() => {
    const slider = sliderRef.current;
    if (!slider) return;
    slider.style.transition = "transform 200ms ease-out";
    slider.style.transform = "";
    window.setTimeout(() => {
      slider.style.transition = "";
    }, 200);
  }, []);

  /** Turn one page, sliding it away like a real page when at fit width. */
  const turn = useCallback(
    (dir: 1 | -1) => {
      if (turningRef.current) return;
      const target = page + dir;
      const max = numPages || 1;
      const slider = sliderRef.current;
      if (target < 1 || target > max) {
        snapBack();
        return;
      }
      if (!slider || !atFit || !boxW || prefersReducedMotion()) {
        if (slider) slider.style.transform = "";
        goTo(target);
        return;
      }
      turningRef.current = true;
      slider.style.transition = `transform ${TURN_MS}ms cubic-bezier(.22,.8,.3,1)`;
      slider.style.transform = `translateX(${-dir * slideDistance}px)`;
      window.setTimeout(() => {
        // Swap the content and jump back in the same frame: seamless.
        goTo(target);
        slider.style.transition = "none";
        slider.style.transform = "";
        turningRef.current = false;
      }, TURN_MS);
    },
    [page, numPages, atFit, boxW, slideDistance, goTo, snapBack]
  );
  const nextPage = useCallback(() => turn(1), [turn]);
  const prevPage = useCallback(() => turn(-1), [turn]);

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
  // "pending" = finger down, direction not decided yet; "scroll" = vertical,
  // left to the browser; "swipe" = horizontal, the page follows the finger.
  const gesture = useRef<{
    mode: "none" | "pending" | "scroll" | "swipe" | "pinch";
    startX: number;
    startY: number;
    startT: number;
    dx: number;
    startDist: number;
    midX: number;
    midY: number;
    ratio: number;
    lastTap: number;
  }>({ mode: "none", startX: 0, startY: 0, startT: 0, dx: 0, startDist: 0, midX: 0, midY: 0, ratio: 1, lastTap: 0 });

  const lastTouchAt = useRef(0);
  const tapTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(tapTimer.current), []);

  const onTouchStart = (e: React.TouchEvent) => {
    lastTouchAt.current = Date.now();
    // While cropping, one finger belongs to the crop box (or scrolls the
    // page outside it); only a two-finger pinch is ours.
    if (turningRef.current || (clipMode && e.touches.length !== 2)) return;
    const g = gesture.current;
    if (e.touches.length === 2) {
      if (g.mode === "swipe") snapBack();
      window.clearTimeout(tapTimer.current);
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
        // Double tap: zoom in on that spot (hiding the bars), or back to fit.
        window.clearTimeout(tapTimer.current);
        g.lastTap = 0;
        g.mode = "none";
        const zoomIn = zoom === 1;
        zoomTo(zoomIn ? 2.2 : 1, { x: t.clientX, y: t.clientY });
        setChrome(!zoomIn);
        return;
      }
      g.mode = "pending";
      g.startX = t.clientX;
      g.startY = t.clientY;
      g.startT = now;
      g.dx = 0;
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const g = gesture.current;
    if (g.mode === "pinch") {
      if (e.touches.length !== 2) return;
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      g.ratio = Math.min(Math.max(dist / g.startDist, MIN_ZOOM / zoom), MAX_ZOOM / zoom);
      if (pageBoxRef.current) pageBoxRef.current.style.transform = `scale(${g.ratio})`;
      return;
    }
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - g.startX;
    const dy = t.clientY - g.startY;

    if (g.mode === "pending") {
      if (atFit && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        g.mode = "swipe";
        if (sliderRef.current) sliderRef.current.style.transition = "none";
      } else if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
        g.mode = "scroll";
      }
    }
    if (g.mode === "swipe") {
      // Rubber-band at the first and last page.
      const atEdge = (dx > 0 && page <= 1) || (dx < 0 && page >= (numPages || 1));
      g.dx = atEdge ? dx * 0.3 : dx;
      if (sliderRef.current) sliderRef.current.style.transform = `translateX(${g.dx}px)`;
    }
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const g = gesture.current;
    if (g.mode === "pinch") {
      if (e.touches.length > 0) return;
      if (pageBoxRef.current) pageBoxRef.current.style.transform = "";
      const target = clampZoom(zoom * g.ratio);
      zoomTo(target, { x: g.midX, y: g.midY });
      setChrome(target === 1);
      g.mode = "none";
      return;
    }
    if (g.mode === "swipe") {
      const velocity = g.dx / Math.max(1, Date.now() - g.startT); // px per ms
      const far = Math.abs(g.dx) > slideDistance * 0.22;
      const flick = Math.abs(velocity) > 0.35 && Math.abs(g.dx) > 30;
      if (far || flick) turn(g.dx < 0 ? 1 : -1);
      else snapBack();
    } else if (g.mode === "pending") {
      // A plain tap: show/hide the bars – after the double-tap window.
      g.lastTap = Date.now();
      window.clearTimeout(tapTimer.current);
      tapTimer.current = window.setTimeout(() => setChrome((c) => !c), 280);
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
  /** Opens the crop box, centred on the part of the page currently on screen. */
  const startClip = () => {
    preloadClippingLogo();
    setResumePage(null);
    let rect: CropRect = { x: 0.15, y: 0.1, w: 0.7, h: 0.4 };
    const box = pageBoxRef.current?.getBoundingClientRect();
    const vp = viewportRef.current?.getBoundingClientRect();
    if (box && vp && box.width > 0 && box.height > 0) {
      // Visible part of the page, leaving room for the bars and the hint.
      const left = Math.max(box.left, vp.left);
      const right = Math.min(box.right, vp.right);
      const top = Math.max(box.top, vp.top + 72);
      const bottom = Math.min(box.bottom, vp.bottom - 150);
      if (right - left > 100 && bottom - top > 100) {
        const side = Math.min(right - left, bottom - top) * 0.72;
        const cx = (left + right) / 2;
        const cy = (top + bottom) / 2;
        rect = {
          x: (cx - side / 2 - box.left) / box.width,
          y: (cy - side / 2 - box.top) / box.height,
          w: side / box.width,
          h: side / box.height,
        };
      }
    }
    cropRectRef.current = rect;
    setCropInit({ key: Date.now(), rect });
    setClipMode(true);
  };

  const selectWholePage = () => {
    const rect = { x: 0, y: 0, w: 1, h: 1 };
    cropRectRef.current = rect;
    setCropInit({ key: Date.now(), rect });
  };

  const confirmClip = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const c = cropRectRef.current;
    setClipMode(false);
    makeClipping(
      canvas,
      { x: c.x * r.width, y: c.y * r.height, w: c.w * r.width, h: c.h * r.height },
      { dateLabel, site: window.location.host, footer: t("clipFooter") }
    )
      .then(setClipImage)
      .catch((err) => console.error("Clipping failed", err));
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

  const coverAspect = pageSize ? `${pageSize.w} / ${pageSize.h}` : "700 / 1024";
  // Bars always show while something needs them.
  const showChrome = chrome || clipMode || pagesOpen || error || !doc;

  // ------------------------------------------------------------------- view
  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex h-dvh flex-col bg-reader text-white select-none"
    >
      {/* Top bar (overlays the page; slides away in reading mode) */}
      <header
        className={`absolute inset-x-0 top-0 z-20 border-b border-white/10 bg-brand-900/90 pt-[env(safe-area-inset-top)] backdrop-blur-md transition-transform duration-300 ease-out ${
          showChrome ? "" : "-translate-y-full"
        }`}
        aria-hidden={!showChrome}
      >
       <div className="flex h-14 items-center gap-2 px-2 sm:px-4">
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
       </div>
      </header>

      {/* Loading bar */}
      {progress !== null && (
        <div
          className="absolute inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-30 h-1 bg-white/10"
          role="progressbar"
          aria-label={t("loading")}
        >
          <div
            className={`h-full bg-accent transition-[width] duration-200 ${progress === 0 ? "w-1/3 animate-loading" : ""}`}
            style={progress > 0 ? { width: `${Math.max(progress * 100, 8)}%` } : undefined}
          />
        </div>
      )}

      {/* Page viewport */}
      <div
        ref={viewportRef}
        className={`absolute inset-0 overflow-y-auto overscroll-contain ${!atFit && !clipMode ? "cursor-grab active:cursor-grabbing" : ""}`}
        style={{
          // At fit width we handle sideways drags (page turns) ourselves, and
          // the off-screen neighbour pages must not add a horizontal scroll.
          overflowX: atFit ? "hidden" : "auto",
          touchAction: atFit && !clipMode ? "pan-y" : "pan-x pan-y",
        }}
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
          zoomTo(zoom === 1 ? 2 : 1, { x: e.clientX, y: e.clientY });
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
          <div className="flex min-h-full min-w-fit items-start justify-center px-2 pb-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] pt-[calc(3.5rem+env(safe-area-inset-top)+0.75rem)] sm:px-6 sm:pb-[calc(4rem+env(safe-area-inset-bottom)+1.5rem)] sm:pt-[calc(3.5rem+env(safe-area-inset-top)+1.5rem)]">
           <div ref={sliderRef} className="relative shrink-0 will-change-transform">
            {/* Neighbour pages, just off-screen, revealed while swiping */}
            {atFit && boxW > 0 && page > 1 && (
              <canvas
                ref={prevCanvasRef}
                aria-hidden
                className="pointer-events-none absolute top-0 bg-white shadow-[0_8px_40px_rgba(0,0,0,.45)]"
                style={{ left: -slideDistance, width: boxW, height: boxH }}
              />
            )}
            {atFit && boxW > 0 && page < numPages && (
              <canvas
                ref={nextCanvasRef}
                aria-hidden
                className="pointer-events-none absolute top-0 bg-white shadow-[0_8px_40px_rgba(0,0,0,.45)]"
                style={{ left: slideDistance, width: boxW, height: boxH }}
              />
            )}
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

              {clipMode && cropInit && (
                <CropOverlay key={cropInit.key} initial={cropInit.rect} rectRef={cropRectRef} />
              )}
            </div>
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
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-30 flex flex-col items-center gap-2 px-4">
        {clipMode && (
          <div className="flex items-center gap-2 rounded-full bg-black/75 px-4 py-2 text-center font-telugu text-sm shadow-lg backdrop-blur">
            <Scissors className="size-4 shrink-0 text-accent" />
            {t("clipHint")}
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

      {/* Page counter while the bars are hidden */}
      {numPages > 0 && (
        <div
          className={`pointer-events-none absolute bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-1/2 z-20 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold tabular-nums text-white/90 backdrop-blur transition-opacity duration-300 ${
            showChrome ? "opacity-0" : "opacity-100"
          }`}
          aria-hidden
        >
          {page} / {numPages}
        </div>
      )}

      {/* Bottom bar (overlays the page; slides away in reading mode) */}
      <nav
        className={`absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-brand-900/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-transform duration-300 ease-out ${
          showChrome ? "" : "translate-y-full"
        }`}
        aria-hidden={!showChrome}
      >
       {clipMode ? (
        <div className="mx-auto flex h-16 max-w-xl items-center gap-2 px-2">
          <button
            onClick={() => setClipMode(false)}
            className="flex h-12 flex-col items-center justify-center rounded-xl px-3 font-telugu text-[11px] leading-none hover:bg-white/10"
          >
            <X className="mb-1 size-5" />
            {t("cancel")}
          </button>
          <button
            onClick={selectWholePage}
            className="flex h-12 flex-col items-center justify-center rounded-xl px-3 font-telugu text-[11px] leading-none hover:bg-white/10"
          >
            <Maximize2 className="mb-1 size-5" />
            {t("wholePage")}
          </button>
          <button
            onClick={confirmClip}
            disabled={!rendered}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-accent font-telugu text-base font-bold shadow-lg hover:bg-accent-dark active:scale-[.98] disabled:opacity-40"
          >
            <Scissors className="size-5" />
            {t("cropShare")}
          </button>
        </div>
       ) : (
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
            disabled={atFit}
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
            onClick={startClip}
            disabled={!rendered}
            className="flex h-12 flex-col items-center justify-center rounded-xl px-3 font-telugu text-[11px] leading-none hover:bg-white/10 disabled:opacity-30"
          >
            <Scissors className="mb-1 size-5" />
            {t("clip")}
          </button>
        </div>
       )}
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
