import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Email verified",
};

export default function VerifiedPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <div className={styles.wrap}>
          <div className={`${styles.card} ${styles.successBox}`}>
            <div className={styles.successIcon} aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <h1>Email verified</h1>
            <p>
              Your email address is confirmed and your account is active. You
              can now log in.
            </p>
            <Link href="/login" className="btn btn-primary">
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}