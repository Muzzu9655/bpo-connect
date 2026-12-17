"use client";

import { useEffect } from "react";
import Link from "next/link";
import styles from "@/components/layout/StatusPage.module.css";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // The details go to the browser console for you, never onto the page
  useEffect(() => {
    console.error("Page error:", error);
  }, [error]);

  return (
    <main className={styles.wrap}>
      <div className={styles.card}>
        <h1>Something went wrong</h1>
        <p>
          We hit a problem loading this page. Please try again. If it keeps
          happening, come back in a few minutes.
        </p>
        <div className={styles.actions}>
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          <Link href="/" className="btn btn-secondary">
            Go to the home page
          </Link>
        </div>
      </div>
    </main>
  );
}