"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/campaign", label: "Campaign" },
  { href: "/practice", label: "Practice" },
  { href: "/daily", label: "Daily" },
  { href: "/leaderboards", label: "Leaderboards" },
  { href: "/stats", label: "Stats" },
  { href: "/how-to-play", label: "Learn" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Fold or Shove home">
        <Image className="brand-logo" alt="" height={46} src="/brand/fold-or-shove-mark.webp" unoptimized width={46} />
        <span className="brand-wordmark">
          <strong>FOLD <em>OR</em> SHOVE</strong>
          <small>Retro Decision Poker</small>
        </span>
      </Link>
      <button className="mobile-menu-button" aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen((value) => !value)}>
        <span /><span /><span /><em>Menu</em>
      </button>
      <nav id="primary-navigation" className={open ? "open" : ""} aria-label="Primary navigation">
        {links.map((link) => (
          <Link className={pathname === link.href || (link.href === "/campaign" && pathname === "/play") ? "active" : ""} href={link.href} onClick={() => setOpen(false)} key={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
