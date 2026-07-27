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
    title: "Fold or Shove",
    description: "Fresh shuffled hands. Every street. Better poker decisions.",
    type: "website",
    images: [{ url: "/og-v3.png", width: 1731, height: 909, alt: "Fold or Shove — Every Street. Every Decision." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Fold or Shove",
    description: "Fresh shuffled hands. Every street. Better poker decisions.",
    images: ["/og-v3.png"],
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
