"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { REPORT_REASONS } from "@/lib/report-reasons";
import SelectField from "@/components/forms/SelectField";
import TextAreaField from "@/components/forms/TextAreaField";
import formStyles from "@/components/forms/AuthForm.module.css";
import styles from "./ReportJob.module.css";

const MAX_DETAILS = 1000;

// Turns database errors into friendly messages
function friendlyMessage(code: string | undefined, message: string | undefined) {
  if (message?.includes("report_limit")) {
    return "You have sent too many reports today. Please try again tomorrow.";
  }
  switch (code) {
    case "23505":
      return "You have already reported this job.";
    case "42501":
      return "This job cannot be reported.";
    case "23514":
      return "Please add a short explanation of at least 10 characters.";
    default:
      return "We could not send your report. Please try again.";
  }
}

export default function ReportJobForm({ jobId }: { jobId: string }) {
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [reasonError, setReasonError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  function cancel() {
    setOpen(false);
    setReason("");
    setDetails("");
    setReasonError("");
    setDetailsError("");
    setFormError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    // 1. Check the fields in the browser first
    const trimmed = details.trim();
    const newReasonError = reason ? "" : "Please choose a reason.";
    let newDetailsError = "";
    if (trimmed.length > MAX_DETAILS) {
      newDetailsError = `Details must be ${MAX_DETAILS} characters or fewer.`;
    } else if (reason === "other" && trimmed.length < 10) {
      newDetailsError = "Please explain the problem in at least 10 characters.";
    }

    setReasonError(newReasonError);
    setDetailsError(newDetailsError);
    if (newReasonError || newDetailsError) return;

    // 2. Send the report
    setLoading(true);
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setFormError("Your session has expired. Please log in again.");
        return;
      }

      // Note: there is no .select() here on purpose. Reporters are not
      // allowed to read the reports table, so nobody can see who reported.
      const { error } = await supabase.from("job_reports").insert({
        job_id: jobId,
        reporter_id: user.id,
        reason,
        details: trimmed || null,
      });

      if (error) {
        setFormError(friendlyMessage(error.code, error.message));
        // Already reported: refresh so the page shows the thank-you note
        if (error.code === "23505") router.refresh();
        return;
      }

      setSent(true);
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className={styles.wrap}>
        <div className={styles.thanks} role="status">
          <strong>Thank you for your report</strong>
          <p>Our team will look into this job.</p>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div className={styles.wrap}>
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => setOpen(true)}
        >
          Report this job
        </button>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.formBox}>
        <h2 className={styles.formTitle}>Report this job</h2>
        <p className={styles.help}>
          Tell us what looks wrong. Your report is private: the employer will
          not see who reported the job.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <div
              className={`${formStyles.alert} ${formStyles.alertError}`}
              role="alert"
            >
              {formError}
            </div>
          )}

          <SelectField
            id="reportReason"
            label="What is the problem?"
            value={reason}
            onChange={setReason}
            options={REPORT_REASONS}
            placeholder="Choose a reason"
            error={reasonError || undefined}
          />
          <TextAreaField
            id="reportDetails"
            label={
              reason === "other"
                ? "Please explain the problem"
                : "More details (optional)"
            }
            value={details}
            onChange={setDetails}
            error={detailsError || undefined}
            maxLength={MAX_DETAILS}
            placeholder="What did you notice? For example, what they asked you to pay or where they asked you to contact them."
          />

          <div className={styles.buttons}>
            <button
              type="submit"
              className={`btn btn-primary ${styles.compact}`}
              disabled={loading}
            >
              {loading ? "Sending..." : "Send report"}
            </button>
            <button
              type="button"
              className={`btn btn-secondary ${styles.compact}`}
              onClick={cancel}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}