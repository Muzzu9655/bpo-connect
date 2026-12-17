"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./DashboardShell.module.css";

export type NavLink = { href: string; label: string };

export default function DashboardNav({ links }: { links: NavLink[] }) {
  const pathname = usePathname();

  // The most specific matching link is the highlighted one
  let activeHref = "";
  for (const link of links) {
    const matches =
      pathname === link.href || pathname.startsWith(`${link.href}/`);
    if (matches && link.href.length > activeHref.length) {
      activeHref = link.href;
    }
  }

  return (
    <nav className={styles.nav} aria-label="Dashboard">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`${styles.link} ${link.href === activeHref ? styles.active : ""}`}
          aria-current={link.href === activeHref ? "page" : undefined}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}