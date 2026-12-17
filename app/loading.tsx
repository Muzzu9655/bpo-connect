import styles from "@/components/layout/StatusPage.module.css";

export default function Loading() {
  return (
    <main className={styles.wrap} aria-busy="true">
      <div role="status" aria-live="polite" style={{ textAlign: "center" }}>
        <div className={styles.spinner} aria-hidden="true" />
        <p className={styles.loadingText}>Loading...</p>
      </div>
    </main>
  );
}