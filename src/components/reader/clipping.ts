// Builds a shareable PNG of a selected area of the rendered page, framed with
// the paper's name and date so it is recognisable when forwarded on WhatsApp.

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function cssFont(variable: string, fallback: string): string {
  const family = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return family ? `${family}, ${fallback}` : fallback;
}

export function makeClipping(
  canvas: HTMLCanvasElement,
  area: Rect,
  info: { dateLabel: string; site: string; footer: string }
): string {
  const box = canvas.getBoundingClientRect();
  const sx = canvas.width / box.width;
  const sy = canvas.height / box.height;
  const src = {
    x: Math.floor(area.x * sx),
    y: Math.floor(area.y * sy),
    w: Math.floor(area.w * sx),
    h: Math.floor(area.h * sy),
  };

  // Keep text legible on small clips; never narrower than 560px.
  const width = Math.max(src.w, 560);
  const unit = width / 560;
  const header = Math.round(52 * unit);
  const footer = Math.round(34 * unit);

  const out = document.createElement("canvas");
  out.width = width;
  out.height = header + src.h + footer;
  const ctx = out.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);

  // Header band
  ctx.fillStyle = "#0f2b5c";
  ctx.fillRect(0, 0, width, header);
  ctx.fillStyle = "#c9182b";
  ctx.fillRect(0, header - Math.round(4 * unit), width, Math.round(4 * unit));

  const serif = cssFont("--font-telugu-serif", "serif");
  const sans = cssFont("--font-telugu-sans", "sans-serif");
  const pad = Math.round(16 * unit);
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.round(22 * unit)}px ${serif}`;
  ctx.textAlign = "left";
  ctx.fillText("జనసైన్యం", pad, header / 2);
  ctx.fillStyle = "#dbe6f7";
  ctx.font = `500 ${Math.round(13 * unit)}px ${sans}`;
  ctx.textAlign = "right";
  ctx.fillText(info.dateLabel, width - pad, header / 2);

  // The clipping itself, centred if narrower than the frame
  ctx.drawImage(canvas, src.x, src.y, src.w, src.h, Math.floor((width - src.w) / 2), header, src.w, src.h);

  // Footer
  const fy = header + src.h;
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, fy, width, footer);
  ctx.fillStyle = "#475569";
  ctx.font = `500 ${Math.round(12 * unit)}px ${sans}`;
  ctx.textAlign = "left";
  ctx.fillText(info.footer, pad, fy + footer / 2);
  ctx.textAlign = "right";
  ctx.fillText(info.site, width - pad, fy + footer / 2);

  return out.toDataURL("image/png");
}
