import { Suspense } from "react";
import Link from "next/link";
import DashboardNav, { type NavLink } from "./DashboardNav";
import styles from "./DashboardShell.module.css";

export type DashboardRole = "candidate" | "employer" | "admin";

// The sidebar menu for each kind of account
const MENUS: Record<DashboardRole, { title: string; links: NavLink[] }> = {
  candidate: {
    title: "Job seeker",
    links: [
      { href: "/dashboard", label: "Overview" },
      { href: "/candidate/applications", label: "My applications" },
      { href: "/candidate/profile", label: "My profile" },
      { href: "/jobs", label: "Find jobs" },
          { href: "/account", label: "Account settings" },
    ],
  },
  employer: {
    title: "Employer",
    links: [
      { href: "/dashboard", label: "Overview" },
      { href: "/employer/company", label: "Company profile" },
      { href: "/employer/jobs", label: "My jobs" },
      { href: "/employer/jobs/new", label: "Post a job" },
      { href: "/account", label: "Account settings" },
    ],
  },
  admin: {
    title: "Admin",
    links: [
      { href: "/admin", label: "Overview" },
      { href: "/admin/companies", label: "Review employers" },
      { href: "/admin/jobs", label: "Review jobs" },
      { href: "/admin/reports", label: "Job reports" },
      { href: "/account", label: "Account settings" },
    ],
  },
};

export default function DashboardShell({
  role,
  children,
}: {
  role: DashboardRole;
  children: React.ReactNode;
}) {
  const { title, links } = MENUS[role];

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <aside className={styles.sidebar} aria-label={`${title} menu`}>
          <p className={styles.sidebarTitle}>{title}</p>

          {/* The highlight needs the current address, so it loads separately.
              Until then the same links show without a highlight. */}
          <Suspense
            fallback={
              <nav className={styles.nav} aria-label="Dashboard">
                {links.map((link) => (
                  <Link key={link.href} href={link.href} className={styles.link}>
                    {link.label}
                  </Link>
                ))}
              </nav>
            }
          >
            <DashboardNav links={links} />
          </Suspense>
        </aside>

        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}