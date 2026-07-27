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
    title: "Fold or Shove Championship Series",
    description: "Make the read. Own the moment. Play every street under the lights.",
    type: "website",
    images: [{ url: "/og-championship.png", width: 1200, height: 630, alt: "Fold or Shove — Make the Read. Own the Moment." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fold or Shove Championship Series",
    description: "Make the read. Own the moment. Play every street under the lights.",
    images: ["/og-championship.png"],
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
