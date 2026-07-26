"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/play", label: "Play" },
  { href: "/practice", label: "Practice" },
  { href: "/stats", label: "Stats" },
  { href: "/how-to-play", label: "Learn" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="Fold or Shove home">
        <span className="brand-mark">F<span>/</span>S</span>
        <span>FOLD <em>OR</em> SHOVE</span>
      </Link>
      <nav aria-label="Primary navigation">
        {links.map((link) => (
          <Link className={pathname === link.href ? "active" : ""} href={link.href} key={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
