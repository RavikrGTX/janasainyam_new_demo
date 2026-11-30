"use client";

import { useRef, useState } from "react";

/** Crop area as fractions (0–1) of the page, so zooming doesn't move it. */
export interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Edges = { l?: boolean; r?: boolean; t?: boolean; b?: boolean };

interface CropOverlayProps {
  initial: CropRect;
  /** Always holds the current rectangle, read when the user confirms. */
  rectRef: React.RefObject<CropRect>;
}

const MIN_PX = 56; // smallest crop side, in screen pixels

const HANDLES: { edges: Edges; className: string; cursor: string; corner: boolean }[] = [
  { edges: { l: true, t: true }, className: "left-0 top-0", cursor: "nwse-resize", corner: true },
  { edges: { r: true, t: true }, className: "left-full top-0", cursor: "nesw-resize", corner: true },
  { edges: { l: true, b: true }, className: "left-0 top-full", cursor: "nesw-resize", corner: true },
  { edges: { r: true, b: true }, className: "left-full top-full", cursor: "nwse-resize", corner: true },
  { edges: { t: true }, className: "left-1/2 top-0", cursor: "ns-resize", corner: false },
  { edges: { b: true }, className: "left-1/2 top-full", cursor: "ns-resize", corner: false },
  { edges: { l: true }, className: "left-0 top-1/2", cursor: "ew-resize", corner: false },
  { edges: { r: true }, className: "left-full top-1/2", cursor: "ew-resize", corner: false },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Movable, resizable crop box laid over the page. */
export default function CropOverlay({ initial, rectRef }: CropOverlayProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<CropRect>(initial);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ id: number; edges: Edges | "move"; px: number; py: number; start: CropRect } | null>(null);

  const update = (next: CropRect) => {
    rectRef.current = next;
    setRect(next);
  };

  // data-grip on the element: "move" or edge letters, e.g. "lt" = left + top.
  const begin = (e: React.PointerEvent<HTMLElement>) => {
    if (drag.current || !e.isPrimary) return;
    const grip = e.currentTarget.dataset.grip ?? "move";
    const edges: Edges | "move" =
      grip === "move"
        ? "move"
        : { l: grip.includes("l"), r: grip.includes("r"), t: grip.includes("t"), b: grip.includes("b") };
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, edges, px: e.clientX, py: e.clientY, start: rect };
    setDragging(true);
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    const box = rootRef.current?.getBoundingClientRect();
    if (!d || d.id !== e.pointerId || !box) return;
    const dx = (e.clientX - d.px) / box.width;
    const dy = (e.clientY - d.py) / box.height;
    const s = d.start;

    if (d.edges === "move") {
      update({ ...s, x: clamp(s.x + dx, 0, 1 - s.w), y: clamp(s.y + dy, 0, 1 - s.h) });
      return;
    }
    const minW = Math.min(MIN_PX / box.width, 1);
    const minH = Math.min(MIN_PX / box.height, 1);
    let l = s.x;
    let t = s.y;
    let r = s.x + s.w;
    let b = s.y + s.h;
    if (d.edges.l) l = clamp(l + dx, 0, r - minW);
    if (d.edges.r) r = clamp(r + dx, l + minW, 1);
    if (d.edges.t) t = clamp(t + dy, 0, b - minH);
    if (d.edges.b) b = clamp(b + dy, t + minH, 1);
    update({ x: l, y: t, w: r - l, h: b - t });
  };

  const end = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
  };

  const pct = (v: number) => `${v * 100}%`;

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <div
        className="pointer-events-auto absolute cursor-move touch-none outline-2 outline-white shadow-[0_0_0_9999px_rgba(8,23,51,.62)]"
        style={{ left: pct(rect.x), top: pct(rect.y), width: pct(rect.w), height: pct(rect.h) }}
        data-grip="move"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {/* Rule-of-thirds guides while adjusting */}
        <div className={`pointer-events-none absolute inset-0 transition-opacity duration-150 ${dragging ? "opacity-100" : "opacity-0"}`}>
          <div className="absolute inset-y-0 left-1/3 w-px bg-white/60" />
          <div className="absolute inset-y-0 left-2/3 w-px bg-white/60" />
          <div className="absolute inset-x-0 top-1/3 h-px bg-white/60" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-white/60" />
        </div>
      </div>

      {/* Handles: big invisible touch targets around small visible grips */}
      <div
        className="pointer-events-none absolute"
        style={{ left: pct(rect.x), top: pct(rect.y), width: pct(rect.w), height: pct(rect.h) }}
      >
        {HANDLES.map(({ edges, className, cursor, corner }, i) => (
          <div
            key={i}
            className={`pointer-events-auto absolute grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center ${className}`}
            style={{ cursor }}
            data-grip={`${edges.l ? "l" : ""}${edges.r ? "r" : ""}${edges.t ? "t" : ""}${edges.b ? "b" : ""}`}
            onPointerDown={begin}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
          >
            {corner ? (
              <span
                className="block size-5 border-white"
                style={{
                  borderTopWidth: edges.t ? 4 : 0,
                  borderBottomWidth: edges.b ? 4 : 0,
                  borderLeftWidth: edges.l ? 4 : 0,
                  borderRightWidth: edges.r ? 4 : 0,
                  transform: `translate(${edges.l ? 8 : -8}px, ${edges.t ? 8 : -8}px)`,
                  filter: "drop-shadow(0 1px 2px rgba(0,0,0,.5))",
                }}
              />
            ) : (
              <span
                className={`block rounded-full bg-white shadow ${edges.t || edges.b ? "h-1.5 w-7" : "h-7 w-1.5"}`}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
