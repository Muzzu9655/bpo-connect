"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./MyApplications.module.css";

export default function WithdrawButton({
  applicationId,
}: {
  applicationId: string;
}) {
  const router = useRouter();

  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleWithdraw() {
    setLoading(true);
    setError("");

    try {
      const supabase = createClient();

      // The only change a candidate is allowed to make is "withdrawn".
      // The database refuses any other status.
      const { data, error: updateError } = await supabase
        .from("applications")
        .update({ status: "withdrawn" })
        .eq("id", applicationId)
        .select("id");

      if (updateError || !data || data.length === 0) {
        setError(
          updateError?.code === "42501"
            ? "This application can no longer be withdrawn."
            : "We could not withdraw your application. Please try again."
        );
        return;
      }

      // Reload the list so the new status shows
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (confirming) {
    return (
      <div>
        <div className={styles.actions}>
          <p className={styles.confirmText}>Withdraw this application?</p>
          <button
            type="button"
            className={`btn ${styles.compact} ${styles.danger}`}
            onClick={handleWithdraw}
            disabled={loading}
          >
            {loading ? "Withdrawing..." : "Yes, withdraw"}
          </button>
          <button
            type="button"
            className={`btn btn-secondary ${styles.compact}`}
            onClick={() => setConfirming(false)}
            disabled={loading}
          >
            Cancel
          </button>
        </div>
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
      className={`btn btn-secondary ${styles.compact}`}
      onClick={() => setConfirming(true)}
    >
      Withdraw application
    </button>
  );
}