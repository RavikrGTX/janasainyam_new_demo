import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getArticles } from "@/lib/articles";
import { T } from "@/lib/language";
import ArticleCard from "@/components/articles/ArticleCard";

/** Home-page news block: one lead story plus a short list. Hidden if empty. */
export default async function LatestNews() {
  const articles = await getArticles({ limit: 7 });
  if (articles.length === 0) return null;

  const [lead, ...rest] = articles;
  return (
    <section className="container-page pt-12" aria-labelledby="news-heading">
      <div className="flex items-end justify-between gap-3 border-b-2 border-brand-900 pb-3">
        <div>
          <h2 id="news-heading" className="font-telugu-serif text-2xl font-bold text-brand-900 sm:text-3xl">
            <T k="latestNews" />
          </h2>
          <p className="font-telugu text-sm text-slate-500">
            <T k="latestNewsSub" />
          </p>
        </div>
        <Link
          href="/articles"
          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full px-3 font-telugu text-sm font-semibold text-brand-900 hover:bg-white"
        >
          <T k="allNews" />
          <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="grid gap-x-10 gap-y-2 pt-6 lg:grid-cols-[1.4fr_1fr]">
        <ArticleCard article={lead} variant="lead" />
        {rest.length > 0 && (
          <div className="divide-y divide-paper-line">
            {rest.slice(0, 5).map((a) => (
              <ArticleCard key={a.id} article={a} variant="row" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
