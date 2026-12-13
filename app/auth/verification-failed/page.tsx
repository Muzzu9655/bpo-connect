import Link from "next/link";
import type { Metadata } from "next";
import styles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Verification problem",
};

export default function VerificationFailedPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <div className={styles.wrap}>
          <div className={`${styles.card} ${styles.successBox}`}>
            <h1>We could not finish verifying</h1>
            <p>
              The link may have expired, may already have been used, or may
              have been opened in a different browser or device from the one
              you signed up on. Your email might already be verified, so try
              logging in first.
            </p>
            <p>
              If login does not work, please sign up again to receive a new
              link.
            </p>
            <div
              style={{
                display: "flex",
                gap: "0.75rem",
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              <Link href="/login" className="btn btn-primary">
                Go to Login
              </Link>
              <Link href="/signup" className="btn btn-secondary">
                Sign Up Again
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}