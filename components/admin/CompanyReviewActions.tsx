"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./Admin.module.css";

type Mode = "" | "verify" | "reject" | "pending";
type NewStatus = "verified" | "rejected" | "pending";

export default function CompanyReviewActions({
  companyId,
  status,
}: {
  companyId: string;
  status: string;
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

  async function submit(newStatus: NewStatus) {
    setError("");

    // A rejection needs a written reason. The employer will see it.
    if (newStatus === "rejected") {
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

      // The database function checks that the caller is really an admin.
      // Anyone else is refused, even if they call it directly.
      const { error: rpcError } = await supabase.rpc("admin_set_company_status", {
        p_company_id: companyId,
        p_status: newStatus,
        p_reason: newStatus === "rejected" ? reason.trim() : null,
      });

      if (rpcError) {
        setError(
          rpcError.code === "42501"
            ? "Only an admin can do this."
            : "We could not save the decision. Please try again."
        );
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

  if (mode === "verify") {
    return (
      <div className={styles.controls}>
        <p className={styles.confirmText}>
          Verify this company? You are confirming that you have checked it is
          a real business.
        </p>
        <button
          type="button"
          className={`btn btn-primary ${styles.compact}`}
          onClick={() => submit("verified")}
          disabled={loading}
        >
          {loading ? "Saving..." : "Yes, verify"}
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
        <label htmlFor={`reason-${companyId}`} className={styles.reasonLabel}>
          Reason for rejecting (the employer will see this)
        </label>
        <textarea
          id={`reason-${companyId}`}
          className={styles.reasonBox}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={500}
          placeholder="For example: We could not confirm this company exists. Please contact us with your registration details."
        />
        <button
          type="button"
          className={`btn ${styles.compact} ${styles.danger}`}
          onClick={() => submit("rejected")}
          disabled={loading}
        >
          {loading ? "Saving..." : "Reject company"}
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

  if (mode === "pending") {
    return (
      <div className={styles.controls}>
        <p className={styles.confirmText}>
          Move this company back to pending? It will show as not verified.
        </p>
        <button
          type="button"
          className={`btn btn-primary ${styles.compact}`}
          onClick={() => submit("pending")}
          disabled={loading}
        >
          {loading ? "Saving..." : "Yes, move to pending"}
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
      {status !== "verified" && (
        <button
          type="button"
          className={`btn btn-primary ${styles.compact}`}
          onClick={() => setMode("verify")}
        >
          Verify
        </button>
      )}
      {status !== "rejected" && (
        <button
          type="button"
          className={`btn btn-secondary ${styles.compact}`}
          onClick={() => setMode("reject")}
        >
          Reject
        </button>
      )}
      {status !== "pending" && (
        <button
          type="button"
          className={`btn btn-secondary ${styles.compact}`}
          onClick={() => setMode("pending")}
        >
          Move back to pending
        </button>
      )}
    </div>
  );
}