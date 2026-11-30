import type { Metadata, Viewport } from "next";
import { Noto_Sans_Telugu, Noto_Serif_Telugu, Inter } from "next/font/google";
import "./globals.css";
import { HtmlLang } from "@/lib/language";

const notoSansTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-telugu-sans",
  display: "swap",
});

const notoSerifTelugu = Noto_Serif_Telugu({
  subsets: ["telugu"],
  weight: ["600", "700"],
  variable: "--font-telugu-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://epaper.janasainyam.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "జనసైన్యం ఈ-పేపర్ | Janasainyam Telugu Daily",
  description:
    "జనసైన్యం తెలుగు దినపత్రిక ఈ-పేపర్ – ప్రతి రోజూ పూర్తి పేపర్ మీ మొబైల్‌లో. పాత సంచికలు, వార్తా క్లిప్పింగ్‌లు వాట్సాప్‌లో పంపే సౌకర్యం.",
  applicationName: "జనసైన్యం",
  appleWebApp: { capable: true, title: "జనసైన్యం", statusBarStyle: "default" },
  openGraph: {
    siteName: "జనసైన్యం",
    locale: "te_IN",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f2b5c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="te"
      className={`${notoSansTelugu.variable} ${notoSerifTelugu.variable} ${inter.variable} antialiased`}
    >
      <body className="min-h-screen font-sans">
        <HtmlLang />
        {children}
      </body>
    </html>
  );
}
