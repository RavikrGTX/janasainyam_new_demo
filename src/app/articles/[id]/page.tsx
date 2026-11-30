import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { getArticle, getArticles } from "@/lib/articles";
import { LocalDate, T } from "@/lib/language";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import MobileNav from "@/components/site/MobileNav";
import ShareButton from "@/components/site/ShareButton";
import ArticleCard from "@/components/articles/ArticleCard";

type Params = Promise<{ id: string }>;

function parseId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const id = parseId((await params).id);
  const article = id ? await getArticle(id) : null;
  if (!article) return { title: "వార్త దొరకలేదు | జనసైన్యం" };
  return {
    title: `${article.title} | జనసైన్యం`,
    description: article.excerpt || undefined,
    alternates: { canonical: `/articles/${article.id}` },
    openGraph: {
      title: article.title,
      description: article.excerpt || undefined,
      type: "article",
      publishedTime: article.date,
      modifiedTime: article.modified,
      images: article.image ? [{ url: article.image }] : undefined,
    },
    twitter: { card: article.image ? "summary_large_image" : "summary", title: article.title },
  };
}

async function ArticleBody({ params }: { params: Params }) {
  const id = parseId((await params).id);
  const article = id ? await getArticle(id) : null;
  if (!article) notFound();

  const more = (await getArticles({ limit: 4 })).filter((a) => a.id !== article.id).slice(0, 3);
  const date = article.date.slice(0, 10);

  return (
    <>
      <article className="mx-auto max-w-3xl">
        <Link
          href="/articles"
          className="inline-flex h-10 items-center gap-1.5 rounded-full pr-3 font-telugu text-sm font-semibold text-slate-600 hover:text-brand-900"
        >
          <ArrowLeft className="size-4" />
          <T k="backToNews" />
        </Link>

        <header className="mt-2">
          {article.categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {article.categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/articles?category=${encodeURIComponent(c.slug)}`}
                  className="rounded-full bg-accent/10 px-3 py-1 font-telugu text-xs font-semibold text-accent hover:bg-accent hover:text-white"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}
          <h1 className="mt-3 font-telugu-serif text-[1.75rem] font-bold leading-snug text-ink sm:text-[2.6rem] sm:leading-tight">
            {article.title}
          </h1>
          {article.excerpt && (
            <p className="mt-3 font-telugu text-lg leading-relaxed text-slate-600">{article.excerpt}</p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-paper-line py-3">
            <p className="font-telugu text-sm text-slate-500">
              <LocalDate date={date} format="full" /> · <T k="minRead" vars={{ n: article.readingMinutes }} />
            </p>
            <div className="flex gap-2">
              <ShareButton
                variant="whatsapp"
                text={article.title}
                labelKey="whatsapp"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 font-telugu text-sm font-semibold text-white hover:bg-[#1fb857]"
              />
              <ShareButton
                text={article.title}
                labelKey="share"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 font-telugu text-sm font-semibold text-slate-700 ring-1 ring-paper-line hover:ring-brand-900"
              />
            </div>
          </div>
        </header>

        {article.image && (
          <div className="relative mt-6 aspect-[16/10] overflow-hidden rounded-2xl bg-paper-line">
            <Image
              src={article.image}
              alt={article.imageAlt}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}

        <div className="article-body mt-8" dangerouslySetInnerHTML={{ __html: article.html }} />

        <Link
          href="/epaper"
          className="mt-10 flex items-center justify-center gap-2 rounded-2xl bg-brand-900 px-6 py-4 font-telugu font-bold text-white hover:bg-brand-800"
        >
          <BookOpen className="size-5 text-amber-300" />
          <T k="readFullPaper" />
        </Link>
      </article>

      {more.length > 0 && (
        <section className="mx-auto mt-14 max-w-5xl" aria-labelledby="more-heading">
          <h2 id="more-heading" className="border-b-2 border-brand-900 pb-2 font-telugu-serif text-2xl font-bold text-brand-900">
            <T k="moreNews" />
          </h2>
          <ul className="grid gap-x-6 gap-y-8 pt-6 sm:grid-cols-3">
            {more.map((a) => (
              <li key={a.id}>
                <ArticleCard article={a} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function ArticleSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 pt-12" aria-hidden>
      <div className="h-10 w-full animate-pulse rounded bg-paper-line" />
      <div className="h-10 w-2/3 animate-pulse rounded bg-paper-line" />
      <div className="aspect-[16/10] animate-pulse rounded-2xl bg-paper-line" />
      <div className="h-4 w-full animate-pulse rounded bg-paper-line" />
      <div className="h-4 w-5/6 animate-pulse rounded bg-paper-line" />
    </div>
  );
}

export default function ArticlePage(props: { params: Params }) {
  return (
    <>
      <SiteHeader section="articles" />
      <main className="container-page pt-4 sm:pt-8">
        <Suspense fallback={<ArticleSkeleton />}>
          <ArticleBody params={props.params} />
        </Suspense>
      </main>
      <SiteFooter />
      <MobileNav />
    </>
  );
}
