import Link from "next/link";
import {
  BPO_PROCESSES,
  EXPERIENCE_LEVELS,
  MARKET_TYPES,
} from "@/lib/constants";
import { formatSalaryRange, labelFor } from "@/lib/utils";
import styles from "./PublicJobs.module.css";

// The shape of one row from the safe public_jobs view
export type PublicJob = {
  id: string;
  title: string;
  description: string;
  process_type: string;
  market_type: string;
  location: string;
  experience_required: string;
  openings: number;
  salary_min: number;
  salary_max: number;
  salary_note: string | null;
  is_demo: boolean;
  published_at: string | null;
  company_name: string;
  company_verified: boolean;
};

// Shows a date like "16 Dec 2026". The time zone is fixed so the result
// never changes between the server and the browser.
export function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

// A short preview of the description
function snippet(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 180 ? `${clean.slice(0, 180).trimEnd()}...` : clean;
}

export default function JobCard({ job }: { job: PublicJob }) {
  const posted = formatDate(job.published_at);

  return (
    <li className={styles.card}>
      {job.is_demo && (
        <div className={styles.demoBanner}>
          DEMO JOB: this is a sample listing, not a real vacancy.
        </div>
      )}

      <div className={styles.cardBody}>
        <div className={styles.topRow}>
          <h2 className={styles.title}>
            <Link href={`/jobs/${job.id}`} className={styles.titleLink}>
              {job.title}
            </Link>
          </h2>
          <span className={styles.salary}>
            {formatSalaryRange(job.salary_min, job.salary_max)}
          </span>
        </div>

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

        <p className={styles.snippet}>{snippet(job.description)}</p>

        {job.salary_note && (
          <p className={styles.salaryNote}>{job.salary_note}</p>
        )}

        <div className={styles.cardFooter}>
          {posted && <p className={styles.footerMeta}>Posted {posted}</p>}
          <Link href={`/jobs/${job.id}`} className={styles.detailsLink}>
            View details
          </Link>
        </div>
      </div>
    </li>
  );
}