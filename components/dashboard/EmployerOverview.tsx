import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { APPLICATION_STATUS_LABELS } from "@/lib/application-status";
import { formatDate } from "@/components/jobs/JobCard";
import styles from "./Dashboard.module.css";

const TONES: Record<string, string> = {
  applied: styles.blue,
  reviewing: styles.blue,
  shortlisted: styles.teal,
  interview: styles.teal,
  hired: styles.green,
  rejected: styles.red,
  withdrawn: styles.grey,
};

export default async function EmployerOverview({
  userId,
  firstName,
}: {
  userId: string;
  firstName: string;
}) {
  const supabase = await createClient();

  // The database returns only this employer's own company
  const { data: company } = await supabase
    .from("companies")
    .select("id, name, verification_status, rejection_reason")
    .eq("owner_id", userId)
    .maybeSingle();

  const greeting = (
    <div className={styles.greeting}>
      <h1>Welcome back, {firstName}</h1>
      <p>{company ? company.name : "Let's get your company set up."}</p>
    </div>
  );

  // No company yet: the first job is to add one
  if (!company) {
    return (
      <>
        {greeting}
        <div className={`${styles.banner} ${styles.bannerInfo}`}>
          <strong>Add your company profile to start hiring</strong>
          <p>
            Jobs belong to a company. Add your company name, location and HR
            contact details, and our team will review your company.
          </p>
          <Link href="/employer/company" className="btn btn-primary">
            Add company profile
          </Link>
        </div>
      </>
    );
  }

  // The database returns only this employer's own jobs and applicants
  const [jobsRes, appsRes] = await Promise.all([
    supabase
      .from("jobs")
      .select("id, status")
      .eq("company_id", company.id)
      .limit(500),
    supabase
      .from("applications")
      .select("id, job_id, job_title, applicant_name, status, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const jobs = jobsRes.data ?? [];
  const applications = appsRes.data ?? [];

  const live = jobs.filter((j) => j.status === "published").length;
  const waiting = jobs.filter((j) => j.status === "pending_review").length;
  const newApplicants = applications.filter((a) => a.status === "applied").length;
  const totalApplications = applications.filter(
    (a) => a.status !== "withdrawn"
  ).length;

  const stats = [
    { number: live, label: "Live jobs" },
    { number: waiting, label: "Jobs waiting for review" },
    { number: newApplicants, label: "New applicants" },
    { number: totalApplications, label: "Total applications" },
  ];

  const status = company.verification_status as string;

  return (
    <>
      {greeting}

      {status === "verified" && (
        <div className={`${styles.banner} ${styles.bannerOk}`}>
          <strong>Your company is verified</strong>
          <p>Candidates see a Verified employer badge on your jobs.</p>
        </div>
      )}
      {status === "pending" && (
        <div className={`${styles.banner} ${styles.bannerWarn}`}>
          <strong>Your company is waiting for verification</strong>
          <p>
            Our team reviews every employer. Until then, candidates see
            &ldquo;Employer not yet verified&rdquo; next to your jobs.
          </p>
        </div>
      )}
      {status === "rejected" && (
        <div className={`${styles.banner} ${styles.bannerBad}`}>
          <strong>Your company was not approved</strong>
          <p>
            {company.rejection_reason
              ? `Reason: ${company.rejection_reason}`
              : "No reason was recorded."}{" "}
            Jobs cannot be published until your company is approved.
          </p>
          <Link href="/employer/company" className="btn btn-secondary">
            Review company profile
          </Link>
        </div>
      )}

      {jobsRes.error || appsRes.error ? (
        <div className={`${styles.banner} ${styles.bannerWarn}`}>
          <strong>We could not load your numbers</strong>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      ) : (
        <div className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <span className={styles.statNumber}>{stat.number}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </div>
          ))}
        </div>
      )}

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2>Quick actions</h2>
        </div>
        <div className={styles.actions}>
          <Link href="/employer/jobs/new" className="btn btn-primary">
            Post a job
          </Link>
          <Link href="/employer/jobs" className="btn btn-secondary">
            My jobs
          </Link>
          <Link href="/employer/company" className="btn btn-secondary">
            Company profile
          </Link>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2>Recent applicants</h2>
        </div>

        {applications.length === 0 ? (
          <div className={styles.empty}>
            <p>No one has applied yet. Applications will appear here.</p>
          </div>
        ) : (
          <ul className={styles.list}>
            {applications.slice(0, 5).map((application) => (
              <li key={application.id} className={styles.row}>
                <div>
                  <span className={styles.rowTitle}>
                    {application.applicant_name}
                  </span>
                  <span className={styles.rowMeta}>
                    {application.job_title || "Job"} · Applied on{" "}
                    {formatDate(application.created_at)}
                  </span>
                </div>
                <div className={styles.rowRight}>
                  <span
                    className={`${styles.badge} ${TONES[application.status] ?? ""}`}
                  >
                    {APPLICATION_STATUS_LABELS[application.status] ??
                      application.status}
                  </span>
                  <Link href={`/employer/jobs/${application.job_id}/applicants`}>
                    Review
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}