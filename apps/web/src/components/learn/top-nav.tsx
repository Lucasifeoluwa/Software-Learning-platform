"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AuthNav } from "@/components/learn/auth-nav";

const LINKS = [
  { href: "/learn", label: "Learn" },
  { href: "/tutor", label: "Tutor" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/progress", label: "Progress" },
  { href: "/review", label: "Review" },
  { href: "/notes", label: "Notes" },
  { href: "/achievements", label: "Achievements" },
  { href: "/projects", label: "Projects" },
];

/** The masthead every page shares: the publication mark, the sections, the account. */
export function TopNav() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="masthead">
      <Link aria-label="Software Learning Platform, home" className="masthead-brand" href="/">
        <span className="masthead-mark" aria-hidden="true">
          SL
        </span>
        <span className="masthead-name">
          Software Learning Platform
          <span className="masthead-edition">TypeScript · Next.js · NestJS</span>
        </span>
      </Link>
      <nav aria-label="Primary" className="masthead-nav">
        {LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link aria-current={active ? "page" : undefined} className="masthead-link" href={link.href} key={link.href}>
              {link.label}
            </Link>
          );
        })}
      </nav>
      <AuthNav />
    </header>
  );
}
