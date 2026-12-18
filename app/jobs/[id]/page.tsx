import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import {
  BPO_PROCESSES,
  EXPERIENCE_LEVELS,
  MARKET_TYPES,
} from "@/lib/constants";
import { APPLICATION_STATUS_LABELS } from "@/lib/application-status";
import { formatSalaryRange, labelFor } from "@/lib/utils";
import { formatDate, type PublicJob } from "@/components/jobs/JobCard";
import ApplyForm from "@/components/jobs/ApplyForm";
import ReportJobForm from "@/components/jobs/ReportJobForm";
import styles from "@/components/jobs/JobDetails.module.css";
import applyStyles from "@/components/jobs/Apply.module.css";
import reportStyles from "@/components/jobs/ReportJob.module.css";


// Each job gets its own title and description for Google and for sharing.
// Demo jobs are marked "noindex" so sample listings never appear on Google.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const missing: Metadata = {
    title: "Job not found",
    robots: { index: false, follow: false },
  };

  if (!UUID_PATTERN.test(id)) return missing;

  try {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("public_jobs")
      .select(
        "title, description, location, salary_min, salary_max, is_demo, company_name"
      )
      .eq("id", id)
      .maybeSingle();

    if (!data) return missing;

    const intro = `${data.title} at ${data.company_name} in ${data.location}. ${formatSalaryRange(data.salary_min, data.salary_max)}. `;
    const body = data.description.replace(/\s+/g, " ").trim();
    const full = `${intro}${body}`;
    const description =
      full.length > 160 ? `${full.slice(0, 157).trimEnd()}...` : full;

    return {
      title: data.is_demo
        ? `Demo: ${data.title}`
        : `${data.title} at ${data.company_name}`,
      description,
      alternates: { canonical: `/jobs/${id}` },
      robots: data.is_demo ? { index: false, follow: false } : undefined,
    };
  } catch {
    return {
      title: "Job Details",
      description: "BPO job details, with salary and experience requirements.",
    };
  }
}



// Job ids are UUIDs. Anything else cannot be a real job, so we skip the
// database and show "not found" straight away.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Decides what to show in the apply area, depending on who is looking.
async function ApplySection({ job }: { job: PublicJob }) {
  // Demo jobs are samples, so nobody can apply
  if (job.is_demo) {
    return (
      <div className={`${applyStyles.box} ${applyStyles.warn}`}>
        <strong>Applications are closed for demo jobs</strong>
        <p>
          This is a sample listing, not a real vacancy, so no one can apply
          to it.
        </p>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in
  if (!user) {
    return (
      <div className={applyStyles.box}>
        <strong>Log in to apply</strong>
        <p>
          Create a free candidate account or log in, then come back to this
          page to apply.
        </p>
        <div className={applyStyles.actions}>
          <Link href="/login" className="btn btn-primary">
            Log in
          </Link>
          <Link href="/signup" className="btn btn-secondary">
            Create free account
          </Link>
        </div>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, phone")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    return (
      <div className={`${applyStyles.box} ${applyStyles.warn}`}>
        <strong>We could not check your account</strong>
        <p>Please refresh the page or try again in a few minutes.</p>
      </div>
    );
  }

  // Employers and admins cannot apply
  if (profile.role !== "candidate") {
    return (
      <div className={applyStyles.box}>
        <strong>Employer accounts cannot apply</strong>
        <p>Log in with a job seeker account to apply for jobs.</p>
      </div>
    );
  }

  // Already applied? Show the current status.
  const { data: existing } = await supabase
    .from("applications")
    .select("status, created_at")
    .eq("job_id", job.id)
    .eq("candidate_id", user.id)
    .maybeSingle();

  if (existing) {
    return (
      <div className={`${applyStyles.box} ${applyStyles.success}`}>
        <strong>You have applied for this job</strong>
        <p>
          Status:{" "}
          {APPLICATION_STATUS_LABELS[existing.status] ?? existing.status}
          {" · "}Applied on {formatDate(existing.created_at)}
        </p>
      </div>
    );
  }

  // Employers need a name and a phone number to contact the candidate
  const nameOk = (profile.full_name ?? "").trim().length >= 2;
  const phoneOk = Boolean(profile.phone);

  if (!nameOk || !phoneOk) {
    return (
      <div className={`${applyStyles.box} ${applyStyles.warn}`}>
        <strong>Complete your profile to apply</strong>
        <p>
          Employers need your name and phone number to contact you. Please
          add them to your profile, then come back to apply.
        </p>
        <div className={applyStyles.actions}>
          <Link href="/candidate/profile" className="btn btn-primary">
            Complete my profile
          </Link>
        </div>
      </div>
    );
  }

  return <ApplyForm jobId={job.id} jobTitle={job.title} />;
}

// Decides whether to show the "Report this job" area.
async function ReportSection({ job }: { job: PublicJob }) {
  // A demo job is a sample, so there is nothing to report
  if (job.is_demo) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in: point to the login page
  if (!user) {
    return (
      <div className={reportStyles.wrap}>
        <p className={reportStyles.loginNote}>
          See something wrong with this job?{" "}
          <Link href="/login">Log in</Link> to report it.
        </p>
      </div>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  // Only job seekers can report
  if (profile?.role !== "candidate") return null;

  // Reporters cannot read the reports table, so we ask a small database
  // function whether this person has already reported this job.
  const { data: alreadyReported } = await supabase.rpc("has_reported_job", {
    p_job_id: job.id,
  });

  if (alreadyReported === true) {
    return (
      <div className={reportStyles.wrap}>
        <div className={reportStyles.thanks} role="status">
          <strong>You have reported this job</strong>
          <p>Thank you. Our team will look into it.</p>
        </div>
      </div>
    );
  }

  return <ReportJobForm jobId={job.id} />;
}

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

          <Suspense fallback={<p>Checking your account...</p>}>
            <ApplySection job={job} />
          </Suspense>

          <Suspense fallback={null}>
            <ReportSection job={job} />
          </Suspense>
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