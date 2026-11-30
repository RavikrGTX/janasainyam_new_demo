import Image from "next/image";
import Link from "next/link";
import { T } from "@/lib/language";
import TodayDate from "./TodayDate";
import LanguageToggle from "./LanguageToggle";
import SectionToggle, { type Section } from "./SectionToggle";

/** `section` highlights E-Paper, Articles or Videos in the header switch. */
export default function SiteHeader({ section = "epaper" }: { section?: Section }) {
  return (
    <header className="sticky top-0 z-30 border-b border-paper-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="h-1 bg-gradient-to-r from-brand-900 via-brand-900 to-accent" />
      <div className="container-page flex h-16 items-center justify-between gap-2 sm:h-20 sm:gap-3">
        <Link href="/" className="flex shrink-0 items-center gap-3">
          <Image
            src="/images/logo.jpg"
            alt="జనసైన్యం – Janasainyam"
            width={691}
            height={300}
            priority
            className="h-10 w-auto sm:h-14"
          />
          <span className="hidden border-l border-paper-line pl-3 font-telugu text-xs leading-snug text-slate-500 md:block">
            <T k="tagline" />
            <br />
            <T k="teluguDaily" />
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <p className="hidden font-telugu text-sm text-slate-600 lg:block">
            <TodayDate />
          </p>
          <LanguageToggle compact />
          <SectionToggle active={section} />
        </div>
      </div>
    </header>
  );
}
