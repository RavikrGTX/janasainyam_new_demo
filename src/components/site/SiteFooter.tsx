import Image from "next/image";
import Link from "next/link";
import { Mail } from "lucide-react";
import { T } from "@/lib/language";

export default function SiteFooter() {
  return (
    <footer className="mt-12 bg-brand-950 pb-24 pt-10 text-slate-300 md:pb-8">
      <div className="container-page grid gap-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <div className="inline-block rounded-lg bg-white p-2">
            <Image src="/images/logo.jpg" alt="జనసైన్యం – Janasainyam" width={691} height={300} className="h-10 w-auto" />
          </div>
          <p className="max-w-sm font-telugu text-sm leading-relaxed text-slate-300">
            <T k="footerAbout" />
          </p>
        </div>

        <nav className="space-y-3 font-telugu text-sm">
          <h2 className="font-bold text-white">
            <T k="epaper" />
          </h2>
          <ul className="space-y-2">
            <li>
              <Link href="/epaper" className="hover:text-white hover:underline">
                <T k="todaysPaper" />
              </Link>
            </li>
            <li>
              <Link href="/#archive" className="hover:text-white hover:underline">
                <T k="pastEditions" />
              </Link>
            </li>
            <li>
              <Link href="/articles" className="hover:text-white hover:underline">
                <T k="articles" />
              </Link>
            </li>
          </ul>
        </nav>

        <div className="space-y-3 font-telugu text-sm">
          <h2 className="font-bold text-white">
            <T k="contact" />
          </h2>
          <a href="mailto:contact@janasainyam.in" className="flex items-center gap-2 hover:text-white">
            <Mail className="size-4 text-blue-300" />
            contact@janasainyam.in
          </a>
        </div>
      </div>

      <div className="container-page mt-8 border-t border-white/10 pt-6 font-telugu text-xs text-slate-400">
        <T k="copyright" />
      </div>
    </footer>
  );
}
