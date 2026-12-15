"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import styles from "./Admin.module.css";
import reportStyles from "./AdminReports.module.css";

type Mode = "" | "resolve" | "dismiss";

export default function ReportReviewActions({ reportId }: { reportId: string }) {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function cancel() {
    setMode("");
    setNote("");
    setError("");
  }

  async function submit(decision: "resolve" | "dismiss") {
    setError("");

    if (note.trim().length > 500) {
      setError("The note must be 500 characters or fewer.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();

      // The database function checks that the caller is really an admin
      // and writes the decision to the audit log.
      const { error: rpcError } = await supabase.rpc("admin_resolve_report", {
        p_report_id: reportId,
        p_decision: decision,
        p_note: note.trim() || null,
      });

      if (rpcError) {
        if (rpcError.code === "42501") {
          setError("Only an admin can do this.");
        } else if (rpcError.code === "P0002" || rpcError.code === "22023") {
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

  if (mode !== "") {
    const resolving = mode === "resolve";

    return (
      <div className={styles.controls}>
        <p className={styles.confirmText}>
          {resolving
            ? "Mark this report as resolved? Use this when the report was valid and you have dealt with the job."
            : "Dismiss this report? Use this when the report was not valid."}
        </p>
        <label htmlFor={`note-${reportId}`} className={reportStyles.noteLabel}>
          Note for the audit log (optional)
        </label>
        <textarea
          id={`note-${reportId}`}
          className={styles.reasonBox}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={500}
          placeholder={
            resolving
              ? "For example: Job taken down. Employer asked for registration fees."
              : "For example: Salary matches the listing. No problem found."
          }
        />
        <button
          type="button"
          className={`btn btn-primary ${styles.compact}`}
          onClick={() => submit(mode)}
          disabled={loading}
        >
          {loading
            ? "Saving..."
            : resolving
              ? "Yes, mark resolved"
              : "Yes, dismiss"}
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
      <button
        type="button"
        className={`btn btn-primary ${styles.compact}`}
        onClick={() => setMode("resolve")}
      >
        Mark resolved
      </button>
      <button
        type="button"
        className={`btn btn-secondary ${styles.compact}`}
        onClick={() => setMode("dismiss")}
      >
        Dismiss
      </button>
    </div>
  );
}