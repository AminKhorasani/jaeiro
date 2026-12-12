import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { BottomNav } from "@/components/layout/BottomNav";
import { QuickActions } from "@/components/layout/QuickActions";

export const metadata: Metadata = {
  title: {
    default: "Jaeiro / جایی‌رو — کشف تجربه‌های غذایی تهران",
    template: "%s | Jaeiro / جایی‌رو",
  },
  description:
    "جایی‌رو (Jaeiro) کامیونیتیِ تجربه‌های غذایی تهران است؛ رستوران، کافه، فست‌فود و آبمیوه/بستنی رو کشف کن، تجربه‌ت رو ثبت کن و ببین بقیه کجا می‌رن.",
  applicationName: "Jaeiro / جایی‌رو",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "Jaeiro / جایی‌رو",
    title: "Jaeiro / جایی‌رو — کشف تجربه‌های غذایی تهران",
    description: "کامیونیتیِ تجربه‌های غذایی تهران؛ کشف کن، تجربه‌ت رو ثبت کن، ببین بقیه کجا می‌رن.",
    // Using the existing square brand asset; no separate OG banner exists. TODO(brand): add a 1200×630 OG image.
    images: [{ url: "/brand/logo.png", width: 1254, height: 1254, alt: "Jaeiro / جایی‌رو" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F2620E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        {/* Self-hosted Vazirmatn: preload so the font is fetched in parallel with the
            stylesheet instead of being discovered only after CSS parses. */}
        <link
          rel="preload"
          href="/fonts/vazirmatn-variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <Providers>
          <Header />
          <main className="min-h-[70vh] pb-20 md:pb-0">{children}</main>
          <Footer />
          <QuickActions />
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
