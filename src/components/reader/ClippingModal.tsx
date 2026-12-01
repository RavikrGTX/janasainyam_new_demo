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

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" />
    </svg>
  );
}

const isTouchDevice = () => window.matchMedia("(pointer: coarse)").matches;
const isAndroid = () => /Android/i.test(navigator.userAgent);

function openPopup(url: string) {
  window.open(url, "_blank", "noopener,noreferrer,width=640,height=560");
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

  // A short note under the buttons explaining what just happened.
  const [note, setNote] = useState<"notePasteImage" | "noteInstagramSaved" | "noteInstagramOpening" | null>(null);
  const flashNote = (key: NonNullable<typeof note>) => {
    setNote(key);
    window.setTimeout(() => setNote((n) => (n === key ? null : n)), 5000);
  };

  /** Puts the clip on the clipboard so it can be pasted into a post (desktop). */
  const copyImageQuietly = async (): Promise<boolean> => {
    try {
      const blob = await (await fetch(imageUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return true;
    } catch {
      return false;
    }
  };

  // Instagram has no web share link, and a website can't aim the phone's share
  // sheet at one app (Android lists WhatsApp etc. first). So on Android we save
  // the clip and open the Instagram app, where it's the newest gallery photo.
  // iPhone downloads don't reach Photos, so there the share sheet (which shows
  // Instagram's Feed/Stories targets) is the best route. Computers: save it.
  const shareInstagram = async () => {
    if (isAndroid()) {
      download();
      flashNote("noteInstagramOpening");
      window.setTimeout(() => {
        window.location.href =
          "intent://instagram.com/#Intent;package=com.instagram.android;scheme=https;" +
          `S.browser_fallback_url=${encodeURIComponent("https://www.instagram.com/")};end`;
      }, 700);
      return;
    }
    try {
      const file = await toFile(imageUrl);
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
    }
    download();
    flashNote("noteInstagramSaved");
  };

  // X and Facebook links can't carry an image; on a computer the clip is
  // copied first so it can be pasted straight into the post.
  const shareX = async () => {
    const copied = !isTouchDevice() && (await copyImageQuietly());
    const text = `📰 ${caption}`;
    openPopup(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(window.location.href)}`
    );
    if (copied) flashNote("notePasteImage");
  };

  const shareFacebook = async () => {
    const copied = !isTouchDevice() && (await copyImageQuietly());
    openPopup(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`);
    if (copied) flashNote("notePasteImage");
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
              onClick={shareInstagram}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[linear-gradient(45deg,#f09433,#e6683c_25%,#dc2743_50%,#cc2366_75%,#bc1888)] text-sm font-semibold text-white shadow-sm hover:brightness-110 active:brightness-95"
              aria-label={t("shareOn", { app: "Instagram" })}
            >
              <InstagramIcon className="size-5" />
              <span className="hidden min-[400px]:inline">Instagram</span>
            </button>
            <button
              onClick={shareX}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-black text-sm font-semibold text-white shadow-sm hover:bg-neutral-800"
              aria-label={t("shareOn", { app: "X (Twitter)" })}
            >
              <XIcon className="size-4" />
              <span className="hidden min-[400px]:inline">X</span>
            </button>
            <button
              onClick={shareFacebook}
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#1877F2] text-sm font-semibold text-white shadow-sm hover:bg-[#166fe0]"
              aria-label={t("shareOn", { app: "Facebook" })}
            >
              <FacebookIcon className="size-5" />
              <span className="hidden min-[400px]:inline">Facebook</span>
            </button>
          </div>
          {note && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center font-telugu text-sm text-emerald-800" role="status">
              {t(note)}
            </p>
          )}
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
