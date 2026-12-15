import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "@/components/forms/LogoutButton";
import styles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const roleLabels: Record<string, string> = {
  candidate: "Job seeker",
  employer: "Employer",
  admin: "Administrator",
};

// Runs on the server for every visit, because it depends on who is logged in.
async function DashboardContent() {
  // Wait for a real visitor before doing anything. Without this, Next.js
  // tries to pre-build the page and complains about the login time check.
  await connection();

  const supabase = await createClient();

  // getUser() asks Supabase to confirm the login is genuine.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in? Send them to the login page.
  if (!user) {
    redirect("/login");
  }

  // Read this user's own profile row. The database rules only allow this
  // user to see their own row.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, email")
    .eq("id", user.id)
    .single();

  const roleName = roleLabels[profile?.role ?? ""] ?? "Unknown";

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>Welcome, {profile?.full_name || "there"}</h1>
          <p>You are logged in.</p>
        </div>

        <p>
          <strong>Email:</strong> {profile?.email ?? user.email}
        </p>
        <p>
          <strong>Account type:</strong> {roleName}
        </p>

        <p className={styles.hint}>
          This is a temporary page to test login. The real candidate, employer
          and admin dashboards come in later steps.
        </p>

        <div
          style={{
            display: "flex",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          {profile?.role === "candidate" && (
            <>
              <Link href="/candidate/applications" className="btn btn-primary">
                My applications
              </Link>
              <Link href="/jobs" className="btn btn-secondary">
                Find jobs
              </Link>
              <Link href="/candidate/profile" className="btn btn-secondary">
                Edit my profile
              </Link>
            </>
          )}

          {profile?.role === "employer" && (
            <>
              <Link href="/employer/company" className="btn btn-primary">
                Company profile
              </Link>
              <Link href="/employer/jobs" className="btn btn-primary">
                My jobs
              </Link>
              <Link href="/employer/jobs/new" className="btn btn-secondary">
                Post a job
              </Link>
            </>
          )}
          
           {profile?.role === "admin" && (
            <Link href="/admin" className="btn btn-primary">
              Admin area
            </Link>
          )}
          <LogoutButton />




        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  );
}