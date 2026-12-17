import Link from "next/link";
import styles from "./RoleChooser.module.css";

const options = [
  {
    role: "candidate",
    title: "I'm a job seeker",
    text: "Find BPO jobs in Bengaluru, apply in a few clicks and track every application.",
    points: [
      "Free for candidates",
      "Salary shown up front",
      "Track your applications",
    ],
    button: "Continue as a job seeker",
    iconClass: styles.iconBlue,
    icon: "M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c0-4 3.5-7 8-7s8 3 8 7",
  },
  {
    role: "employer",
    title: "I'm an employer",
    text: "Post BPO jobs, reach candidates and manage your hiring from one dashboard.",
    points: [
      "Every employer is reviewed by our team",
      "Post jobs with clear salary details",
      "Manage applicants in one place",
    ],
    button: "Continue as an employer",
    iconClass: styles.iconTeal,
    icon: "M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-5h6v5 M9 10h1 M14 10h1",
  },
];

export default function RoleChooser() {
  return (
    <section className={styles.hero}>
      <div className="container">
        <div className={styles.header}>
          <span className={styles.badge}>BPO hiring platform for Bengaluru</span>
          <h1>How would you like to use BPO Connect?</h1>
          <p>Choose your account type to sign up or log in.</p>
        </div>

        <div className={styles.grid}>
          {options.map((option) => (
            <div key={option.role} className={styles.card}>
              <span
                className={`${styles.iconBox} ${option.iconClass}`}
                aria-hidden="true"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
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
                    {point}
                  </li>
                ))}
              </ul>

              <div className={styles.actions}>
                <Link
                  href={`/signup?role=${option.role}`}
                  className={`btn btn-primary ${styles.fullBtn}`}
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
          ))}
        </div>
      </div>
    </section>
  );
}