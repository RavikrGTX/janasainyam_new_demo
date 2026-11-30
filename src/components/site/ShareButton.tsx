"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useLang } from "@/lib/language";
import { formatFullDate } from "@/lib/dates";
import type { TranslationKey } from "@/lib/i18n";

interface ShareButtonProps {
  /** Path to share, e.g. "/epaper/2026-10-30". Defaults to the current page. */
  path?: string;
  /** Share text, or a dictionary key (with {date} filled from `date`). */
  text?: string;
  textKey?: TranslationKey;
  date?: string;
  className?: string;
  label?: string;
  labelKey?: TranslationKey;
  variant?: "whatsapp" | "plain";
}

function WhatsAppGlyph() {
  return (
    <svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.91-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41" />
    </svg>
  );
}

/**
 * Shares a link. On phones it opens the system share sheet; on desktop it
 * opens WhatsApp (the WhatsApp variant) or copies the link (the plain one).
 */
export default function ShareButton({
  path,
  text: rawText,
  textKey,
  date,
  className,
  label: rawLabel,
  labelKey,
  variant = "plain",
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const { t, lang } = useLang();
  const text = textKey ? t(textKey, { date: date ? formatFullDate(date, lang) : "" }) : (rawText ?? "");
  const label = labelKey ? t(labelKey) : rawLabel;

  const onClick = async () => {
    const url = path ? new URL(path, window.location.origin).toString() : window.location.href;
    const coarse = window.matchMedia("(pointer: coarse)").matches;

    if (variant === "whatsapp") {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(`📰 ${text}\n${url}`)}`, "_blank");
      return;
    }
    if (navigator.share && coarse) {
      await navigator.share({ title: t("brand"), text, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t("copyThisLink"), url);
    }
  };

  return (
    <button type="button" onClick={onClick} className={className}>
      {variant === "whatsapp" ? (
        <WhatsAppGlyph />
      ) : copied ? (
        <Check className="size-5 text-emerald-600" />
      ) : (
        <Share2 className="size-5" />
      )}
      {label && <span>{copied ? t("linkCopied") : label}</span>}
    </button>
  );
}
