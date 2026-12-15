import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/require-admin";
import { REPORT_REASONS } from "@/lib/report-reasons";
import { JOB_STATUS_LABELS } from "@/lib/constants";
import { labelFor } from "@/lib/utils";
import { formatDate } from "@/components/jobs/JobCard";
import ReportReviewActions from "@/components/admin/ReportReviewActions";
import styles from "@/components/admin/Admin.module.css";
import jobStyles from "@/components/admin/AdminJobs.module.css";
import reportStyles from "@/components/admin/AdminReports.module.css";

export const metadata: Metadata = {
  title: "Job Reports",
  robots: { index: false },
};

const TABS = [
  { value: "open", label: "Open" },
  { value: "resolved", label: "Resolved" },
  { value: "dismissed", label: "Dismissed" },
  { value: "all", label: "All" },
];

const STATUS_LABELS: Record<string, string> = {
  open: "Open",
  resolved: "Resolved",
  dismissed: "Dismissed",
};

const badgeClass: Record<string, string> = {
  open: styles.pending,
  resolved: styles.verified,
  dismissed: jobStyles.neutral,
};

// The job comes back inside each report. Depending on the shape it can be
// a single object or a list of one, so we handle both.
function jobStatusOf(value: unknown): string {
  const item = Array.isArray(value) ? value[0] : value;
  if (item && typeof item === "object" && "status" in item) {
    return String((item as { status: unknown }).status);
  }
  return "";
}

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  const single = Array.isArray(value) ? value[0] : value;
  return (single ?? "").trim();
}

// Runs on the server for every visit, because it depends on who is logged in.
async function ReportsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  // Sends anyone who is not a logged-in admin somewhere else
  const { supabase } = await requireAdmin();

  const params = await searchParams;
  const requested = first(params.status);
  const status = TABS.some((tab) => tab.value === requested)
    ? requested
    : "open";

  // Counts for the tabs
  const countFor = async (value: string) => {
    const { count } = await supabase
      .from("job_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", value);
    return count ?? 0;
  };
  const [openCount, resolvedCount, dismissedCount] = await Promise.all([
    countFor("open"),
    countFor("resolved"),
    countFor("dismissed"),
  ]);
  const counts: Record<string, number | null> = {
    open: openCount,
    resolved: resolvedCount,
    dismissed: dismissedCount,
    all: null,
  };

  // How many open reports does each job have? Several reports on one job
  // is a strong signal that something is wrong.
  const { data: openRows } = await supabase
    .from("job_reports")
    .select("job_id")
    .eq("status", "open")
    .limit(1000);

  const openPerJob = new Map<string, number>();
  for (const row of openRows ?? []) {
    openPerJob.set(row.job_id, (openPerJob.get(row.job_id) ?? 0) + 1);
  }

  // Oldest first in the open list, so nobody waits forever
  let query = supabase
    .from("job_reports")
    .select(
      "id, job_id, reason, details, status, job_title, company_name, created_at, reviewed_at, jobs(status)"
    )
    .order("created_at", { ascending: status === "open" })
    .limit(50);

  if (status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return (
      <div className={styles.wrap}>
        <div className={styles.empty}>
          <h1>We could not load the reports</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  const reports = data ?? [];

  return (
    <div className={styles.wrap}>
      <Link href="/admin" className={styles.back}>
        &larr; Back to admin
      </Link>

      <div className={styles.header}>
        <h1>Job reports</h1>
        <p className={styles.sub}>
          Reports sent by job seekers about suspicious jobs. The reporter is
          never shown, to protect them.
        </p>
      </div>

      <p className={reportStyles.hint}>
        A report does not remove a job by itself. Read it, check the job, and
        if the report is valid, take the job down on the Review jobs page.
        Then come back here and mark the report resolved. If it is not valid,
        dismiss it.
      </p>

      <nav className={styles.tabs} aria-label="Filter by status">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/reports?status=${tab.value}`}
            className={`${styles.tab} ${status === tab.value ? styles.tabActive : ""}`}
          >
            {tab.label}
            {counts[tab.value] !== null ? ` (${counts[tab.value]})` : ""}
          </Link>
        ))}
      </nav>

      {reports.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nothing here</h2>
          <p>No reports match this filter right now.</p>
        </div>
      ) : (
        <>
          <p className={styles.count}>
            {reports.length} {reports.length === 1 ? "report" : "reports"} shown
          </p>

          <ul className={styles.list}>
            {reports.map((report) => {
              const jobStatus = jobStatusOf(report.jobs);
              const openForJob = openPerJob.get(report.job_id) ?? 0;
              const reviewTab = ["pending_review", "published", "rejected"].includes(
                jobStatus
              )
                ? jobStatus
                : "all";

              return (
                <li key={report.id} className={styles.card}>
                  <div className={styles.top}>
                    <h2 className={styles.name}>
                      {report.job_title || "Job"}
                    </h2>
                    <span
                      className={`${styles.badge} ${badgeClass[report.status] ?? ""}`}
                    >
                      {STATUS_LABELS[report.status] ?? report.status}
                    </span>
                  </div>

                  <p className={reportStyles.company}>{report.company_name}</p>

                  <ul className={reportStyles.chips}>
                    <li className={reportStyles.chip}>
                      {labelFor(REPORT_REASONS, report.reason) || report.reason}
                    </li>
                    <li className={reportStyles.chip}>
                      Job status: {JOB_STATUS_LABELS[jobStatus] ?? "Unknown"}
                    </li>
                    {openForJob >= 2 && (
                      <li className={`${reportStyles.chip} ${reportStyles.chipWarn}`}>
                        {openForJob} open reports on this job
                      </li>
                    )}
                  </ul>

                  {report.details ? (
                    <p className={reportStyles.details}>{report.details}</p>
                  ) : (
                    <p className={reportStyles.noDetails}>
                      The reporter added no extra details.
                    </p>
                  )}

                  <div className={reportStyles.links}>
                    {jobStatus === "published" && (
                      <Link href={`/jobs/${report.job_id}`}>
                        View public listing
                      </Link>
                    )}
                    <Link href={`/admin/jobs?status=${reviewTab}`}>
                      Open Review jobs
                    </Link>
                  </div>

                  <p className={styles.meta}>
                    Reported on {formatDate(report.created_at)}
                    {report.reviewed_at
                      ? ` · Closed on ${formatDate(report.reviewed_at)}`
                      : ""}
                  </p>

                  {report.status === "open" && (
                    <ReportReviewActions reportId={report.id} />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminReportsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading reports...</p>}>
          <ReportsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}