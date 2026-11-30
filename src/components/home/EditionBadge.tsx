"use client";

import { daysAgo } from "@/lib/dates";
import { LocalDate, useLang } from "@/lib/language";
import { useToday } from "@/lib/use-today";

/** "Today's paper" when the edition is today's, otherwise "Latest paper". */
export default function EditionBadge({ date }: { date: string }) {
  const today = useToday();
  const { t } = useLang();
  const isToday = today !== null && daysAgo(date, today) === 0;
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-accent/10 px-3 py-1 font-telugu text-sm font-semibold text-accent">
      <span className="relative flex size-2">
        {isToday && <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />}
        <span className="relative inline-flex size-2 rounded-full bg-accent" />
      </span>
      {isToday ? t("todaysPaper") : t("latestPaper")}
    </span>
  );
}

/** "Today" / "Yesterday" / "2 days ago", or the weekday for older papers. */
export function DayLabel({ date }: { date: string }) {
  const today = useToday();
  const { t } = useLang();
  const diff = today ? daysAgo(date, today) : -1;
  if (diff === 0) return <>{t("today")}</>;
  if (diff === 1) return <>{t("yesterday")}</>;
  if (diff === 2) return <>{t("dayBefore")}</>;
  return <LocalDate date={date} format="weekday" />;
}
