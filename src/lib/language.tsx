"use client";

// Reader's language choice (Telugu / English), remembered in localStorage
// under the same key as the admin portal. Kept in the browser rather than a
// cookie so pages stay cached and fast; the server always renders Telugu and
// the page switches right after load if the reader picked English.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import type { Lang } from "./dates";
import { formatDate, formatFullDate, formatMonth, formatWeekday } from "./dates";
import { t as translate, type TranslationKey, type Vars } from "./i18n";

const STORAGE_KEY = "janasainyam_lang";
const CHANGE_EVENT = "janasainyam-lang-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readLang(): Lang {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "te";
  } catch {
    return "te";
  }
}

export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // storage blocked – still switch for this page view below
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, readLang, () => "te" as Lang);
  const t = useCallback((key: TranslationKey, vars?: Vars) => translate(key, lang, vars), [lang]);
  return { lang, setLang, t };
}

/** Translated text, usable inside server components. */
export function T({ k, vars }: { k: TranslationKey; vars?: Vars }) {
  const { t } = useLang();
  return <>{t(k, vars)}</>;
}

/** An edition date in the reader's language. */
export function LocalDate({
  date,
  format = "date",
}: {
  date: string;
  format?: "date" | "weekday" | "full" | "month";
}) {
  const { lang } = useLang();
  if (format === "weekday") return <>{formatWeekday(date, lang)}</>;
  if (format === "full") return <>{formatFullDate(date, lang)}</>;
  if (format === "month") return <>{formatMonth(date, lang)}</>;
  return <>{formatDate(date, lang)}</>;
}

/** Keeps <html lang> in step with the choice (screen readers, fonts). */
export function HtmlLang() {
  const { lang } = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
