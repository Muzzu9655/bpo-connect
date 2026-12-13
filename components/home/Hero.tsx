import Link from "next/link";
import styles from "./Hero.module.css";

// The BPO career types we will support. Edit this list to change the panel.
const processes = [
  {
    name: "Voice Process",
    detail: "Customer support and sales calls",
  },
  {
    name: "Non-Voice Process",
    detail: "Data, documentation and processing work",
  },
  {
    name: "Chat & Email Support",
    detail: "Help customers in writing, in real time",
  },
  {
    name: "Technical Support",
    detail: "Solve product and IT problems",
  },
  {
    name: "Back-office Operations",
    detail: "Behind-the-scenes business support",
  },
];

// Short promises shown under the buttons
const highlights = [
  "Free for candidates",
  "Domestic and international processes",
  "Starting in Bengaluru",
];

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={`container ${styles.inner}`}>
        {/* Left side: message and buttons */}
        <div className={styles.content}>
          <span className={styles.badge}>BPO hiring platform for Bengaluru</span>

          <h1 className={styles.title}>
            Find your next <span className={styles.accent}>BPO job</span> in
            Bengaluru
          </h1>

          <p className={styles.lead}>
            BPO Connect brings job seekers and BPO employers together. Create a
            free profile, browse openings and apply, with no fees for
            candidates.
          </p>

          <div className={styles.buttons}>
            <Link href="/jobs" className="btn btn-primary">
              Browse Jobs
            </Link>
            <Link href="/signup" className="btn btn-secondary">
              Create Free Account
            </Link>
          </div>

          <p className={styles.employerLine}>
            Hiring for your company?{" "}
            <Link href="/signup?role=employer">Register as an employer</Link>
          </p>

          <ul className={styles.highlights}>
            {highlights.map((item) => (
              <li key={item} className={styles.highlight}>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="11" fill="var(--teal-500)" />
                  <path
                    d="M7 12.5l3.2 3.2L17 9"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Right side: the career types panel */}
        <aside className={styles.panel} aria-label="BPO career types">
          <h2 className={styles.panelTitle}>Explore BPO career paths</h2>
          <p className={styles.panelText}>
            Whatever your experience level, there is a BPO process to start
            from.
          </p>

          <ul className={styles.processList}>
            {processes.map((process) => (
              <li key={process.name} className={styles.process}>
                <span className={styles.processDot} aria-hidden="true" />
                <div>
                  <strong className={styles.processName}>{process.name}</strong>
                  <span className={styles.processDetail}>{process.detail}</span>
                </div>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}