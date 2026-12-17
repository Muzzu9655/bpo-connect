import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/layout/StatusPage.module.css";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className={styles.wrap}>
      <div className={styles.card}>
        <span className={styles.code}>404</span>
        <h1>We could not find that page</h1>
        <p>
          The page may have been moved or removed, or the address may have a
          typing mistake.
        </p>
        <div className={styles.actions}>
          <Link href="/" className="btn btn-primary">
            Go to the home page
          </Link>
          <Link href="/jobs" className="btn btn-secondary">
            Browse jobs
          </Link>
        </div>
      </div>
    </main>
  );
}