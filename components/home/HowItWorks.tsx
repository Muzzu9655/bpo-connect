import Link from "next/link";
import styles from "./HowItWorks.module.css";

// Steps for job seekers. Edit the text here to change the section.
const candidateSteps = [
  {
    title: "Create your free profile",
    text: "Sign up, verify your email and add your city, experience and preferred BPO process.",
  },
  {
    title: "Upload your resume",
    text: "Add your resume as a PDF so employers can review your background.",
  },
  {
    title: "Browse and apply",
    text: "Search jobs by process and location, check the salary details, and apply in a few clicks.",
  },
  {
    title: "Track your applications",
    text: "See the status of every application from your dashboard.",
  },
];

// Steps for employers
const employerSteps = [
  {
    title: "Register your company",
    text: "Create an employer account and add your company and HR contact details.",
  },
  {
    title: "Get reviewed by our team",
    text: "Our admin team reviews every employer before the company is marked as verified.",
  },
  {
    title: "Post your openings",
    text: "Add job details with clear salary and experience requirements. Each job is reviewed before it goes live.",
  },
  {
    title: "Hire the right people",
    text: "Review applicants and manage your hiring from one dashboard.",
  },
];

type Step = { title: string; text: string };

// One card with a heading, numbered steps and a button
function Track({
  label,
  heading,
  steps,
  buttonText,
  buttonHref,
  buttonClass,
}: {
  label: string;
  heading: string;
  steps: Step[];
  buttonText: string;
  buttonHref: string;
  buttonClass: string;
}) {
  return (
    <div className={styles.card}>
      <span className={styles.label}>{label}</span>
      <h3 className={styles.cardTitle}>{heading}</h3>

      <ol className={styles.steps}>
        {steps.map((step, index) => (
          <li key={step.title} className={styles.step}>
            <span className={styles.number}>{index + 1}</span>
            <div>
              <strong className={styles.stepTitle}>{step.title}</strong>
              <p className={styles.stepText}>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <Link href={buttonHref} className={buttonClass}>
        {buttonText}
      </Link>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className={`section section-grey ${styles.section}`}
    >
      <div className="container">
        <div className={styles.header}>
          <h2>How BPO Connect works</h2>
          <p>
            A simple process for job seekers and for companies that are hiring.
          </p>
        </div>

        <div className={styles.grid}>
          <Track
            label="For candidates"
            heading="Get hired in four steps"
            steps={candidateSteps}
            buttonText="Create Free Account"
            buttonHref="/signup"
            buttonClass="btn btn-primary"
          />
          <Track
            label="For employers"
            heading="Hire with confidence"
            steps={employerSteps}
            buttonText="Register Your Company"
            buttonHref="/signup?role=employer"
            buttonClass="btn btn-secondary"
          />
        </div>
      </div>
    </section>
  );
}