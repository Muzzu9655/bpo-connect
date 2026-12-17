import Link from "next/link";
import styles from "./Pagination.module.css";

// Page numbers under the jobs list. The search and filters are kept in
// every link, so moving to the next page never loses them.
export default function Pagination({
  page,
  totalPages,
  q,
  process,
  location,
}: {
  page: number;
  totalPages: number;
  q: string;
  process: string;
  location: string;
}) {
  if (totalPages <= 1) return null;

  function hrefFor(target: number): string {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (process) params.set("process", process);
    if (location) params.set("location", location);
    if (target > 1) params.set("page", String(target));
    const query = params.toString();
    return query ? `/jobs?${query}` : "/jobs";
  }

  // Show the first page, the last page and the pages around this one
  const wanted = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const numbers = [...wanted]
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);

  const items: (number | string)[] = [];
  numbers.forEach((n, index) => {
    if (index > 0 && n - numbers[index - 1] > 1) items.push(`gap-${n}`);
    items.push(n);
  });

  return (
    <nav className={styles.nav} aria-label="Pagination">
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} className={styles.item} rel="prev">
          Previous
        </Link>
      ) : (
        <span className={styles.disabled}>Previous</span>
      )}

      {items.map((item) =>
        typeof item === "string" ? (
          <span key={item} className={styles.gap} aria-hidden="true">
            …
          </span>
        ) : item === page ? (
          <span key={item} className={styles.current} aria-current="page">
            {item}
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            className={styles.item}
            aria-label={`Page ${item}`}
          >
            {item}
          </Link>
        )
      )}

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} className={styles.item} rel="next">
          Next
        </Link>
      ) : (
        <span className={styles.disabled}>Next</span>
      )}
    </nav>
  );
}