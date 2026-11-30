"use client";

import { LocalDate } from "@/lib/language";
import { useToday } from "@/lib/use-today";

export default function TodayDate() {
  const today = useToday();
  if (!today) return <span className="invisible">—</span>;
  return <LocalDate date={today} format="full" />;
}
