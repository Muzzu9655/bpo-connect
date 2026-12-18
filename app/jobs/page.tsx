import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { BPO_PROCESSES } from "@/lib/constants";
import { findPlace } from "@/lib/cities";
import JobCard, { type PublicJob } from "@/components/jobs/JobCard";
import JobFilters from "@/components/jobs/JobFilters";
import CityLinks from "@/components/jobs/CityLinks";
import Pagination from "@/components/jobs/Pagination";
import styles from "@/components/jobs/PublicJobs.module.css";

export const metadata: Metadata = {
  title: "BPO Jobs in India",
  description:
    "Browse BPO jobs across India: voice, non-voice, chat and email, technical support and back-office roles, with salary details shown up front.",
};

// How many jobs appear on one page
const PAGE_SIZE = 10;

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

// Web addresses can repeat a value (?q=a&q=b). We use only the first one.
function first(value: string | string[] | undefined): string {
  const single = Array.isArray(value) ? value[0] : value;
  return (single ?? "").trim().slice(0, 100);
}

// Turns ?page=3 into the number 3. Anything odd becomes page 1.
function parsePage(value: string | string[] | undefined): number {
  const number = Number.parseInt(first(value), 10);
  if (!Number.isFinite(number) || number < 1) return 1;
  return Math.min(number, 1000);
}

// Makes sure characters like % and _ in a search are treated as plain text
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

// Runs on the server for every visit, because the results depend on the search.
async function JobsContent({ searchParams }: { searchParams: SearchParams }) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  const params = await searchParams;
  const q = first(params.q);
  const page = parsePage(params.page);

  // Ignore values that are not one of our real choices
  const requestedProcess = first(params.process);
  const process = BPO_PROCESSES.some((option) => option.value === requestedProcess)
    ? requestedProcess
    : "";
  const city = findPlace(first(params.city))?.slug ?? "";

  const hasFilters = Boolean(q || process || city);

  const supabase = await createClient();

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  // Read ONLY from the safe public view: published jobs, no HR contact details.
  let query = supabase
    .from("public_jobs")
    .select(
      "id, title, description, process_type, market_type, location, experience_required, openings, salary_min, salary_max, salary_note, is_demo, published_at, company_name, company_verified",
      { count: "exact" }
    )
    .order("published_at", { ascending: false, nullsFirst: false })
    .range(from, to);

  if (q) query = query.ilike("title", `%${escapeLike(q)}%`);
  if (process) query = query.eq("process_type", process);
  if (city) query = query.eq("city", city);

  const { data, count, error } = await query;

  // The database answers with this code when the page number is too high
  if (error?.code === "PGRST103") {
    return (
      <>
        <JobFilters q={q} process={process} city={city} hasFilters={hasFilters} />
        <div className={styles.empty}>
          <h2>That page does not exist</h2>
          <p>There are no jobs this far down the list.</p>
          <Link href="/jobs" className="btn btn-secondary">
            Back to the first page
          </Link>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <div className={styles.empty}>
        <h2>We could not load the jobs</h2>
        <p>Please refresh the page or try again in a few minutes.</p>
      </div>
    );
  }

  const jobs = (data ?? []) as PublicJob[];
  const total = count ?? jobs.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasDemo = jobs.some((job) => job.is_demo);

  return (
    <>
      <JobFilters q={q} process={process} city={city} hasFilters={hasFilters} />

      {!hasFilters && <CityLinks title="Browse by city" limit={12} />}

      {jobs.length === 0 ? (
        <div className={styles.empty}>
          {hasFilters ? (
            <>
              <h2>No jobs match your search</h2>
              <p>Try a different word, or remove some filters.</p>
              <Link href="/jobs" className="btn btn-secondary">
                Clear filters
              </Link>
            </>
          ) : (
            <>
              <h2>No jobs are live yet</h2>
              <p>
                We only show jobs that our team has reviewed. Please check
                back soon.
              </p>
            </>
          )}
        </div>
      ) : (
        <>
          <p className={styles.count}>
            {total} {total === 1 ? "job" : "jobs"} found
            {totalPages > 1
              ? ` · showing ${from + 1} to ${from + jobs.length}`
              : ""}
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

          <Pagination
            page={page}
            totalPages={totalPages}
            q={q}
            process={process}
            city={city}
          />
        </>
      )}
    </>
  );
}

export default function JobsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <div className={styles.pageHeader}>
          <h1>BPO jobs across India</h1>
          <p>
            Every job is reviewed by our team before it appears here, and
            salary details are shown up front.
          </p>
        </div>

        <Suspense fallback={<p>Loading jobs...</p>}>
          <JobsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}