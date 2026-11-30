"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { useLang } from "@/lib/language";

interface DateJumpProps {
  dates: { date: string; slug: string }[];
}

/** Pick a date and open that day's paper (or say it isn't available). */
export default function DateJump({ dates }: DateJumpProps) {
  const router = useRouter();
  const { t, lang } = useLang();
  const [missing, setMissing] = useState<string | null>(null);
  const sorted = dates.map((d) => d.date).sort();

  return (
    <div className="flex flex-col items-end gap-1">
      <label className="relative inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-paper-line bg-white px-4 font-telugu text-sm font-semibold text-brand-900 shadow-sm hover:border-brand-900">
        <CalendarDays className="size-4" />
        {t("pickDate")}
        <input
          type="date"
          min={sorted[0]}
          max={sorted[sorted.length - 1]}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label={t("pickDate")}
          onChange={(e) => {
            const value = e.target.value;
            if (!value) return;
            const match = dates.find((d) => d.date === value);
            if (match) router.push(`/epaper/${match.slug}`);
            else setMissing(value);
          }}
          onClick={(e) => e.currentTarget.showPicker?.()}
        />
      </label>
      {missing && (
        <p className="font-telugu text-xs text-accent" role="status">
          {t("dateMissing", { date: formatDate(missing, lang) })}
        </p>
      )}
    </div>
  );
}
