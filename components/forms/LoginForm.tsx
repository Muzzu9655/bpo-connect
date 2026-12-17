"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { validateEmail } from "@/lib/validation";
import Field from "./Field";
import styles from "./AuthForm.module.css";

type FieldErrors = {
  email?: string;
  password?: string;
};

// A wrong email and a wrong password give the SAME message on purpose,
// so strangers cannot use this form to find out who has an account.
function friendlyMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "Incorrect email or password. Please try again.";
    case "email_not_confirmed":
      return "Your email is not verified yet. Please open the verification email we sent you and click the link, then log in.";
    case "over_request_rate_limit":
      return "Too many attempts. Please wait a few minutes and try again.";
    default:
      return "We could not log you in. Please try again.";
  }
}

export default function LoginForm() {
  const router = useRouter();

  // The role in the web address only changes the wording of this page
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const isEmployer = roleParam === "employer";
  const isCandidate = roleParam === "candidate";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const newErrors: FieldErrors = {};
    const emailError = validateEmail(email);
    if (emailError) newErrors.email = emailError;
    if (!password) newErrors.password = "Please enter your password.";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setFormError(friendlyMessage(error.code));
        setLoading(false);
        return;
      }

      // Success: go to the home page and refresh so the server sees the login
      router.push("/home");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>
            {isEmployer
              ? "Employer login"
              : isCandidate
                ? "Job seeker login"
                : "Welcome back"}
          </h1>
          <p>
            {isEmployer
              ? "Log in to manage your company and job postings."
              : isCandidate
                ? "Log in to find jobs and track your applications."
                : "Log in to your BPO Connect account."}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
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
            autoComplete="current-password"
          />
          <Link href="/forgot-password" className={styles.forgotLink}>
            Forgot password?
          </Link>

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={loading}
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>

        <p className={styles.switchText}>
          New to BPO Connect?{" "}
          <Link href={isEmployer ? "/signup?role=employer" : "/signup?role=candidate"}>
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}