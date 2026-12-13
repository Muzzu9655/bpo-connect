"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  validateFullName,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
} from "@/lib/validation";
import styles from "./AuthForm.module.css";

type Role = "candidate" | "employer";

type FieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

// Turns technical Supabase messages into friendly ones
function friendlyMessage(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("rate limit") || text.includes("too many")) {
    return "Too many attempts. Please wait a few minutes and try again.";
  }
  if (text.includes("password")) {
    return message;
  }
  return "We could not create your account. Please check your details and try again.";
}

// One labelled input with its error message
function Field({
  id,
  label,
  type,
  value,
  onChange,
  error,
  autoComplete,
  placeholder,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
  placeholder?: string;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${styles.input} ${error ? styles.inputError : ""}`}
      />
      {error && (
        <p id={`${id}-error`} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}

export default function SignupForm() {
  // Reads ?role=employer from the address, so the "Register Your Company"
  // buttons open this page with the Employer option already selected
  const searchParams = useSearchParams();
  const startingRole: Role =
    searchParams.get("role") === "employer" ? "employer" : "candidate";

  const [role, setRole] = useState<Role>(startingRole);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    // 1. Check every field in the browser first
    const newErrors: FieldErrors = {};
    const nameError = validateFullName(fullName);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    const confirmError = validateConfirmPassword(password, confirmPassword);
    if (nameError) newErrors.fullName = nameError;
    if (emailError) newErrors.email = emailError;
    if (passwordError) newErrors.password = passwordError;
    if (confirmError) newErrors.confirmPassword = confirmError;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    // 2. Create the account in Supabase
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { role, full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
        },
      });

      if (error) {
        setFormError(friendlyMessage(error.message));
        return;
      }

      setDone(true);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Shown after a successful signup
  if (done) {
    return (
      <div className={styles.wrap}>
        <div className={`${styles.card} ${styles.successBox}`}>
          <div className={styles.successIcon} aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 6h16v12H4z M4 7l8 6 8-6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1>Check your email</h1>
          <p>
            We sent a verification link to <strong>{email.trim()}</strong>.
            Open the email and click the link to activate your account. If you
            do not see it, check your spam folder.
          </p>
          <p>
            Already have an account with this email? You can{" "}
            <Link href="/login">log in instead</Link>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>Create your account</h1>
          <p>Free for candidates. It only takes a minute.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              {formError}
            </div>
          )}

          {/* Role choice */}
          <span className={styles.roleLabel}>I am signing up as</span>
          <div className={styles.roleGroup}>
            <button
              type="button"
              aria-pressed={role === "candidate"}
              className={`${styles.roleButton} ${
                role === "candidate" ? styles.roleActive : ""
              }`}
              onClick={() => setRole("candidate")}
            >
              Job seeker
              <small>I am looking for a BPO job</small>
            </button>
            <button
              type="button"
              aria-pressed={role === "employer"}
              className={`${styles.roleButton} ${
                role === "employer" ? styles.roleActive : ""
              }`}
              onClick={() => setRole("employer")}
            >
              Employer
              <small>I am hiring for a company</small>
            </button>
          </div>

          {role === "employer" && (
            <p className={styles.hint}>
              You will add your company details after verifying your email.
              Employers are reviewed by our team before being marked as
              verified.
            </p>
          )}

          <Field
            id="fullName"
            label="Full name"
            type="text"
            value={fullName}
            onChange={setFullName}
            error={errors.fullName}
            autoComplete="name"
          />
          <Field
            id="email"
            label="Email address"
            type="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
            autoComplete="email"
            placeholder="you@example.com"
          />
          <Field
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="new-password"
            placeholder="At least 8 characters, with a letter and a number"
          />
          <Field
            id="confirmPassword"
            label="Confirm password"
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
            {loading ? "Creating your account..." : "Create account"}
          </button>
        </form>

        <p className={styles.switchText}>
          Already have an account? <Link href="/login">Log in</Link>
        </p>
      </div>
    </div>
  );
}