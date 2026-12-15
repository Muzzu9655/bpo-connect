import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/require-admin";
import {
  BPO_PROCESSES,
  EXPERIENCE_LEVELS,
  JOB_STATUS_LABELS,
  MARKET_TYPES,
} from "@/lib/constants";
import { formatSalaryRange, labelFor } from "@/lib/utils";
import { formatDate } from "@/components/jobs/JobCard";
import JobReviewActions from "@/components/admin/JobReviewActions";
import styles from "@/components/admin/Admin.module.css";
import jobStyles from "@/components/admin/AdminJobs.module.css";

export const metadata: Metadata = {
  title: "Review Jobs",
  robots: { index: false },
};

const TABS = [
  { value: "pending_review", label: "Waiting for review" },
  { value: "published", label: "Live" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

// Badge colours for the job status
const statusClass: Record<string, string> = {
  pending_review: styles.pending,
  published: styles.verified,
  rejected: styles.rejected,
  draft: jobStyles.neutral,
  closed: jobStyles.neutral,
};

const COMPANY_LABELS: Record<string, string> = {
  verified: "Verified employer",
  pending: "Employer not yet verified",
  rejected: "Employer was not approved",
};

const companyClass: Record<string, string> = {
  verified: styles.verified,
  pending: styles.pending,
  rejected: styles.rejected,
};

type CompanyInfo = { name: string; verification_status: string };

// The company comes back inside each job. Depending on the shape it can be
// a single object or a list of one, so we handle both.
function companyOf(value: unknown): CompanyInfo | null {
  const item = Array.isArray(value) ? value[0] : value;
  if (item && typeof item === "object" && "name" in item) {
    return item as CompanyInfo;
  }
  return null;
}

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  const single = Array.isArray(value) ? value[0] : value;
  return (single ?? "").trim();
}

// Runs on the server for every visit, because it depends on who is logged in.
async function JobsContent({ searchParams }: { searchParams: SearchParams }) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  // Sends anyone who is not a logged-in admin somewhere else
  const { supabase } = await requireAdmin();

  const params = await searchParams;
  const requested = first(params.status);
  const status = TABS.some((tab) => tab.value === requested)
    ? requested
    : "pending_review";

  // Counts for the tabs
  const countFor = async (value: string) => {
    const { count } = await supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", value);
    return count ?? 0;
  };
  const [waitingCount, liveCount, rejectedCount] = await Promise.all([
    countFor("pending_review"),
    countFor("published"),
    countFor("rejected"),
  ]);
  const counts: Record<string, number | null> = {
    pending_review: waitingCount,
    published: liveCount,
    rejected: rejectedCount,
    all: null,
  };

  // Oldest first in the waiting list, so nobody waits forever
  let query = supabase
    .from("jobs")
    .select(
      "id, title, description, process_type, market_type, location, experience_required, openings, salary_min, salary_max, salary_note, status, is_demo, rejection_reason, created_at, companies(name, verification_status)"
    )
    .order("created_at", { ascending: status === "pending_review" })
    .limit(50);

  if (status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return (
      <div className={styles.wrap}>
        <div className={styles.empty}>
          <h1>We could not load the jobs</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  const jobs = data ?? [];

  return (
    <div className={styles.wrap}>
      <Link href="/admin" className={styles.back}>
        &larr; Back to admin
      </Link>

      <div className={styles.header}>
        <h1>Review jobs</h1>
        <p className={styles.sub}>
          A job you publish here becomes visible to every candidate. Please
          read each listing before approving it.
        </p>
      </div>

      <div className={styles.checklist}>
        <strong>Before you publish, suggested checks</strong>
        <ul>
          <li>
            The job does not ask candidates for money: no registration,
            training, uniform, ID card or security deposit fees.
          </li>
          <li>
            The salary is realistic for the role and the city. Be careful with
            promises like &ldquo;earn lakhs from home&rdquo;.
          </li>
          <li>
            The role, shifts and requirements are clear, not vague or copied
            from another listing.
          </li>
          <li>
            Candidates are asked to apply through BPO Connect, with no personal
            phone numbers, WhatsApp or Telegram links in the description.
          </li>
          <li>The employer is verified, or you are comfortable with them.</li>
        </ul>
      </div>

      <nav className={styles.tabs} aria-label="Filter by status">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/jobs?status=${tab.value}`}
            className={`${styles.tab} ${status === tab.value ? styles.tabActive : ""}`}
          >
            {tab.label}
            {counts[tab.value] !== null ? ` (${counts[tab.value]})` : ""}
          </Link>
        ))}
      </nav>

      {jobs.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nothing here</h2>
          <p>No jobs match this filter right now.</p>
        </div>
      ) : (
        <>
          <p className={styles.count}>
            {jobs.length} {jobs.length === 1 ? "job" : "jobs"} shown
          </p>

          <ul className={styles.list}>
            {jobs.map((job) => {
              const company = companyOf(job.companies);
              const companyStatus = company?.verification_status ?? "pending";

              return (
                <li key={job.id} className={styles.card}>
                  <div className={styles.top}>
                    <h2 className={styles.name}>
                      {job.title}
                      {job.is_demo && <span className={styles.flag}>DEMO</span>}
                    </h2>
                    <span
                      className={`${styles.badge} ${statusClass[job.status] ?? ""}`}
                    >
                      {JOB_STATUS_LABELS[job.status] ?? job.status}
                    </span>
                  </div>

                  <p className={jobStyles.companyLine}>
                    {company?.name ?? "Unknown company"}
                    <span
                      className={`${styles.badge} ${companyClass[companyStatus] ?? ""}`}
                    >
                      {COMPANY_LABELS[companyStatus] ?? companyStatus}
                    </span>
                  </p>

                  {job.status === "pending_review" && companyStatus === "rejected" && (
                    <p className={`${jobStyles.notice} ${jobStyles.noticeDanger}`}>
                      This company was not approved, so this job cannot be
                      published. You can reject it.
                    </p>
                  )}
                  {job.status === "pending_review" && companyStatus === "pending" && (
                    <p className={jobStyles.notice}>
                      This employer is not verified yet. If you publish this
                      job, candidates will see &ldquo;Employer not yet
                      verified&rdquo; next to it.
                    </p>
                  )}

                  <p className={jobStyles.salary}>
                    {formatSalaryRange(job.salary_min, job.salary_max)}
                  </p>
                  {job.salary_note && (
                    <p className={jobStyles.salaryNote}>{job.salary_note}</p>
                  )}

                  <ul className={jobStyles.chips}>
                    <li className={jobStyles.chip}>
                      {labelFor(BPO_PROCESSES, job.process_type)}
                    </li>
                    <li className={jobStyles.chip}>
                      {labelFor(MARKET_TYPES, job.market_type)}
                    </li>
                    <li className={jobStyles.chip}>{job.location}</li>
                    <li className={jobStyles.chip}>
                      Experience:{" "}
                      {labelFor(EXPERIENCE_LEVELS, job.experience_required)}
                    </li>
                    <li className={jobStyles.chip}>
                      {job.openings}{" "}
                      {job.openings === 1 ? "opening" : "openings"}
                    </li>
                  </ul>

                  <p className={styles.description}>{job.description}</p>

                  {job.status === "rejected" && job.rejection_reason && (
                    <p className={styles.reason}>
                      Rejection reason: {job.rejection_reason}
                    </p>
                  )}

                  <p className={styles.meta}>
                    Submitted on {formatDate(job.created_at)}
                  </p>

                  <JobReviewActions
                    jobId={job.id}
                    status={job.status}
                    companyStatus={companyStatus}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminJobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading jobs...</p>}>
          <JobsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}