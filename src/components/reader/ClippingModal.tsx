"use client";

import { useState } from "react";
import { Check, Copy, Download, Share2, X } from "lucide-react";
import { useLang } from "@/lib/language";

interface ClippingModalProps {
  imageUrl: string;
  dateLabel: string;
  page: number;
  onClose: () => void;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.2 8.2 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.39-4.19-1.15l-.3-.17-3.12.82.83-3.04-.2-.32a8.19 8.19 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24" />
      <path d="M8.53 7.33c-.16 0-.43.06-.66.31-.22.25-.87.85-.87 2.07s.89 2.4 1.01 2.56c.12.17 1.75 2.67 4.24 3.73.59.27 1.05.42 1.41.53.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.07-.1-.23-.16-.48-.27-.25-.14-1.47-.74-1.69-.82-.23-.08-.39-.12-.56.12-.16.25-.64.81-.78.97-.15.17-.29.19-.53.07-.26-.13-1.06-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.12-.24-.01-.39.11-.5.11-.11.27-.29.37-.44.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.11-.56-1.35-.77-1.84-.2-.48-.4-.42-.56-.43h-.48z" />
    </svg>
  );
}

async function toFile(dataUrl: string): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], `janasainyam-clip-${Date.now()}.png`, { type: "image/png" });
}

export default function ClippingModal({ imageUrl, dateLabel, page, onClose }: ClippingModalProps) {
  const [copied, setCopied] = useState(false);
  const { t } = useLang();
  const caption = t("clipCaption", { date: dateLabel, n: page });

  const download = () => {
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `janasainyam-clip-${Date.now()}.png`;
    a.click();
  };

  // Shares the picture itself where the phone allows it (WhatsApp, Telegram…),
  // otherwise shares the page link.
  const shareImage = async () => {
    try {
      const file = await toFile(imageUrl);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${caption}\n${window.location.href}` });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    }
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(`📰 ${caption}\n${window.location.href}`)}`,
      "_blank"
    );
  };

  const copyImage = async () => {
    try {
      const blob = await (await fetch(imageUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    } catch {
      await navigator.clipboard?.writeText(window.location.href).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t("clipping")}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white text-slate-900 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between px-5 py-4">
          <h2 className="font-telugu text-lg font-bold">{t("clipReady")}</h2>
          <button
            onClick={onClose}
            className="grid size-11 place-items-center rounded-full bg-slate-100 hover:bg-slate-200"
            aria-label={t("close")}
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-paper px-4 py-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageUrl} alt={t("clipAlt")} className="max-h-[50dvh] max-w-full rounded shadow-md" />
        </div>

        <div className="space-y-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            onClick={shareImage}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] font-telugu text-base font-bold text-white shadow-sm hover:bg-[#1fb857] active:bg-[#1da850]"
          >
            <WhatsAppIcon className="size-6" />
            {t("sendWhatsapp")}
          </button>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={download}
              className="flex h-12 flex-col items-center justify-center rounded-xl bg-slate-100 font-telugu text-xs font-semibold hover:bg-slate-200"
            >
              <Download className="mb-0.5 size-4" /> {t("save")}
            </button>
            <button
              onClick={copyImage}
              className="flex h-12 flex-col items-center justify-center rounded-xl bg-slate-100 font-telugu text-xs font-semibold hover:bg-slate-200"
            >
              {copied ? <Check className="mb-0.5 size-4 text-emerald-600" /> : <Copy className="mb-0.5 size-4" />}
              {copied ? t("copied") : t("copy")}
            </button>
            <button
              onClick={async () => {
                if (navigator.share) {
                  await navigator.share({ text: caption, url: window.location.href }).catch(() => {});
                } else {
                  await navigator.clipboard?.writeText(window.location.href).catch(() => {});
                  setCopied(true);
                }
              }}
              className="flex h-12 flex-col items-center justify-center rounded-xl bg-slate-100 font-telugu text-xs font-semibold hover:bg-slate-200"
            >
              <Share2 className="mb-0.5 size-4" /> {t("shareLink")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
