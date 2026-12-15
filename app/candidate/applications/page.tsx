import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { APPLICATION_STATUS_LABELS } from "@/lib/application-status";
import { formatDate } from "@/components/jobs/JobCard";
import WithdrawButton from "@/components/jobs/WithdrawButton";
import styles from "@/components/jobs/MyApplications.module.css";
import formStyles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "My Applications",
  robots: { index: false },
};

// Maps an application status to its badge colour in the CSS file
const badgeClass: Record<string, string> = {
  applied: styles.applied,
  reviewing: styles.reviewing,
  shortlisted: styles.shortlisted,
  interview: styles.interview,
  hired: styles.hired,
  rejected: styles.rejected,
  withdrawn: styles.withdrawn,
};

// A candidate can withdraw only while the application is still open
const WITHDRAWABLE = ["applied", "reviewing", "shortlisted", "interview"];

// Runs on the server for every visit, because it depends on who is logged in.
async function ApplicationsContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  // This page is for job seekers
  if (profile?.role !== "candidate") {
    redirect("/dashboard");
  }

  // The database returns only this candidate's own applications
  const { data: applications, error } = await supabase
    .from("applications")
    .select("id, job_id, job_title, company_name, status, cover_note, created_at")
    .eq("candidate_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className={formStyles.wrap}>
        <div className={`${formStyles.card} ${formStyles.successBox}`}>
          <h1>We could not load your applications</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  // Which of these jobs are still live? Closed jobs have no page to open.
  const jobIds = applications.map((application) => application.job_id);
  let liveJobIds = new Set<string>();
  if (jobIds.length > 0) {
    const { data: liveJobs } = await supabase
      .from("public_jobs")
      .select("id")
      .in("id", jobIds);
    liveJobIds = new Set((liveJobs ?? []).map((job: { id: string }) => job.id));
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <h1>My applications</h1>
        <Link href="/jobs" className="btn btn-primary">
          Find jobs
        </Link>
      </div>

      <p className={styles.info}>
        Employers update your status as they review your application. You can
        withdraw an application until a final decision is made.
      </p>

      {applications.length === 0 ? (
        <div className={styles.empty}>
          <h2>You have not applied to any jobs yet</h2>
          <p>Browse live BPO jobs and apply in a few clicks.</p>
          <Link href="/jobs" className="btn btn-primary">
            Find jobs
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {applications.map((application) => (
            <li key={application.id} className={styles.card}>
              <div className={styles.top}>
                <h2 className={styles.title}>
                  {application.job_title || "Job"}
                </h2>
                <span
                  className={`${styles.badge} ${badgeClass[application.status] ?? ""}`}
                >
                  {APPLICATION_STATUS_LABELS[application.status] ??
                    application.status}
                </span>
              </div>

              <p className={styles.meta}>{application.company_name}</p>
              <p className={styles.meta}>
                Applied on {formatDate(application.created_at)}
              </p>

              {application.cover_note && (
                <p className={styles.note}>
                  Your note: {application.cover_note}
                </p>
              )}

              <div className={styles.actions}>
                {liveJobIds.has(application.job_id) ? (
                  <Link href={`/jobs/${application.job_id}`}>View job</Link>
                ) : (
                  <span className={styles.closedJob}>
                    This job is no longer listed
                  </span>
                )}
              </div>

              {WITHDRAWABLE.includes(application.status) && (
                <div className={styles.actions}>
                  <WithdrawButton applicationId={application.id} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MyApplicationsPage() {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <ApplicationsContent />
        </Suspense>
      </div>
    </main>
  );
}