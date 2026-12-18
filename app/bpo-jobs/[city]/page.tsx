import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { CITIES, REMOTE, findPlace, placeTitle } from "@/lib/cities";
import JobCard, { type PublicJob } from "@/components/jobs/JobCard";
import CityLinks from "@/components/jobs/CityLinks";
import styles from "@/components/jobs/PublicJobs.module.css";

// Every city page is known in advance, so the title needs no database call.
export function generateStaticParams() {
  return [REMOTE, ...CITIES].map((place) => ({ city: place.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ city: string }>;
}): Promise<Metadata> {
  const { city } = await params;
  const place = findPlace(city);

  if (!place) {
    return {
      title: "Page not found",
      robots: { index: false, follow: false },
    };
  }

  const heading = placeTitle(place.slug);
  return {
    title: heading,
    description: `${heading}: voice, non-voice, chat and email, technical support and back-office roles, reviewed by our team with salary details shown up front.`,
    alternates: { canonical: `/bpo-jobs/${place.slug}` },
  };
}

// Runs on the server for every visit.
async function CityContent({ params }: { params: Promise<{ city: string }> }) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const { city: slug } = await params;
  const place = findPlace(slug);

  if (!place) {
    notFound();
  }

  const supabase = await createClient();

  // Read ONLY from the safe public view: published jobs, no HR contact details.
  const { data, count, error } = await supabase
    .from("public_jobs")
    .select(
      "id, title, description, process_type, market_type, location, experience_required, openings, salary_min, salary_max, salary_note, is_demo, published_at, company_name, company_verified",
      { count: "exact" }
    )
    .eq("city", place.slug)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(20);

  const heading = placeTitle(place.slug);
  const jobs = (data ?? []) as PublicJob[];
  const total = count ?? jobs.length;
  const hasDemo = jobs.some((job) => job.is_demo);

  return (
    <>
      <div className={styles.pageHeader}>
        <h1>{heading}</h1>
        <p>
          Every job is reviewed by our team before it appears here, and salary
          details are shown up front.
        </p>
      </div>

      {error ? (
        <div className={styles.empty}>
          <h2>We could not load the jobs</h2>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      ) : jobs.length === 0 ? (
        <div className={styles.empty}>
          <h2>No jobs are live here yet</h2>
          <p>
            We only show jobs that our team has reviewed. Try another city or
            see all jobs.
          </p>
          <Link href="/jobs" className="btn btn-secondary">
            See all jobs
          </Link>
        </div>
      ) : (
        <>
          <p className={styles.count}>
            {total} {total === 1 ? "job" : "jobs"} found
          </p>

          {hasDemo && (
            <div className={styles.demoNotice} role="note">
              Some of these listings are demo jobs. They are samples, not real
              vacancies, and are clearly marked.
            </div>
          )}

          <ul className={styles.list}>
            {jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </ul>

          <p style={{ marginTop: "1.5rem" }}>
            <Link href={`/jobs?city=${place.slug}`} className="btn btn-secondary">
              Search and filter jobs in this city
            </Link>
          </p>
        </>
      )}

      <div style={{ marginTop: "2.5rem" }}>
        <CityLinks current={place.slug} limit={14} title="Other cities" />
      </div>
    </>
  );
}

export default function CityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading jobs...</p>}>
          <CityContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}