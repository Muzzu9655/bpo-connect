import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { BPO_PROCESSES, JOB_STATUS_LABELS } from "@/lib/constants";
import { formatSalaryRange, labelFor } from "@/lib/utils";
import CloseJobButton from "@/components/jobs/CloseJobButton";
import styles from "@/components/jobs/EmployerJobs.module.css";
import actionStyles from "@/components/jobs/JobActions.module.css";
import formStyles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "My Jobs",
  robots: { index: false },
};

// Maps a job status to its badge colour in the CSS file
const badgeClass: Record<string, string> = {
  draft: styles.draft,
  pending_review: styles.pending_review,
  published: styles.published,
  rejected: styles.rejected,
  closed: styles.closed,
};

// Green messages shown after saving. The key comes from the web address.
const SAVED_MESSAGES: Record<string, string> = {
  submitted:
    "Your job has been submitted. Our team will review it before it goes live.",
  updated: "Your changes have been saved. The job is still waiting for review.",
  review:
    "Your changes have been saved. Because this job was live, it is now hidden from candidates and waiting for review again.",
  resubmitted:
    "Your job has been resubmitted. Our team will review it before it goes live.",
  closed: "Your job has been closed. Candidates can no longer see it.",
};

// The wording of the Edit link depends on the job's status
function editLabel(status: string): string {
  if (status === "rejected") return "Edit and resubmit";
  if (status === "closed") return "Edit and reopen";
  return "Edit";
}

// A job can be closed while it is still open
const CLOSABLE = ["draft", "pending_review", "published"];

// Runs on the server for every visit, because it depends on who is logged in.
async function JobsContent({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();
  const { saved } = await searchParams;
  const savedMessage = saved ? SAVED_MESSAGES[saved] : undefined;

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

  // Only employers have a jobs page
  if (profile?.role !== "employer") {
    redirect("/dashboard");
  }

  const { data: company } = await supabase
    .from("companies")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  // No company yet: ask them to create it first
  if (!company) {
    return (
      <div className={styles.wrap}>
        <div className={styles.empty}>
          <h1>Add your company first</h1>
          <p>
            Jobs belong to a company, so please save your company profile
            before posting a job.
          </p>
          <Link href="/employer/company" className="btn btn-primary">
            Company profile
          </Link>
        </div>
      </div>
    );
  }

  // The database only returns this employer's own jobs
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select(
      "id, title, status, location, process_type, salary_min, salary_max, rejection_reason"
    )
    .eq("company_id", company.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className={formStyles.wrap}>
        <div className={`${formStyles.card} ${formStyles.successBox}`}>
          <h1>We could not load your jobs</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <h1>My jobs</h1>
        <Link href="/employer/jobs/new" className="btn btn-primary">
          Post a job
        </Link>
      </div>

      {savedMessage && (
        <div className={styles.saved} role="status">
          {savedMessage}
        </div>
      )}

      <p className={styles.info}>
        Every job is reviewed by our team before candidates can see it. You can
        edit or close your jobs. Editing a live job sends it back for review.
      </p>

      {jobs.length === 0 ? (
        <div className={styles.empty}>
          <h2>No jobs yet</h2>
          <p>Post your first job and we will review it for you.</p>
          <Link href="/employer/jobs/new" className="btn btn-primary">
            Post a job
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {jobs.map((job) => (
            <li key={job.id} className={styles.card}>
              <div className={styles.top}>
                <h2 className={styles.title}>{job.title}</h2>
                <span className={`${styles.badge} ${badgeClass[job.status] ?? ""}`}>
                  {JOB_STATUS_LABELS[job.status] ?? job.status}
                </span>
              </div>
              <p className={styles.meta}>
                {labelFor(BPO_PROCESSES, job.process_type)} · {job.location}
              </p>
              <p className={styles.meta}>
                {formatSalaryRange(job.salary_min, job.salary_max)}
              </p>
              {job.status === "rejected" && job.rejection_reason && (
                <p className={styles.reason}>Reason: {job.rejection_reason}</p>
              )}

              <div className={actionStyles.row}>
                <Link href={`/employer/jobs/${job.id}/applicants`}>
                  View applicants
                </Link>
                <Link href={`/employer/jobs/${job.id}/edit`}>
                  {editLabel(job.status)}
                </Link>
                {CLOSABLE.includes(job.status) && (
                  <CloseJobButton
                    jobId={job.id}
                    isLive={job.status === "published"}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function EmployerJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading...</p>}>
          <JobsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}