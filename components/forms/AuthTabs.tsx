"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import styles from "./AuthTabs.module.css";

// The small switchers above the sign up and log in forms:
// "job seeker / employer" and "Sign up / Log in". Both keep the other choice.
export default function AuthTabs({ mode }: { mode: "signup" | "login" }) {
  const searchParams = useSearchParams();
  const param = searchParams.get("role");

  // Sign up always needs a role, so it defaults to job seeker.
  // Log in works for everyone, so with no role chosen nothing is highlighted.
  const role =
    param === "employer"
      ? "employer"
      : param === "candidate"
        ? "candidate"
        : mode === "signup"
          ? "candidate"
          : null;

  const suffix = role ? `?role=${role}` : "";

  return (
    <div className={styles.wrap}>
      <div className={styles.roles} role="group" aria-label="Account type">
        <Link
          href={`/${mode}?role=candidate`}
          className={`${styles.role} ${role === "candidate" ? styles.roleActive : ""}`}
          aria-current={role === "candidate" ? "true" : undefined}
        >
          I&apos;m a job seeker
        </Link>
        <Link
          href={`/${mode}?role=employer`}
          className={`${styles.role} ${role === "employer" ? styles.roleActive : ""}`}
          aria-current={role === "employer" ? "true" : undefined}
        >
          I&apos;m an employer
        </Link>
      </div>

      <div className={styles.tabs}>
        <Link
          href={`/signup${suffix}`}
          className={`${styles.tab} ${mode === "signup" ? styles.tabActive : ""}`}
        >
          Sign up
        </Link>
        <Link
          href={`/login${suffix}`}
          className={`${styles.tab} ${mode === "login" ? styles.tabActive : ""}`}
        >
          Log in
        </Link>
      </div>
    </div>
  );
}