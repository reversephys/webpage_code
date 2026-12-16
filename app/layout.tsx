import type { Metadata } from "next";
import {
  Inter,
  Big_Shoulders,
  Dela_Gothic_One,
  IBM_Plex_Mono,
  Kanit,
  Permanent_Marker,
  Tomorrow,
  Unbounded,
} from "next/font/google";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { CardCanvas } from "@/components/sd/CardCanvas";
import { ClientProviders } from "@/components/ClientProviders";

// Inter supplies Latin text and numbers. Pretendard handles Korean.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  fallback: ["Pretendard Variable", "Pretendard", "sans-serif"],
  adjustFontFallback: false,
});

// Compact technical details on diagrams and cards.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  fallback: ["ui-monospace", "Menlo", "monospace"],
  adjustFontFallback: false,
});

// Logotype faces printed on the SD-card labels. They are only drawn on a canvas,
// so they load on demand (see lib/sdcard/labels.ts) instead of being preloaded.
const tomorrow = Tomorrow({ variable: "--font-tomorrow", subsets: ["latin"], weight: "900", style: "italic", preload: false, fallback: ["sans-serif"], adjustFontFallback: false });
const kanit = Kanit({ variable: "--font-kanit", subsets: ["latin"], weight: "900", style: "italic", preload: false, fallback: ["sans-serif"], adjustFontFallback: false });
const dela = Dela_Gothic_One({ variable: "--font-dela", subsets: ["latin"], weight: "400", preload: false, fallback: ["sans-serif"], adjustFontFallback: false });
const shoulders = Big_Shoulders({ variable: "--font-shoulders", subsets: ["latin"], weight: "900", preload: false, fallback: ["sans-serif"], adjustFontFallback: false });
const unbounded = Unbounded({ variable: "--font-unbounded", subsets: ["latin"], weight: "800", preload: false, fallback: ["sans-serif"], adjustFontFallback: false });
const marker = Permanent_Marker({ variable: "--font-marker", subsets: ["latin"], weight: "400", preload: false, fallback: ["sans-serif"], adjustFontFallback: false });

const fontVars = [inter, plexMono, tomorrow, kanit, dela, shoulders, unbounded, marker]
  .map((f) => f.variable)
  .join(" ");

export const metadata: Metadata = {
  alternates: {
    types: {
      "application/rss+xml": [{ url: "/rss.xml", title: "Physical Lab — Posts" }],
    },
  },
  title: "Physical Lab",
  description: "Research notes, discussions, and updates from the Physical Lab community.",
  // Link previews use app/opengraph-image.png. og:image must be an absolute URL, so without
  // metadataBase Next.js would point it at localhost.
  metadataBase: new URL("https://phylab.space"),
  // No og:title or og:description: Next.js fills them from each page's own title and
  // description, so a shared post still shows the post's title.
  openGraph: { type: "website", siteName: "Physical Lab" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${fontVars}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <CardCanvas />
        <ClientProviders>
          <Navbar />
          {children}
          <SiteFooter />
        </ClientProviders>
      </body>
    </html>
  );
}
