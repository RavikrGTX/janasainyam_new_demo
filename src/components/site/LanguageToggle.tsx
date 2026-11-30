"use client";

import { useLang } from "@/lib/language";
import type { Lang } from "@/lib/dates";

interface LanguageToggleProps {
  className?: string;
  /** "dark" sits on the navy reader bar, "light" on white backgrounds. */
  variant?: "dark" | "light";
  /** Show "తె / EN" on small screens instead of full names. */
  compact?: boolean;
}

const OPTIONS: { value: Lang; full: string; short: string }[] = [
  { value: "te", full: "తెలుగు", short: "తె" },
  { value: "en", full: "English", short: "EN" },
];

/** Same two-button switch as the admin portal. */
export default function LanguageToggle({ className = "", variant = "light", compact = false }: LanguageToggleProps) {
  const { lang, setLang, t } = useLang();
  const dark = variant === "dark";

  return (
    <div
      role="radiogroup"
      aria-label={t("language")}
      className={`inline-flex select-none items-center rounded-lg p-0.5 ${
        dark ? "bg-white/10" : "bg-slate-100 ring-1 ring-slate-200"
      } ${className}`}
    >
      {OPTIONS.map((opt) => {
        const active = lang === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            lang={opt.value}
            onClick={() => setLang(opt.value)}
            className={`h-9 rounded-md px-2.5 text-xs font-bold transition-all ${
              opt.value === "te" ? "font-telugu" : ""
            } ${
              active
                ? "bg-white text-brand-900 shadow-sm"
                : dark
                  ? "text-blue-100 hover:text-white"
                  : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {compact ? (
              <>
                <span className="sm:hidden">{opt.short}</span>
                <span className="hidden sm:inline">{opt.full}</span>
              </>
            ) : (
              opt.full
            )}
          </button>
        );
      })}
    </div>
  );
}
