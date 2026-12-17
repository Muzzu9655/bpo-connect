"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./JobActions.module.css";

export default function CloseJobButton({
  jobId,
  isLive,
}: {
  jobId: string;
  isLive: boolean;
}) {
  const router = useRouter();

  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleClose() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      // Employers are allowed to close their own jobs. The database refuses
      // any other status change that would skip admin approval.
      const { data, error: updateError } = await supabase
        .from("jobs")
        .update({ status: "closed" })
        .eq("id", jobId)
        .select("id");

      if (updateError || !data || data.length === 0) {
        setError(
          updateError?.code === "42501"
            ? "This job cannot be closed right now."
            : "We could not close this job. Please try again."
        );
        return;
      }

      router.push("/employer/jobs?saved=closed");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (confirming) {
    return (
      <div className={styles.confirm}>
        <p className={styles.confirmText}>
          {isLive
            ? "Close this job? It will be removed from the public jobs page."
            : "Close this job?"}
        </p>
        <button
          type="button"
          className={`btn ${styles.compact} ${styles.danger}`}
          onClick={handleClose}
          disabled={loading}
        >
          {loading ? "Closing..." : "Yes, close"}
        </button>
        <button
          type="button"
          className={`btn btn-secondary ${styles.compact}`}
          onClick={() => setConfirming(false)}
          disabled={loading}
        >
          Cancel
        </button>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={styles.linkButton}
      onClick={() => setConfirming(true)}
    >
      Close job
    </button>
  );
}