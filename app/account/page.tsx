import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import DashboardShell, {
  type DashboardRole,
} from "@/components/dashboard/DashboardShell";
import ChangePasswordForm from "@/components/account/ChangePasswordForm";
import DeleteAccountForm from "@/components/account/DeleteAccountForm";
import styles from "@/components/account/Account.module.css";

export const metadata: Metadata = {
  title: "Account settings",
  robots: { index: false },
};

const ROLE_LABELS: Record<DashboardRole, string> = {
  candidate: "Job seeker",
  employer: "Employer",
  admin: "Administrator",
};

// Runs on the server for every visit, because it depends on who is logged in.
async function AccountContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // The database only lets this user read their own profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return (
      <div className="container section">
        <h1>We could not load your account</h1>
        <p>Please refresh the page or try again in a few minutes.</p>
      </div>
    );
  }

  const role: DashboardRole =
    profile.role === "employer"
      ? "employer"
      : profile.role === "admin"
        ? "admin"
        : "candidate";

  return (
    <DashboardShell role={role}>
      <div className={styles.page}>
        <h1>Account settings</h1>
        <p className={styles.sub}>Manage your login and your account.</p>

        <section className={styles.panel}>
          <h2>Your account</h2>
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Name</dt>
              <dd>{profile.full_name || "Not added yet"}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Email</dt>
              <dd>{profile.email ?? user.email}</dd>
            </div>
            <div className={styles.fact}>
              <dt>Account type</dt>
              <dd>{ROLE_LABELS[role]}</dd>
            </div>
          </dl>

          {role === "candidate" && (
            <Link href="/candidate/profile" className="btn btn-secondary">
              Edit my profile
            </Link>
          )}
          {role === "employer" && (
            <Link href="/employer/company" className="btn btn-secondary">
              Edit company profile
            </Link>
          )}
        </section>

        <ChangePasswordForm />

        {role === "admin" ? (
          <section className={styles.panel}>
            <h2>Delete account</h2>
            <p className={styles.help} style={{ marginBottom: 0 }}>
              Administrator accounts cannot be deleted from the website.
            </p>
          </section>
        ) : (
          <DeleteAccountForm role={role} />
        )}
      </div>
    </DashboardShell>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="container section">
          <p>Loading...</p>
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}