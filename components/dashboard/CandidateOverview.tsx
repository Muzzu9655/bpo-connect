import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { APPLICATION_STATUS_LABELS } from "@/lib/application-status";
import { formatDate } from "@/components/jobs/JobCard";
import styles from "./Dashboard.module.css";

type ProfileData = {
  full_name: string | null;
  phone: string | null;
  city: string | null;
  experience_level: string | null;
  preferred_process: string | null;
  resume_path: string | null;
};

// Badge colour for each application status
const TONES: Record<string, string> = {
  applied: styles.blue,
  reviewing: styles.blue,
  shortlisted: styles.teal,
  interview: styles.teal,
  hired: styles.green,
  rejected: styles.red,
  withdrawn: styles.grey,
};

const IN_PROGRESS = ["applied", "reviewing", "shortlisted", "interview"];
const ADVANCED = ["shortlisted", "interview"];

export default async function CandidateOverview({
  userId,
  firstName,
  profile,
}: {
  userId: string;
  firstName: string;
  profile: ProfileData;
}) {
  const supabase = await createClient();

  // The database returns only this candidate's own applications
  const { data, error } = await supabase
    .from("applications")
    .select("id, job_id, job_title, company_name, status, created_at")
    .eq("candidate_id", userId)
    .order("created_at", { ascending: false })
    .limit(200);

  const applications = data ?? [];
  const inProgress = applications.filter((a) => IN_PROGRESS.includes(a.status)).length;
  const advanced = applications.filter((a) => ADVANCED.includes(a.status)).length;
  const hired = applications.filter((a) => a.status === "hired").length;

  // How complete is the profile?
  const checks = [
    { label: "full name", done: (profile.full_name ?? "").trim().length >= 2 },
    { label: "phone number", done: Boolean(profile.phone) },
    { label: "city", done: Boolean(profile.city) },
    { label: "experience level", done: Boolean(profile.experience_level) },
    { label: "preferred BPO process", done: Boolean(profile.preferred_process) },
    { label: "resume (PDF)", done: Boolean(profile.resume_path) },
  ];
  const percent = Math.round(
    (checks.filter((c) => c.done).length / checks.length) * 100
  );
  const missing = checks.filter((c) => !c.done).map((c) => c.label);

  const stats = [
    { number: applications.length, label: "Applications sent" },
    { number: inProgress, label: "In progress" },
    { number: advanced, label: "Shortlisted or interview" },
    { number: hired, label: "Hired" },
  ];

  return (
    <>
      <div className={styles.greeting}>
        <h1>Welcome back, {firstName}</h1>
        <p>Here is a summary of your job search.</p>
      </div>

      {error ? (
        <div className={`${styles.banner} ${styles.bannerWarn}`}>
          <strong>We could not load your applications</strong>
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
          <h2>Your profile is {percent}% complete</h2>
          <Link href="/candidate/profile" className="btn btn-secondary">
            {percent === 100 ? "Edit profile" : "Update profile"}
          </Link>
        </div>
        <div className={styles.progress} aria-hidden="true">
          <div className={styles.progressFill} style={{ width: `${percent}%` }} />
        </div>
        <p className={styles.panelText} style={{ marginBottom: 0 }}>
          {missing.length === 0
            ? "Great. Employers can see a complete picture of your background."
            : `Still to add: ${missing.join(", ")}. A complete profile helps employers contact you.`}
        </p>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2>Recent applications</h2>
          {applications.length > 0 && (
            <Link href="/candidate/applications">View all</Link>
          )}
        </div>

        {applications.length === 0 ? (
          <div className={styles.empty}>
            <p>You have not applied to any jobs yet.</p>
            <Link href="/jobs" className="btn btn-primary">
              Find jobs
            </Link>
          </div>
        ) : (
          <ul className={styles.list}>
            {applications.slice(0, 3).map((application) => (
              <li key={application.id} className={styles.row}>
                <div>
                  <span className={styles.rowTitle}>
                    {application.job_title || "Job"}
                  </span>
                  <span className={styles.rowMeta}>
                    {application.company_name} · Applied on{" "}
                    {formatDate(application.created_at)}
                  </span>
                </div>
                <span className={`${styles.badge} ${TONES[application.status] ?? ""}`}>
                  {APPLICATION_STATUS_LABELS[application.status] ??
                    application.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}