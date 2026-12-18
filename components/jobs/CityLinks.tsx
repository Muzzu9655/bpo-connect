import Link from "next/link";
import { CITIES, REMOTE } from "@/lib/cities";
import styles from "./CityLinks.module.css";

// A row of links to the city pages, for example "Hyderabad".
export default function CityLinks({
  current,
  limit,
  title,
}: {
  current?: string;
  limit?: number;
  title?: string;
}) {
  const places = [REMOTE, ...CITIES].filter((place) => place.slug !== current);
  const shown = limit ? places.slice(0, limit) : places;

  return (
    <nav className={styles.wrap} aria-label="Browse jobs by city">
      {title && <p className={styles.title}>{title}</p>}
      <ul className={styles.list}>
        {shown.map((place) => (
          <li key={place.slug}>
            <Link href={`/bpo-jobs/${place.slug}`} className={styles.link}>
              {place.slug === REMOTE.slug ? "Remote" : place.name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}