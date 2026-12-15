import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  BPO_PROCESSES,
  EXPERIENCE_LEVELS,
  JOB_STATUS_LABELS,
} from "@/lib/constants";
import { APPLICATION_STATUS_LABELS } from "@/lib/application-status";
import { labelFor } from "@/lib/utils";
import { formatDate } from "@/components/jobs/JobCard";
import ApplicantActions from "@/components/jobs/ApplicantActions";
import styles from "@/components/jobs/Applicants.module.css";
import formStyles from "@/components/forms/AuthForm.module.css";

export const metadata: Metadata = {
  title: "Applicants",
  robots: { index: false },
};

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

// Runs on the server for every visit, because it depends on who is logged in.
async function ApplicantsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const { id } = await params;

  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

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

  // Only employers have an applicants page
  if (profile?.role !== "employer") {
    redirect("/dashboard");
  }

  // The database returns this job only if it belongs to the employer's own
  // company. Anyone else's job simply comes back empty, so it is "not found".
  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select("id, title, status, location")
    .eq("id", id)
    .maybeSingle();

  if (jobError) {
    return (
      <div className={formStyles.wrap}>
        <div className={`${formStyles.card} ${formStyles.successBox}`}>
          <h1>We could not load this job</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  if (!job) {
    notFound();
  }

  // Again, the database returns only applications to this employer's jobs
  const { data: applications, error } = await supabase
    .from("applications")
    .select(
      "id, candidate_id, status, cover_note, created_at, applicant_name, applicant_email, applicant_phone, applicant_city, applicant_experience, applicant_process, applicant_has_resume"
    )
    .eq("job_id", job.id)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <div className={formStyles.wrap}>
        <div className={`${formStyles.card} ${formStyles.successBox}`}>
          <h1>We could not load the applicants</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <Link href="/employer/jobs" className={styles.back}>
        &larr; Back to my jobs
      </Link>

      <div className={styles.header}>
        <h1>Applicants</h1>
        <p className={styles.sub}>
          {job.title} · {job.location} ·{" "}
          {JOB_STATUS_LABELS[job.status] ?? job.status}
        </p>
      </div>

      <p className={styles.privacy}>
        Candidates shared these details by applying to your job. Please use
        them only for hiring, and keep them private.
      </p>

      {applications.length === 0 ? (
        <div className={styles.empty}>
          <h2>No applicants yet</h2>
          <p>
            When candidates apply to this job, they will appear here.
          </p>
        </div>
      ) : (
        <>
          <p className={styles.count}>
            {applications.length}{" "}
            {applications.length === 1 ? "application" : "applications"}
          </p>

          <ul className={styles.list}>
            {applications.map((application) => (
              <li key={application.id} className={styles.card}>
                <div className={styles.top}>
                  <h2 className={styles.name}>{application.applicant_name}</h2>
                  <span
                    className={`${styles.badge} ${badgeClass[application.status] ?? ""}`}
                  >
                    {APPLICATION_STATUS_LABELS[application.status] ??
                      application.status}
                  </span>
                </div>

                <dl className={styles.details}>
                  <div className={styles.detail}>
                    <dt>Email</dt>
                    <dd>
                      {application.applicant_email ? (
                        <a href={`mailto:${application.applicant_email}`}>
                          {application.applicant_email}
                        </a>
                      ) : (
                        "Not provided"
                      )}
                    </dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>Phone</dt>
                    <dd>
                      {application.applicant_phone ? (
                        <a href={`tel:${application.applicant_phone}`}>
                          {application.applicant_phone}
                        </a>
                      ) : (
                        "Not provided"
                      )}
                    </dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>City</dt>
                    <dd>{application.applicant_city || "Not provided"}</dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>Experience</dt>
                    <dd>
                      {labelFor(EXPERIENCE_LEVELS, application.applicant_experience) ||
                        "Not provided"}
                    </dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>Preferred process</dt>
                    <dd>
                      {labelFor(BPO_PROCESSES, application.applicant_process) ||
                        "Not provided"}
                    </dd>
                  </div>
                </dl>

                <p className={styles["applied-on"]}>
                  Applied on {formatDate(application.created_at)}
                </p>

                {application.cover_note && (
                  <p className={styles.note}>
                    Note from the candidate: {application.cover_note}
                  </p>
                )}

                <ApplicantActions
                  applicationId={application.id}
                  candidateId={application.candidate_id}
                  status={application.status}
                  hasResume={application.applicant_has_resume}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function ApplicantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading applicants...</p>}>
          <ApplicantsContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}