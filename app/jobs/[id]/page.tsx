import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import {
  BPO_PROCESSES,
  EXPERIENCE_LEVELS,
  MARKET_TYPES,
} from "@/lib/constants";
import { formatSalaryRange, labelFor } from "@/lib/utils";
import { formatDate, type PublicJob } from "@/components/jobs/JobCard";
import styles from "@/components/jobs/JobDetails.module.css";

export const metadata: Metadata = {
  title: "Job Details",
  description: "BPO job details, with salary and experience requirements.",
};

// Job ids are UUIDs. Anything else cannot be a real job, so we skip the
// database and show "not found" straight away.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Runs on the server for every visit.
async function JobContent({ params }: { params: Promise<{ id: string }> }) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const { id } = await params;

  if (!UUID_PATTERN.test(id)) {
    notFound();
  }

  const supabase = await createClient();

  // Read ONLY from the safe public view: published jobs, no HR contact
  // details. A job that is not published simply is not found here.
  const { data, error } = await supabase
    .from("public_jobs")
    .select(
      "id, title, description, process_type, market_type, location, experience_required, openings, salary_min, salary_max, salary_note, is_demo, published_at, company_name, company_verified"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return (
      <div className={styles.empty}>
        <h1>We could not load this job</h1>
        <p>Please refresh the page or try again in a few minutes.</p>
        <Link href="/jobs" className="btn btn-secondary">
          Back to all jobs
        </Link>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const job = data as PublicJob;
  const posted = formatDate(job.published_at);

  return (
    <div className={styles.wrap}>
      <Link href="/jobs" className={styles.back}>
        &larr; Back to all jobs
      </Link>

      <article className={styles.card}>
        {job.is_demo && (
          <div className={styles.demoBanner}>
            DEMO JOB: this is a sample listing, not a real vacancy. Do not
            apply expecting a real job.
          </div>
        )}

        <div className={styles.body}>
          <h1 className={styles.title}>{job.title}</h1>

          <div className={styles.companyRow}>
            <span className={styles.company}>{job.company_name}</span>
            {job.company_verified ? (
              <span className={styles.verified}>Verified employer</span>
            ) : (
              <span className={styles.unverified}>
                Employer not yet verified
              </span>
            )}
          </div>

          <div className={styles.salaryBox}>
            <span className={styles.salaryLabel}>Salary</span>
            <span className={styles.salary}>
              {formatSalaryRange(job.salary_min, job.salary_max)}
            </span>
            {job.salary_note && (
              <p className={styles.salaryNote}>{job.salary_note}</p>
            )}
          </div>

          <ul className={styles.chips}>
            <li className={styles.chip}>
              {labelFor(BPO_PROCESSES, job.process_type)}
            </li>
            <li className={styles.chip}>
              {labelFor(MARKET_TYPES, job.market_type)}
            </li>
            <li className={styles.chip}>{job.location}</li>
            <li className={styles.chip}>
              Experience: {labelFor(EXPERIENCE_LEVELS, job.experience_required)}
            </li>
            <li className={styles.chip}>
              {job.openings} {job.openings === 1 ? "opening" : "openings"}
            </li>
          </ul>

          <h2 className={styles.sectionTitle}>About this job</h2>
          <p className={styles.description}>{job.description}</p>

          {posted && <p className={styles.footerMeta}>Posted {posted}</p>}

          {/* Temporary note. The real Apply button comes in the next step. */}
          <div className={styles.applyBox}>
            <strong>Applying is coming soon</strong>
            <p>
              Online applications through BPO Connect are not open yet. This
              job is shown for information only for now.
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}

export default function JobDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading job...</p>}>
          <JobContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}