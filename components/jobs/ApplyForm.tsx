"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import TextAreaField from "@/components/forms/TextAreaField";
import formStyles from "@/components/forms/AuthForm.module.css";
import styles from "./Apply.module.css";

const MAX_NOTE = 1000;

// Turns database errors into friendly messages
function friendlyMessage(code: string | undefined, message: string | undefined) {
  if (message?.includes("profile_incomplete")) {
    return "Please add your name and phone number to your profile before applying.";
  }
  switch (code) {
    case "23505":
      return "You have already applied to this job.";
    case "42501":
      return "This job is not open for applications right now.";
    default:
      return "We could not send your application. Please try again.";
  }
}

export default function ApplyForm({
  jobId,
  jobTitle,
}: {
  jobId: string;
  jobTitle: string;
}) {
  const router = useRouter();

  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (note.trim().length > MAX_NOTE) {
      setNoteError(`Your note must be ${MAX_NOTE} characters or fewer.`);
      return;
    }
    setNoteError("");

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

      // Only these three values can be sent. The database copies your
      // profile details itself and always starts the status as "applied".
      const { data, error } = await supabase
        .from("applications")
        .insert({
          job_id: jobId,
          candidate_id: user.id,
          cover_note: note.trim() || null,
        })
        .select("id");

      if (error || !data || data.length === 0) {
        setFormError(friendlyMessage(error?.code, error?.message));
        // If we had already applied, refresh so the page shows the status
        if (error?.code === "23505") router.refresh();
        return;
      }

      // The page reloads and now shows "You have applied"
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.formBox}>
      <h2 className={styles.formTitle}>Apply for this job</h2>

      <p className={styles.sharing}>
        When you apply, this employer will receive your name, email, phone
        number, city, experience level and preferred BPO process from your
        profile
        {/* The resume is opened by the employer only after you apply */}
        , and can open your resume if you have uploaded one. You can{" "}
        <Link href="/candidate/profile">review your profile</Link> first.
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

        <TextAreaField
          id="coverNote"
          label="Note to the employer (optional)"
          value={note}
          onChange={setNote}
          error={noteError || undefined}
          maxLength={MAX_NOTE}
          placeholder="For example: your shift preferences, languages you speak, or when you can join."
        />

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
          aria-label={`Apply for ${jobTitle}`}
        >
          {loading ? "Sending your application..." : "Apply now"}
        </button>
      </form>
    </div>
  );
}