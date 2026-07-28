import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import "./globals.css";

const productionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : undefined;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? productionUrl ?? "http://localhost:3000"),
  title: {
    default: "Fold or Shove — Poker Decision Training",
    template: "%s · Fold or Shove",
  },
  description: "Fast, transparent Texas Hold’em decision training with virtual chips. Make the move, review the strategy, improve the process.",
  applicationName: "Fold or Shove",
  keywords: ["poker training", "Texas Hold'em", "poker decisions", "pot odds", "virtual chips"],
  openGraph: {
    title: "Fold or Shove — The Backroom Poker Game",
    description: "Pull up a chair. Trust your read. Play every street and settle with the truth.",
    type: "website",
    images: [{ url: "/og-cardroom.png", width: 1200, height: 630, alt: "Fold or Shove — Pull Up a Chair. Trust Your Read." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fold or Shove — The Backroom Poker Game",
    description: "Pull up a chair. Trust your read. Play every street and settle with the truth.",
    images: ["/og-cardroom.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
