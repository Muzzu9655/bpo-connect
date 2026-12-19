import Link from "next/link";
import styles from "./Footer.module.css";
import CopyrightYear from "./CopyrightYear";

// Each column in the footer. To add or change a link later, edit this list.
const footerColumns = [
  {
    title: "For Candidates",
    links: [
      { href: "/jobs", label: "Find BPO Jobs" },
      { href: "/signup", label: "Create Free Account" },
      { href: "/login", label: "Candidate Login" },
      { href: "/#how-it-works", label: "How it works" },
    ],
  },
  {
    title: "For Employers",
    links: [
      { href: "/signup?role=employer", label: "Register Your Company" },
      { href: "/login?role=employer", label: "Employer Login" },
      { href: "/#how-it-works", label: "Hiring process" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/#about", label: "About BPO Connect" },
      { href: "/jobs", label: "Browse Jobs" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.top}`}>
        {/* Brand block */}
        <div className={styles.brand}>
          <Link href="/" className={styles.logo}>
            <span className={styles.logoMark}>B</span>
            <span className={styles.logoText}>
              BPO<span className={styles.logoAccent}>Connect</span>
            </span>
          </Link>
          <p className={styles.tagline}>
            A recruitment platform connecting job seekers with BPO employers.
            Free for candidates. Built for India.
          </p>
        </div>

        {/* Link columns */}
        {footerColumns.map((column) => (
          <nav
            key={column.title}
            aria-label={column.title}
            className={styles.column}
          >
            <h3 className={styles.columnTitle}>{column.title}</h3>
            <ul className={styles.list}>
              {column.links.map((link) => (
                <li key={link.label}>
                  <Link href={link.href} className={styles.link}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      {/* Bottom strip */}
      <div className={styles.bottomWrap}>
        <div className={`container ${styles.bottom}`}>
          <p>
            &copy; <CopyrightYear /> BPO Connect. All rights reserved.
          </p>
            <p>
            <Link href="/privacy" className={styles.link}>
              Privacy Policy
            </Link>
            {" · "}
            <Link href="/terms" className={styles.link}>
              Terms of Service
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}