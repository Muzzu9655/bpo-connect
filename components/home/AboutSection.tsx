import styles from "./AboutSection.module.css";

// The four principles. Each "icon" is a simple line drawing (an SVG path).
// Edit the text here to change the cards.
const principles = [
  {
    title: "Free for candidates",
    text: "Creating a profile, browsing jobs and applying never costs a candidate anything.",
    icon: "M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c0-4 3.5-7 8-7s8 3 8 7",
  },
  {
    title: "Salary transparency",
    text: "Every job is meant to show its salary range and experience needs up front, so you know what to expect before you apply.",
    icon: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6z",
  },
  {
    title: "Employer review",
    text: "Our admin team reviews employers and job listings. Employers cannot approve themselves.",
    icon: "M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z",
  },
  {
    title: "Report suspicious jobs",
    text: "If a vacancy looks wrong, you can report it and our team will look into it.",
    icon: "M6 4v16 M6 5h11l-2 4 2 4H6",
  },
];

export default function AboutSection() {
  return (
    <section id="about" className={`section ${styles.section}`}>
      <div className={`container ${styles.inner}`}>
        {/* Left side: the mission */}
        <div className={styles.intro}>
          <span className={styles.label}>About BPO Connect</span>
          <h2>A more trustworthy way to find and fill BPO jobs</h2>
          <p>
            BPO Connect is a recruitment consultancy and digital hiring
            platform. We connect people looking for BPO careers with companies
            that are hiring, starting in Bengaluru.
          </p>
          <p>
            We cover voice, non-voice, chat and email, technical support and
            back-office processes, for both domestic and international
            clients.
          </p>
          <p className={styles.note}>
            Fake vacancies and hidden salaries are common problems in job
            hunting. We are building BPO Connect to take them seriously.
          </p>
        </div>

        {/* Right side: the four principles */}
        <ul className={styles.grid}>
          {principles.map((item) => (
            <li key={item.title} className={styles.card}>
              <span className={styles.iconBox} aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d={item.icon}
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3 className={styles.cardTitle}>{item.title}</h3>
              <p className={styles.cardText}>{item.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}