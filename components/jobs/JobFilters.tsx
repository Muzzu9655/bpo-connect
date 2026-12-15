import Link from "next/link";
import { BPO_PROCESSES } from "@/lib/constants";
import styles from "./PublicJobs.module.css";

export default function JobFilters({
  q,
  process,
  location,
  hasFilters,
}: {
  q: string;
  process: string;
  location: string;
  hasFilters: boolean;
}) {
  return (
    <form method="get" action="/jobs" className={styles.filters}>
      <div className={styles.filterGrid}>
        <div>
          <label htmlFor="q" className={styles.filterLabel}>
            Search by job title
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={100}
            placeholder="For example: customer support"
            className={styles.filterInput}
          />
        </div>

        <div>
          <label htmlFor="process" className={styles.filterLabel}>
            BPO process
          </label>
          <select
            id="process"
            name="process"
            defaultValue={process}
            className={styles.filterInput}
          >
            <option value="">All processes</option>
            {BPO_PROCESSES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="location" className={styles.filterLabel}>
            Location
          </label>
          <input
            id="location"
            name="location"
            type="text"
            defaultValue={location}
            maxLength={100}
            placeholder="For example: Whitefield"
            className={styles.filterInput}
          />
        </div>
      </div>

      <div className={styles.filterButtons}>
        <button type="submit" className="btn btn-primary">
          Search jobs
        </button>
        {hasFilters && (
          <Link href="/jobs" className={styles.clearLink}>
            Clear filters
          </Link>
        )}
      </div>
    </form>
  );
}