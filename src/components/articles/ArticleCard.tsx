import Image from "next/image";
import Link from "next/link";
import { Newspaper } from "lucide-react";
import type { ArticleSummary } from "@/lib/articles";
import { LocalDate, T } from "@/lib/language";

interface ArticleCardProps {
  article: ArticleSummary;
  /** "lead" = large first story; "row" = compact list item. */
  variant?: "card" | "lead" | "row";
  priority?: boolean;
}

export default function ArticleCard({ article, variant = "card", priority = false }: ArticleCardProps) {
  const href = `/articles/${article.id}`;
  const category = article.categories[0]?.name;
  const date = article.date.slice(0, 10);

  if (variant === "row") {
    return (
      <Link href={href} className="group flex gap-4 py-4">
        <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-paper-line sm:w-36">
          {article.image ? (
            <Image src={article.image} alt={article.imageAlt} fill sizes="144px" className="object-cover" />
          ) : (
            <div className="grid size-full place-items-center text-slate-400">
              <Newspaper className="size-6" />
            </div>
          )}
        </div>
        <div className="min-w-0">
          {category && <p className="font-telugu text-xs font-semibold text-accent">{category}</p>}
          <h3 className="mt-0.5 line-clamp-3 font-telugu text-base font-bold leading-snug text-ink group-hover:text-brand-700">
            {article.title}
          </h3>
          <p className="mt-1 font-telugu text-xs text-slate-500">
            <LocalDate date={date} />
          </p>
        </div>
      </Link>
    );
  }

  const lead = variant === "lead";
  return (
    <Link href={href} className="group block">
      <div
        className={`relative overflow-hidden rounded-xl bg-paper-line ${lead ? "aspect-[16/10]" : "aspect-[16/10]"}`}
      >
        {article.image ? (
          <Image
            src={article.image}
            alt={article.imageAlt}
            fill
            priority={priority}
            sizes={lead ? "(max-width: 768px) 100vw, 700px" : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"}
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid size-full place-items-center bg-gradient-to-br from-brand-50 to-paper-line text-brand-700/40">
            <Newspaper className="size-12" />
          </div>
        )}
        {category && (
          <span className="absolute left-3 top-3 rounded-full bg-accent px-3 py-1 font-telugu text-xs font-semibold text-white shadow">
            {category}
          </span>
        )}
      </div>
      <h3
        className={`mt-3 font-telugu font-bold leading-snug text-ink group-hover:text-brand-700 ${
          lead ? "font-telugu-serif text-2xl sm:text-3xl" : "line-clamp-3 text-lg"
        }`}
      >
        {article.title}
      </h3>
      {article.excerpt && (
        <p className={`mt-2 font-telugu text-slate-600 ${lead ? "line-clamp-3 text-base" : "line-clamp-2 text-sm"}`}>
          {article.excerpt}
        </p>
      )}
      <p className="mt-2 font-telugu text-xs text-slate-500">
        <LocalDate date={date} /> · <T k="minRead" vars={{ n: article.readingMinutes }} />
      </p>
    </Link>
  );
}
