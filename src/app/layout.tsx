import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlexLeague — Flexibel motionsfotboll",
  description:
    "Spela fotboll på dina villkor. Bygg lag, ställ dig i kö, möts på samma nivå genom ELO-matchmaking.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className="dark">
      <body>{children}</body>
    </html>
  );
}
