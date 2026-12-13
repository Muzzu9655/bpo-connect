"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { validateEmail } from "@/lib/validation";
import Field from "./Field";
import styles from "./AuthForm.module.css";

export default function ForgotPasswordForm() {
  // The reset link sends people here with ?expired=1 when it did not work
  const searchParams = useSearchParams();
  const linkExpired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const problem = validateEmail(email);
    setEmailError(problem ?? "");
    if (problem) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset`,
      });

      if (error) {
        if (error.code === "over_email_send_rate_limit") {
          setFormError(
            "Too many emails have been sent. Please wait a while and try again."
          );
        } else {
          setFormError("We could not send the email. Please try again.");
        }
        return;
      }

      setDone(true);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Shown after the form is sent. It is the same message whether or not the
  // email has an account, so strangers cannot use this form to find out.
  if (done) {
    return (
      <div className={styles.wrap}>
        <div className={`${styles.card} ${styles.successBox}`}>
          <h1>Check your email</h1>
          <p>
            If an account exists for <strong>{email.trim()}</strong>, we have
            sent a link to reset your password. Open it in the same browser you
            are using now. If you do not see it, check your spam folder.
          </p>
          <p>
            <Link href="/login">Back to login</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>Forgot your password?</h1>
          <p>Enter your email and we will send you a link to reset it.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {linkExpired && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              That reset link did not work. It may have expired, already been
              used, or been opened in a different browser. Please request a new
              one below.
            </div>
          )}
          {formError && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              {formError}
            </div>
          )}

          <Field
            id="email"
            label="Email address"
            type="email"
            value={email}
            onChange={setEmail}
            error={emailError || undefined}
            autoComplete="email"
            placeholder="you@example.com"
          />

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={loading}
          >
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p className={styles.switchText}>
          Remembered it? <Link href="/login">Back to login</Link>
        </p>
      </div>
    </div>
  );
}