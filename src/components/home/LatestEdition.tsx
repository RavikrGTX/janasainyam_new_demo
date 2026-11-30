import Link from "next/link";
import { BookOpen, Download } from "lucide-react";
import type { Edition } from "@/lib/editions";
import { LocalDate, T } from "@/lib/language";
import ShareButton from "@/components/site/ShareButton";
import EditionBadge from "./EditionBadge";
import CoverLink from "./CoverLink";

export default function LatestEdition({ edition }: { edition: Edition }) {
  const href = `/epaper/${edition.slug}`;

  return (
    <section className="container-page overflow-x-clip pt-6 sm:pt-10" aria-labelledby="latest-heading">
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,420px)_1fr] md:gap-12">
        <CoverLink href={href} date={edition.date} coverUrl={edition.coverUrl} />

        {/* Details */}
        <div className="text-center md:text-left">
          <EditionBadge date={edition.date} />
          <h1 id="latest-heading" className="mt-3 font-telugu-serif text-3xl font-bold text-brand-900 sm:text-5xl">
            <LocalDate date={edition.date} />
          </h1>
          <p className="mt-1 font-telugu text-lg text-slate-600">
            <LocalDate date={edition.date} format="weekday" />
            {edition.region ? ` · ${edition.region}` : ""}
          </p>

          <p className="mx-auto mt-4 max-w-md font-telugu text-base leading-relaxed text-slate-700 md:mx-0">
            <T k="heroBlurb" />
          </p>

          <div className="mx-auto mt-6 flex max-w-md flex-col gap-3 md:mx-0">
            <Link
              href={href}
              prefetch
              className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand-900 px-8 font-telugu text-lg font-bold text-white shadow-md transition hover:bg-brand-800 active:scale-[.99]"
            >
              <BookOpen className="size-5 text-amber-300" />
              <T k="readPaper" />
            </Link>
            <div className="grid grid-cols-2 gap-3">
              <ShareButton
                variant="whatsapp"
                path={href}
                textKey="paperShareText"
                date={edition.date}
                labelKey="whatsapp"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] font-telugu font-semibold text-white hover:bg-[#1fb857]"
              />
              <a
                href={edition.pdfUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-paper-line bg-white font-telugu font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Download className="size-5" />
                PDF
              </a>
            </div>
            {(edition.pageCount || edition.fileSizeMb) && (
              <p className="font-telugu text-sm text-slate-500">
                {edition.pageCount ? <T k="pagesCount" vars={{ n: edition.pageCount }} /> : null}
                {edition.pageCount && edition.fileSizeMb ? " · " : ""}
                {edition.fileSizeMb ? `PDF ${edition.fileSizeMb}` : ""}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
