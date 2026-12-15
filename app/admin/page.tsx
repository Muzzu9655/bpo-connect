import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/require-admin";
import styles from "@/components/admin/Admin.module.css";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false },
};

// Runs on the server for every visit, because it depends on who is logged in.
async function AdminHomeContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  // Sends anyone who is not a logged-in admin somewhere else
  const { supabase } = await requireAdmin();

  const [companies, jobs, reports] = await Promise.all([
    supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", "pending"),
    supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending_review"),
    supabase
      .from("job_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "open"),
  ]);

  const companyCount = companies.error ? "?" : (companies.count ?? 0);
  const jobCount = jobs.error ? "?" : (jobs.count ?? 0);
  const reportCount = reports.error ? "?" : (reports.count ?? 0);

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <h1>Admin</h1>
        <p className={styles.sub}>
          Review employers, jobs and reports before they affect candidates.
        </p>
      </div>

      <div className={styles.grid}>
        <div className={styles.tile}>
          <span className={styles.bigNumber}>{companyCount}</span>
          <h2>Employers waiting for review</h2>
          <p>Check each company is real before marking it as verified.</p>
          <Link href="/admin/companies" className="btn btn-primary">
            Review employers
          </Link>
        </div>

        <div className={styles.tile}>
          <span className={styles.bigNumber}>{jobCount}</span>
          <h2>Jobs waiting for review</h2>
          <p>Approve or reject new job listings.</p>
          <Link href="/admin/jobs" className="btn btn-primary">
            Review jobs
          </Link>
        </div>

        <div className={styles.tile}>
          <span className={styles.bigNumber}>{reportCount}</span>
          <h2>Open job reports</h2>
          <p>Suspicious jobs reported by job seekers.</p>
          <Link href="/admin/reports" className="btn btn-primary">
            Review reports
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <AdminHomeContent />
        </Suspense>
      </div>
    </main>
  );
}