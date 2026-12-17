import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import JobCard, { type PublicJob } from "@/components/jobs/JobCard";
import jobListStyles from "@/components/jobs/PublicJobs.module.css";
import styles from "@/components/home/HomeWelcome.module.css";

export const metadata: Metadata = {
  title: "Home",
  robots: { index: false },
};

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

// Runs on the server for every visit, because it depends on who is logged in.
async function HomeContent() {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Not logged in? Back to the two-option start page
  if (!user) {
    redirect("/");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle();

  const role = profile?.role as string | undefined;
  const firstName = (profile?.full_name ?? "").trim().split(" ")[0] || "there";

  const intro =
    role === "employer"
      ? "Post jobs, review applicants and manage your hiring."
      : role === "admin"
        ? "Review employers, jobs and reports."
        : "Find your next BPO job, or check on your applications.";

  // ----- Job seeker: the latest live jobs -----
  let latestJobs: PublicJob[] = [];
  if (role === "candidate") {
    const { data } = await supabase
      .from("public_jobs")
      .select(
        "id, title, description, process_type, market_type, location, experience_required, openings, salary_min, salary_max, salary_note, is_demo, published_at, company_name, company_verified"
      )
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(4);
    latestJobs = (data ?? []) as PublicJob[];
  }

  // ----- Employer: next steps -----
  let steps: {
    title: string;
    note: string;
    done: boolean;
    href: string;
    action: string;
  }[] = [];

  if (role === "employer") {
    const { data: company } = await supabase
      .from("companies")
      .select("id, verification_status")
      .eq("owner_id", user.id)
      .maybeSingle();

    const [jobsRes, newRes] = await Promise.all([
      supabase.from("jobs").select("id", { count: "exact", head: true }),
      supabase
        .from("applications")
        .select("id", { count: "exact", head: true })
        .eq("status", "applied"),
    ]);

    const jobCount = jobsRes.count ?? 0;
    const newCount = newRes.count ?? 0;
    const status = company?.verification_status as string | undefined;

    steps = [
      {
        title: "Add your company profile",
        note: company
          ? "Done. Keep your HR details up to date."
          : "Tell candidates and our team about your company.",
        done: Boolean(company),
        href: "/employer/company",
        action: company ? "Edit" : "Add now",
      },
      {
        title: "Get your company verified",
        note: !company
          ? "Add your company profile first."
          : status === "verified"
            ? "Your company is verified."
            : status === "rejected"
              ? "Not approved. Open your company profile to see why."
              : "Waiting for review by our team.",
        done: status === "verified",
        href: "/employer/company",
        action: "View status",
      },
      {
        title: "Post your first job",
        note:
          jobCount > 0
            ? `You have posted ${plural(jobCount, "job", "jobs")}.`
            : "Every job is reviewed by our team before it goes live.",
        done: jobCount > 0,
        href: "/employer/jobs/new",
        action: jobCount > 0 ? "Post another" : "Post a job",
      },
      {
        title: "Review your applicants",
        note:
          newCount > 0
            ? `${plural(newCount, "new applicant", "new applicants")} waiting.`
            : "New applications will appear here.",
        done: false,
        href: "/employer/jobs",
        action: "My jobs",
      },
    ];
  }

  return (
    <>
      <section className={styles.band}>
        <div className="container">
          <span className={styles.eyebrow}>Welcome back</span>
          <h1>Hello, {firstName}</h1>
          <p>{intro}</p>

          <div className={styles.actions}>
            {role === "candidate" && (
              <>
                <Link href="/jobs" className="btn btn-primary">
                  Find jobs
                </Link>
                <Link href="/candidate/applications" className="btn btn-secondary">
                  My applications
                </Link>
                <Link href="/dashboard" className="btn btn-secondary">
                  Dashboard
                </Link>
              </>
            )}
            {role === "employer" && (
              <>
                <Link href="/employer/jobs/new" className="btn btn-primary">
                  Post a job
                </Link>
                <Link href="/employer/jobs" className="btn btn-secondary">
                  My jobs
                </Link>
                <Link href="/dashboard" className="btn btn-secondary">
                  Dashboard
                </Link>
              </>
            )}
            {role === "admin" && (
              <Link href="/admin" className="btn btn-primary">
                Open admin area
              </Link>
            )}
            {!role && (
              <Link href="/dashboard" className="btn btn-primary">
                Dashboard
              </Link>
            )}
          </div>
        </div>
      </section>

      {role === "candidate" && (
        <section className="section section-grey">
          <div className="container">
            <div className={styles.blockHeader}>
              <h2>Latest BPO jobs</h2>
              <Link href="/jobs" className="btn btn-secondary">
                Browse all jobs
              </Link>
            </div>

            {latestJobs.length === 0 ? (
              <div className={styles.empty}>
                <h3>No jobs are live yet</h3>
                <p>
                  We only show jobs that our team has reviewed. Please check
                  back soon.
                </p>
              </div>
            ) : (
              <ul className={jobListStyles.list}>
                {latestJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {role === "employer" && (
        <section className="section section-grey">
          <div className="container">
            <div className={styles.blockHeader}>
              <h2>Your next steps</h2>
            </div>

            <ol className={styles.steps}>
              {steps.map((step, index) => (
                <li key={step.title} className={styles.step}>
                  <span
                    className={`${styles.stepMark} ${step.done ? styles.stepDone : ""}`}
                    aria-hidden="true"
                  >
                    {step.done ? "✓" : index + 1}
                  </span>
                  <div className={styles.stepBody}>
                    <span className={styles.stepTitle}>{step.title}</span>
                    <span className={styles.stepNote}>{step.note}</span>
                  </div>
                  <Link href={step.href} className={styles.stepAction}>
                    {step.action}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </>
  );
}

export default function HomePage() {
  return (
    <main>
      <Suspense
        fallback={
          <div className="container section">
            <p>Loading...</p>
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </main>
  );
}