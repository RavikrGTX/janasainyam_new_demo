import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getArticleCategories, getArticles } from "@/lib/articles";
import { T } from "@/lib/language";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import MobileNav from "@/components/site/MobileNav";
import ArticleCard from "@/components/articles/ArticleCard";

export const metadata: Metadata = {
  title: "వార్తలు | జనసైన్యం",
  description: "జనసైన్యం విలేకరులు రాసిన తాజా వార్తలు – Latest news from Janasainyam",
  alternates: { canonical: "/articles" },
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

async function ArticleList({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const slug = typeof query.category === "string" ? query.category : "";
  const categories = await getArticleCategories();
  const active = categories.find((c) => c.slug === slug) ?? null;
  const articles = await getArticles({ category: active?.id, limit: 30 });

  const chip = (selected: boolean) =>
    `inline-flex h-10 shrink-0 items-center rounded-full px-4 font-telugu text-sm font-semibold transition ${
      selected ? "bg-brand-900 text-white" : "bg-white text-slate-700 ring-1 ring-paper-line hover:ring-brand-900"
    }`;

  return (
    <>
      {categories.length > 0 && (
        <nav className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-5 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/articles" className={chip(!active)} aria-current={!active ? "page" : undefined}>
            <T k="allCategories" />
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/articles?category=${encodeURIComponent(c.slug)}`}
              className={chip(active?.id === c.id)}
              aria-current={active?.id === c.id ? "page" : undefined}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      {articles.length === 0 ? (
        <p className="py-16 text-center font-telugu text-slate-500">
          <T k="noArticlesYet" />
        </p>
      ) : (
        <ul className="grid gap-x-6 gap-y-10 pt-8 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a, i) => (
            <li key={a.id}>
              <ArticleCard article={a} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-x-6 gap-y-10 pt-8 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="space-y-3">
          <div className="aspect-[16/10] animate-pulse rounded-xl bg-paper-line" />
          <div className="h-5 w-4/5 animate-pulse rounded bg-paper-line" />
          <div className="h-4 w-2/3 animate-pulse rounded bg-paper-line" />
        </div>
      ))}
    </div>
  );
}

export default function ArticlesPage(props: { searchParams: SearchParams }) {
  return (
    <>
      <SiteHeader section="articles" />
      <main className="container-page pt-6 sm:pt-10">
        <header className="border-b-2 border-brand-900 pb-3">
          <h1 className="font-telugu-serif text-3xl font-bold text-brand-900 sm:text-4xl">
            <T k="articles" />
          </h1>
          <p className="font-telugu text-sm text-slate-500">
            <T k="newsPageSub" />
          </p>
        </header>
        <Suspense fallback={<ListSkeleton />}>
          <ArticleList searchParams={props.searchParams} />
        </Suspense>
      </main>
      <SiteFooter />
      <MobileNav />
    </>
  );
}
