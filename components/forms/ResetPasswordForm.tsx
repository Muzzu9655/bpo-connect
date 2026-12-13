"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  validatePassword,
  validateConfirmPassword,
} from "@/lib/validation";
import Field from "./Field";
import styles from "./AuthForm.module.css";

type FieldErrors = {
  password?: string;
  confirmPassword?: string;
};

function friendlyMessage(code: string | undefined): string {
  switch (code) {
    case "same_password":
      return "Your new password must be different from your old one.";
    case "weak_password":
      return "That password is too weak. Please choose a stronger one.";
    case "session_expired":
    case "session_not_found":
    case "not_authenticated":
      return "Your reset link has expired. Please request a new one.";
    default:
      return "We could not change your password. Please try again.";
  }
}

export default function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const newErrors: FieldErrors = {};
    const passwordError = validatePassword(password);
    const confirmError = validateConfirmPassword(password, confirmPassword);
    if (passwordError) newErrors.password = passwordError;
    if (confirmError) newErrors.confirmPassword = confirmError;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setFormError(friendlyMessage(error.code));
        return;
      }

      setDone(true);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className={styles.wrap}>
        <div className={`${styles.card} ${styles.successBox}`}>
          <h1>Password changed</h1>
          <p>
            Your password has been updated and you are logged in. Next time,
            log in with your new password.
          </p>
          <Link href="/dashboard" className="btn btn-primary">
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>Choose a new password</h1>
          <p>Pick a password you have not used on BPO Connect before.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              {formError}{" "}
              {formError.includes("expired") && (
                <Link href="/forgot-password">Request a new link</Link>
              )}
            </div>
          )}

          <Field
            id="password"
            label="New password"
            type="password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="new-password"
            placeholder="At least 8 characters, with a letter and a number"
          />
          <Field
            id="confirmPassword"
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={errors.confirmPassword}
            autoComplete="new-password"
          />

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={loading}
          >
            {loading ? "Saving..." : "Change password"}
          </button>
        </form>
      </div>
    </div>
  );
}