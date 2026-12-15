"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { APPLICATION_STATUS_LABELS } from "@/lib/application-status";
import styles from "./Applicants.module.css";

// The only statuses an employer may choose. The database enforces this too.
const EMPLOYER_STATUSES = [
  "reviewing",
  "shortlisted",
  "interview",
  "hired",
  "rejected",
];

type Busy = "" | "saving" | "opening";

export default function ApplicantActions({
  applicationId,
  candidateId,
  status,
  hasResume,
}: {
  applicationId: string;
  candidateId: string;
  status: string;
  hasResume: boolean;
}) {
  const router = useRouter();

  const [newStatus, setNewStatus] = useState("");
  const [busy, setBusy] = useState<Busy>("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // A withdrawn application is closed: no status changes, no resume
  if (status === "withdrawn") {
    return (
      <p className={styles.withdrawnText}>
        The candidate has withdrawn this application.
      </p>
    );
  }

  async function handleUpdate() {
    if (!newStatus) return;
    setError("");
    setSuccess("");
    setBusy("saving");

    try {
      const supabase = createClient();
      const { data, error: updateError } = await supabase
        .from("applications")
        .update({ status: newStatus })
        .eq("id", applicationId)
        .select("id");

      if (updateError || !data || data.length === 0) {
        setError(
          updateError?.code === "42501"
            ? "That status change is not allowed."
            : "We could not update the status. Please try again."
        );
        return;
      }

      setNewStatus("");
      setSuccess("Status updated.");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  async function handleViewResume() {
    setError("");
    setSuccess("");
    setBusy("opening");

    // Open the tab straight away, before waiting, so browsers do not block it
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;

    try {
      const supabase = createClient();
      // A temporary link that stops working after 60 seconds. The database
      // allows it only for candidates who applied to this employer's jobs.
      const { data, error: linkError } = await supabase.storage
        .from("resumes")
        .createSignedUrl(`${candidateId}/resume.pdf`, 60);

      if (linkError || !data?.signedUrl) {
        tab?.close();
        setError("We could not open the resume. Please try again.");
        return;
      }

      if (tab) {
        tab.location.href = data.signedUrl;
      } else {
        setError("Your browser blocked the new tab. Please allow pop-ups and try again.");
      }
    } catch {
      tab?.close();
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  const working = busy !== "";

  return (
    <div className={styles.controls}>
      {hasResume ? (
        <button
          type="button"
          className={`btn btn-secondary ${styles.compact}`}
          onClick={handleViewResume}
          disabled={working}
        >
          {busy === "opening" ? "Opening..." : "View resume (PDF)"}
        </button>
      ) : (
        <span className={styles.withdrawnText} style={{ border: 0, padding: 0 }}>
          No resume uploaded
        </span>
      )}

      <select
        aria-label="Change application status"
        className={styles.select}
        value={newStatus}
        onChange={(event) => setNewStatus(event.target.value)}
        disabled={working}
      >
        <option value="">Change status...</option>
        {EMPLOYER_STATUSES.filter((option) => option !== status).map(
          (option) => (
            <option key={option} value={option}>
              {APPLICATION_STATUS_LABELS[option]}
            </option>
          )
        )}
      </select>
      <button
        type="button"
        className={`btn btn-primary ${styles.compact}`}
        onClick={handleUpdate}
        disabled={!newStatus || working}
      >
        {busy === "saving" ? "Saving..." : "Update status"}
      </button>

      {error && (
        <p className={`${styles.message} ${styles.errorText}`} role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className={`${styles.message} ${styles.successText}`} role="status">
          {success}
        </p>
      )}
    </div>
  );
}