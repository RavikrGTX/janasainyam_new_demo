import Link from "next/link";
import { T } from "@/lib/language";
import type { TranslationKey } from "@/lib/i18n";

export type Section = "epaper" | "articles" | "videos";

const SECTIONS: { value: Section; label: TranslationKey; href: string }[] = [
  { value: "epaper", label: "epaper", href: "/" },
  { value: "articles", label: "articles", href: "/articles" },
  { value: "videos", label: "videos", href: "/videos" },
];

/**
 * Switch between the e-paper, news articles and videos, styled like the
 * language toggle. Phones use the bottom MobileNav instead (no room here).
 */
export default function SectionToggle({ active }: { active: Section }) {
  return (
    <nav aria-label="E-Paper / Articles / Videos" className="hidden select-none items-center rounded-full bg-brand-900 p-1 shadow-sm sm:inline-flex">
      {SECTIONS.map(({ value, label, href }) => {
        const on = value === active;
        return (
          <Link
            key={value}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex h-9 items-center rounded-full px-3 font-telugu text-sm font-semibold transition-colors sm:px-4 ${
              on ? "bg-white text-brand-900 shadow-sm" : "text-blue-100 hover:text-white"
            }`}
          >
            <T k={label} />
          </Link>
        );
      })}
    </nav>
  );
}
