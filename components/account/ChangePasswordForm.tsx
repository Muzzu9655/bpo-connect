"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  validatePassword,
  validateConfirmPassword,
} from "@/lib/validation";
import Field from "@/components/forms/Field";
import formStyles from "@/components/forms/AuthForm.module.css";
import styles from "./Account.module.css";

type FieldErrors = {
  current?: string;
  password?: string;
  confirm?: string;
};

function friendlyMessage(code: string | undefined): string {
  switch (code) {
    case "same_password":
      return "Your new password must be different from your current one.";
    case "weak_password":
      return "That password is too weak. Please choose a stronger one.";
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a few minutes and try again.";
    default:
      return "We could not change your password. Please try again.";
  }
}

export default function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    // 1. Check the fields in the browser first
    const newErrors: FieldErrors = {};
    if (!current) newErrors.current = "Please enter your current password.";
    const passwordError = validatePassword(password);
    const confirmError = validateConfirmPassword(password, confirm);
    if (passwordError) newErrors.password = passwordError;
    else if (current && password === current) {
      newErrors.password = "Your new password must be different from your current one.";
    }
    if (confirmError) newErrors.confirm = confirmError;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !user.email) {
        setFormError("Your session has expired. Please log in again.");
        return;
      }

      // 2. Prove it is really the account owner by checking the current password
      const check = await supabase.auth.signInWithPassword({
        email: user.email,
        password: current,
      });

      if (check.error) {
        if (check.error.code === "invalid_credentials") {
          setErrors({ current: "That password is not correct." });
        } else {
          setFormError(friendlyMessage(check.error.code));
        }
        return;
      }

      // 3. Save the new password
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setFormError(friendlyMessage(error.code));
        return;
      }

      setCurrent("");
      setPassword("");
      setConfirm("");
      setSuccess("Your password has been changed.");
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.panel}>
      <h2>Change password</h2>
      <p className={styles.help}>
        Choose a password you do not use on other websites.
      </p>

      <form onSubmit={handleSubmit} noValidate className={styles.form}>
        {formError && (
          <div className={`${formStyles.alert} ${formStyles.alertError}`} role="alert">
            {formError}
          </div>
        )}
        {success && (
          <div className={`${formStyles.alert} ${formStyles.alertSuccess}`} role="status">
            {success}
          </div>
        )}

        <Field
          id="currentPassword"
          label="Current password"
          type="password"
          value={current}
          onChange={setCurrent}
          error={errors.current}
          autoComplete="current-password"
        />
        <Field
          id="newPassword"
          label="New password"
          type="password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          autoComplete="new-password"
          placeholder="At least 8 characters, with a letter and a number"
        />
        <Field
          id="confirmNewPassword"
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={setConfirm}
          error={errors.confirm}
          autoComplete="new-password"
        />

        <div className={styles.actions}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Saving..." : "Change password"}
          </button>
        </div>
      </form>
    </section>
  );
}