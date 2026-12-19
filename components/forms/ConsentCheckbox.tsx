"use client";

import Link from "next/link";
import styles from "./Consent.module.css";

// The agreement box on the signup form. The links open in a new tab, so
// nothing already typed into the form is lost.
export default function ConsentCheckbox({
  checked,
  onChange,
  error,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  error?: string;
}) {
  return (
    <div className={styles.wrap}>
      <label className={styles.row}>
        <input
          type="checkbox"
          className={styles.box}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "consent-error" : undefined}
        />
        <span className={styles.text}>
          I am at least 18 years old. I agree to the{" "}
          <Link href="/terms" target="_blank" rel="noopener noreferrer">
            Terms of Service
          </Link>{" "}
          and have read the{" "}
          <Link href="/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </Link>
          , and I agree that BPO Connect may use my details as described there.
        </span>
      </label>
      {error && (
        <p id="consent-error" className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}