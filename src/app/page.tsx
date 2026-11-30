import { Suspense } from "react";
import { FileText } from "lucide-react";
import { getEditions } from "@/lib/editions";
import { T } from "@/lib/language";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import MobileNav from "@/components/site/MobileNav";
import LatestEdition from "@/components/home/LatestEdition";
import EditionArchive from "@/components/home/EditionArchive";
import LatestNews from "@/components/home/LatestNews";
import LatestVideos from "@/components/home/LatestVideos";

async function Editions() {
  const editions = await getEditions();

  if (editions.length === 0) {
    return (
      <section className="container-page py-16">
        <div className="mx-auto max-w-md rounded-3xl border border-dashed border-paper-line bg-white p-10 text-center">
          <FileText className="mx-auto mb-3 size-10 text-slate-300" />
          <h1 className="font-telugu text-xl font-bold text-brand-900">
            <T k="comingSoonTitle" />
          </h1>
          <p className="mt-2 font-telugu text-slate-600">
            <T k="comingSoonBody" />
          </p>
        </div>
      </section>
    );
  }

  const [latest, ...older] = editions;
  return (
    <>
      <LatestEdition edition={latest} />
      <Suspense fallback={null}>
        <LatestNews />
      </Suspense>
      <Suspense fallback={null}>
        <LatestVideos />
      </Suspense>
      <EditionArchive editions={older} />
    </>
  );
}

function EditionsSkeleton() {
  return (
    <div className="container-page grid gap-8 pt-10 md:grid-cols-[420px_1fr]" aria-hidden>
      <div className="mx-auto aspect-[700/1024] w-full max-w-[420px] animate-pulse rounded-lg bg-paper-line" />
      <div className="space-y-4 pt-6">
        <div className="h-6 w-28 animate-pulse rounded-full bg-paper-line" />
        <div className="h-12 w-3/4 animate-pulse rounded bg-paper-line" />
        <div className="h-14 w-full max-w-md animate-pulse rounded-2xl bg-paper-line" />
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Suspense fallback={<EditionsSkeleton />}>
          <Editions />
        </Suspense>
      </main>
      <SiteFooter />
      <MobileNav />
    </>
  );
}
