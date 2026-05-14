import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "FlexLeague — Flexibel motionsfotboll",
    template: "%s — FlexLeague",
  },
  description: "Spela fotboll på dina villkor. Bygg lag, ställ dig i kö, möts på samma nivå genom ELO-matchmaking.",
  keywords: ["motionsfotboll", "fotboll", "7v7", "matchmaking", "ELO", "lag", "Sverige"],
  openGraph: {
    type:        "website",
    locale:      "sv_SE",
    url:         SITE_URL,
    siteName:    "FlexLeague",
    title:       "FlexLeague — Flexibel motionsfotboll",
    description: "Spela fotboll på dina villkor. Bygg lag, ställ dig i kö, möts på din nivå.",
    images: [
      {
        url:    "/Flex OG.png",
        width:  1200,
        height: 630,
        alt:    "FlexLeague",
      },
    ],
  },
  twitter: {
    card:        "summary_large_image",
    title:       "FlexLeague",
    description: "Flexibel motionsfotboll med ELO-matchmaking.",
    images:      ["/Flex OG.png"],
  },
  icons: {
    icon:   "/Flex Favicon.png",
    apple:  "/Flex Favicon.png",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className={`dark ${inter.variable}`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0a0f1a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="font-sans">{children}</body>
    </html>
  );
}
