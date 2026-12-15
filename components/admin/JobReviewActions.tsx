"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./Admin.module.css";
import jobStyles from "./AdminJobs.module.css";

type Mode = "" | "publish" | "reject";

export default function JobReviewActions({
  jobId,
  status,
  companyStatus,
}: {
  jobId: string;
  status: string;
  companyStatus: string;
}) {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function cancel() {
    setMode("");
    setReason("");
    setError("");
  }

  async function submit(decision: "publish" | "reject") {
    setError("");

    // A rejection needs a written reason. The employer will see it.
    if (decision === "reject") {
      const trimmed = reason.trim();
      if (trimmed.length < 5) {
        setError("Please write a reason of at least 5 characters.");
        return;
      }
      if (trimmed.length > 500) {
        setError("The reason must be 500 characters or fewer.");
        return;
      }
    }

    setLoading(true);
    try {
      const supabase = createClient();

      // The database function checks that the caller is really an admin
      // and that the job is in a state where this decision is allowed.
      const { error: rpcError } = await supabase.rpc("admin_review_job", {
        p_job_id: jobId,
        p_decision: decision,
        p_reason: decision === "reject" ? reason.trim() : null,
      });

      if (rpcError) {
        if (rpcError.code === "42501") {
          setError("Only an admin can do this.");
        } else if (rpcError.code === "22023" || rpcError.code === "P0002") {
          // These messages are written for admins, so we show them as they are
          setError(rpcError.message);
        } else {
          setError("We could not save the decision. Please try again.");
        }
        return;
      }

      cancel();
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Only jobs waiting for review or already live can be reviewed
  if (status !== "pending_review" && status !== "published") {
    return (
      <p className={jobStyles.noActions}>
        No review actions are available for this status.
      </p>
    );
  }

  if (mode === "publish") {
    return (
      <div className={styles.controls}>
        <p className={styles.confirmText}>
          Publish this job? It will appear on the public jobs page as a real
          vacancy, so please check the details first.
        </p>
        <button
          type="button"
          className={`btn btn-primary ${styles.compact}`}
          onClick={() => submit("publish")}
          disabled={loading}
        >
          {loading ? "Publishing..." : "Yes, publish"}
        </button>
        <button
          type="button"
          className={`btn btn-secondary ${styles.compact}`}
          onClick={cancel}
          disabled={loading}
        >
          Cancel
        </button>
        {error && (
          <p className={styles.errorText} role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (mode === "reject") {
    return (
      <div className={styles.controls}>
        <label htmlFor={`reason-${jobId}`} className={styles.reasonLabel}>
          {status === "published"
            ? "Reason for taking this job down (the employer will see this)"
            : "Reason for rejecting (the employer will see this)"}
        </label>
        <textarea
          id={`reason-${jobId}`}
          className={styles.reasonBox}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          placeholder="For example: The listing asks candidates for a registration fee, which is not allowed on BPO Connect."
        />
        <button
          type="button"
          className={`btn ${styles.compact} ${styles.danger}`}
          onClick={() => submit("reject")}
          disabled={loading}
        >
          {loading
            ? "Saving..."
            : status === "published"
              ? "Take down job"
              : "Reject job"}
        </button>
        <button
          type="button"
          className={`btn btn-secondary ${styles.compact}`}
          onClick={cancel}
          disabled={loading}
        >
          Cancel
        </button>
        {error && (
          <p className={styles.errorText} role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={styles.controls}>
      {status === "pending_review" && companyStatus !== "rejected" && (
        <button
          type="button"
          className={`btn btn-primary ${styles.compact}`}
          onClick={() => setMode("publish")}
        >
          Publish
        </button>
      )}
      <button
        type="button"
        className={`btn btn-secondary ${styles.compact}`}
        onClick={() => setMode("reject")}
      >
        {status === "published" ? "Take down" : "Reject"}
      </button>
    </div>
  );
}