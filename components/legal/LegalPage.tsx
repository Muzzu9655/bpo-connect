import { LEGAL, isDraft } from "@/lib/legal";
import styles from "./LegalPage.module.css";

// The shared frame for the Privacy Policy and the Terms of Service.
export default function LegalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <div className={styles.wrap}>
          {isDraft() && (
            <div className={styles.draft} role="note">
              DRAFT: this page has not been approved by a lawyer, or still has
              [BRACKETED] placeholders. Do not launch publicly until both are
              fixed.
            </div>
          )}

          <article className={styles.card}>
            <h1>{title}</h1>
            <p className={styles.meta}>
              Last updated: {LEGAL.lastUpdated} · Version {LEGAL.version}
            </p>
            <div className={styles.body}>{children}</div>
          </article>
        </div>
      </div>
    </main>
  );
}