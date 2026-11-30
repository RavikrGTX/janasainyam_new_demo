import Image from "next/image";
import Link from "next/link";
import { FileText } from "lucide-react";
import type { Edition } from "@/lib/editions";
import { formatDate } from "@/lib/dates";
import { LocalDate, T } from "@/lib/language";
import { DayLabel } from "./EditionBadge";
import DateJump from "./DateJump";

/** Older editions, grouped by month, with a date picker to jump to a day. */
export default function EditionArchive({ editions }: { editions: Edition[] }) {
  const groups = new Map<string, Edition[]>();
  for (const e of editions) {
    const key = e.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }

  return (
    <section id="archive" className="container-page scroll-mt-24 pt-12" aria-labelledby="archive-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-brand-900 pb-3">
        <div>
          <h2 id="archive-heading" className="font-telugu-serif text-2xl font-bold text-brand-900 sm:text-3xl">
            <T k="pastPapers" />
          </h2>
          <p className="font-telugu text-sm text-slate-500">
            <T k="archiveSub" />
          </p>
        </div>
        <DateJump dates={editions.map((e) => ({ date: e.date, slug: e.slug }))} />
      </div>

      {editions.length === 0 ? (
        <p className="py-10 text-center font-telugu text-slate-500">
          <T k="archiveEmpty" />
        </p>
      ) : (
        [...groups.entries()].map(([key, items]) => (
          <div key={key} className="pt-6">
            <h3 className="mb-3 font-telugu text-sm font-semibold uppercase tracking-wide text-slate-500">
              <LocalDate date={key} format="month" />
            </h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">
              {items.map((e) => (
                <li key={e.id}>
                  <Link href={`/epaper/${e.slug}`} className="group block">
                    <div className="relative aspect-[700/1024] overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-black/5 transition group-hover:-translate-y-1 group-hover:shadow-lg">
                      {e.coverThumbUrl ? (
                        <Image
                          src={e.coverThumbUrl}
                          alt={`జనసైన్యం ${formatDate(e.date)} / ${formatDate(e.date, "en")}`}
                          fill
                          sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 220px"
                          className="object-cover object-top"
                        />
                      ) : (
                        <div className="grid size-full place-items-center text-slate-300">
                          <FileText className="size-10" />
                        </div>
                      )}
                    </div>
                    <p className="mt-2 font-telugu text-base font-semibold text-ink group-hover:text-accent">
                      <LocalDate date={e.date} />
                    </p>
                    <p className="font-telugu text-sm text-slate-500">
                      <DayLabel date={e.date} />
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
