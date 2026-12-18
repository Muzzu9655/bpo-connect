import Link from "next/link";
import styles from "./RoleChooser.module.css";

type Option = {
  role: "candidate" | "employer";
  tone: "light" | "dark";
  title: string;
  text: string;
  points: string[];
  button: string;
  icon: string;
};

// The two sides of the platform. Edit the text here to change the cards.
const options: Option[] = [
  {
    role: "candidate",
    tone: "light",
    title: "I'm a job seeker",
    text: "Find BPO jobs, apply in a few clicks and track every application.",
    points: [
      "Free for job seekers",
      "Salary shown on every job",
      "Track all your applications",
    ],
    button: "Continue as a job seeker",
    icon: "M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c0-4 3.5-7 8-7s8 3 8 7",
  },
  {
    role: "employer",
    tone: "dark",
    title: "I'm an employer",
    text: "Post BPO jobs, reach candidates and manage your hiring in one place.",
    points: [
      "Employers are reviewed by our team",
      "Post jobs with clear salary details",
      "Manage applicants in one place",
    ],
    button: "Continue as an employer",
    icon: "M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-5h6v5 M9 10h1 M14 10h1",
  },
];

// Short promises under the cards. Each one is a feature that exists today.
const trust = [
  "Every job is reviewed before it goes live",
  "Salary shown on every job",
  "Suspicious jobs can be reported",
  "Free for job seekers",
];

function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="var(--teal-500)" />
      <path
        d="M7 12.5l3.2 3.2L17 9"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function RoleChooser() {
  return (
    <section className={styles.hero}>
      <div className={styles.glow} aria-hidden="true" />

      <div className={`container ${styles.inner}`}>
        <div className={styles.header}>
          <span className="eyebrow">BPO hiring platform for India</span>
          <h1>
            Hire and get hired in BPO,{" "}
            <span className="gradient-text">with no guesswork</span>
          </h1>
          <p className={styles.lead}>
            BPO Connect is a recruitment platform where every job is reviewed
            by our team before it goes live, and every job shows its salary up
            front.
          </p>
        </div>

        <div className={styles.grid}>
          {options.map((option) => {
            const dark = option.tone === "dark";
            return (
              <div
                key={option.role}
                className={`${styles.card} ${dark ? styles.dark : styles.light}`}
              >
                <span
                  className={`${styles.iconBox} ${dark ? styles.iconDark : styles.iconLight}`}
                  aria-hidden="true"
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                    <path
                      d={option.icon}
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>

                <h2 className={styles.title}>{option.title}</h2>
                <p className={styles.text}>{option.text}</p>

                <ul className={styles.points}>
                  {option.points.map((point) => (
                    <li key={point} className={styles.point}>
                      <Tick />
                      {point}
                    </li>
                  ))}
                </ul>

                <div className={styles.actions}>
                  <Link
                    href={`/signup?role=${option.role}`}
                    className={
                      dark
                        ? `btn btn-lg ${styles.btnLight} ${styles.fullBtn}`
                        : `btn btn-primary btn-lg ${styles.fullBtn}`
                    }
                  >
                    {option.button}
                  </Link>
                  <Link
                    href={`/login?role=${option.role}`}
                    className={styles.loginLink}
                  >
                    Already have an account? Log in
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <ul className={styles.trust}>
          {trust.map((item) => (
            <li key={item} className={styles.trustItem}>
              <Tick />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}