import Link from "next/link";
import SiteHeader from "@/components/site/SiteHeader";
import { T } from "@/lib/language";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="container-page grid min-h-[60vh] place-items-center py-16 text-center">
        <div className="max-w-md">
          <p className="font-telugu-serif text-6xl font-bold text-paper-line">404</p>
          <h1 className="mt-2 font-telugu text-2xl font-bold text-brand-900">
            <T k="notFoundTitle" />
          </h1>
          <p className="mt-2 font-telugu text-slate-600">
            <T k="notFoundBody" />
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/epaper"
              className="inline-flex h-12 items-center rounded-2xl bg-brand-900 px-6 font-telugu font-semibold text-white hover:bg-brand-800"
            >
              <T k="todaysPaper" />
            </Link>
            <Link
              href="/"
              className="inline-flex h-12 items-center rounded-2xl border border-paper-line bg-white px-6 font-telugu font-semibold text-slate-800"
            >
              <T k="home" />
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
