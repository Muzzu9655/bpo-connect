import Link from "next/link";
import styles from "./CtaSection.module.css";

// What each block says. Edit the text here to change the section.
const candidateBenefits = [
  "Create a free profile in minutes",
  "Upload your resume as a PDF",
  "Apply to jobs and track every application",
];

const employerBenefits = [
  "Register your company and HR contact details",
  "Employers are reviewed by our admin team",
  "Post jobs with clear salary and experience details",
];

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

export default function CtaSection() {
  return (
    <section className="section section-navy">
      <div className="container">
        <div className={styles.header}>
          <h2>Ready to get started?</h2>
          <p>Choose the option that fits you. It takes only a few minutes.</p>
        </div>

        <div className={styles.grid}>
          {/* Candidate block */}
          <div className={`${styles.card} ${styles.light}`}>
            <span className={styles.label}>For candidates</span>
            <h3 className={styles.title}>Looking for a BPO job?</h3>
            <p className={styles.text}>
              Join BPO Connect for free and apply to BPO openings in Bengaluru.
            </p>

            <ul className={styles.list}>
              {candidateBenefits.map((item) => (
                <li key={item} className={styles.item}>
                  <CheckIcon />
                  {item}
                </li>
              ))}
            </ul>

            <div className={styles.actions}>
              <Link href="/signup" className="btn btn-primary">
                Create Free Account
              </Link>
              <Link href="/login" className={styles.textLink}>
                Already registered? Login
              </Link>
            </div>
          </div>

          {/* Employer block */}
          <div className={`${styles.card} ${styles.dark}`}>
            <span className={styles.label}>For employers</span>
            <h3 className={styles.title}>Hiring for your BPO process?</h3>
            <p className={styles.text}>
              Register your company to post jobs and find candidates for voice,
              non-voice, chat, technical support and back-office roles.
            </p>

            <ul className={styles.list}>
              {employerBenefits.map((item) => (
                <li key={item} className={styles.item}>
                  <CheckIcon />
                  {item}
                </li>
              ))}
            </ul>

            <div className={styles.actions}>
              <Link href="/signup?role=employer" className="btn btn-secondary">
                Register Your Company
              </Link>
              <Link href="/login?role=employer" className={styles.textLink}>
                Employer Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}