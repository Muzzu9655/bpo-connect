"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { TERMS_VERSION } from "@/lib/legal";
import {
  validateFullName,
  validateEmail,
  validatePassword,
  validateConfirmPassword,
} from "@/lib/validation";
import Field from "./Field";
import ConsentCheckbox from "./ConsentCheckbox";
import styles from "./AuthForm.module.css";

type Role = "candidate" | "employer";

type FieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  agree?: string;
};

// Turns Supabase error codes into friendly messages
function friendlyMessage(code: string | undefined, message: string): string {
  switch (code) {
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a while and try again.";
    case "email_address_not_authorized":
      return "We cannot send a verification email to this address right now. Please try a different email address.";
    case "email_address_invalid":
      return "That email address does not look valid. Please check it and try again.";
    case "user_already_exists":
    case "email_exists":
      return "An account with this email already exists. Try logging in instead.";
    case "weak_password":
      return message;
    case "signup_disabled":
      return "Sign ups are turned off right now. Please try again later.";
    default:
      return "We could not create your account. Please check your details and try again.";
  }
}

export default function SignupForm() {
  // The role comes from the web address (?role=employer), which is set by
  // the options on the landing page and the switchers above this form.
  const searchParams = useSearchParams();
  const role: Role =
    searchParams.get("role") === "employer" ? "employer" : "candidate";
  const isEmployer = role === "employer";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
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
    if (!agreed) {
      newErrors.agree =
        "Please confirm your age and accept the Terms of Service and Privacy Policy to continue.";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    // 2. Create the account in Supabase. The consent is saved with it.
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            role,
            full_name: fullName.trim(),
            consent_accepted: true,
            terms_version: TERMS_VERSION,
          },
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
        },
      });

      if (error) {
        console.error("Signup error:", error.code, error.message);
        setFormError(friendlyMessage(error.code, error.message));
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
            Already verified? <Link href={`/login?role=${role}`}>Log in</Link>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>
            {isEmployer
              ? "Create your employer account"
              : "Create your job seeker account"}
          </h1>
          <p>
            {isEmployer
              ? "Register to post jobs and find candidates."
              : "Free for job seekers. It only takes a minute."}
          </p>
        </div>

        {isEmployer && (
          <p className={styles.hint}>
            You will add your company details after verifying your email.
            Employers are reviewed by our team before being marked as verified.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              {formError}
            </div>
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

          <ConsentCheckbox
            checked={agreed}
            onChange={setAgreed}
            error={errors.agree}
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
          Already have an account?{" "}
          <Link href={`/login?role=${role}`}>Log in</Link>
        </p>
      </div>
    </div>
  );
}