import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/layout/StatusPage.module.css";

export const metadata: Metadata = {
  title: "Account deleted",
  robots: { index: false },
};

export default function AccountDeletedPage() {
  return (
    <main className={styles.wrap}>
      <div className={styles.card}>
        <h1>Your account has been deleted</h1>
        <p>
          Your account and its data have been removed from BPO Connect. Thank
          you for using the platform.
        </p>
        <div className={styles.actions}>
          <Link href="/" className="btn btn-primary">
            Go to the home page
          </Link>
        </div>
      </div>
    </main>
  );
}