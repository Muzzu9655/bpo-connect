"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import formStyles from "./AuthForm.module.css";
import styles from "./ResumeUpload.module.css";

const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB, the same as the bucket limit

type Busy = "" | "uploading" | "opening" | "removing";

// Checks a chosen file in the browser. The bucket repeats the type and size
// checks on the server, so these are for quick, friendly feedback.
async function checkPdf(file: File): Promise<string | null> {
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_SIZE_BYTES) {
    return "The file is too large. The maximum size is 2 MB.";
  }
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "Only PDF files are allowed.";
  }
  // Every real PDF starts with the characters %PDF-
  const start = await file.slice(0, 5).text();
  if (start !== "%PDF-") return "This file does not look like a real PDF.";
  return null;
}

export default function ResumeUpload({
  userId,
  hasResume: initialHasResume,
}: {
  userId: string;
  hasResume: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [hasResume, setHasResume] = useState(initialHasResume);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<Busy>("");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // The only file this person is allowed to use
  const path = `${userId}/resume.pdf`;

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function resetFileInput() {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    clearMessages();
    const chosen = event.target.files?.[0];
    if (!chosen) {
      setFile(null);
      return;
    }

    const problem = await checkPdf(chosen);
    if (problem) {
      setError(problem);
      resetFileInput();
      return;
    }
    setFile(chosen);
  }

  async function handleUpload() {
    if (!file) return;
    clearMessages();
    setBusy("uploading");

    try {
      const supabase = createClient();

      // 1. Put the file in the private bucket (replacing any older resume)
      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(path, file, { upsert: true, contentType: "application/pdf" });

      if (uploadError) {
        setError("We could not upload your resume. Please try again.");
        return;
      }

      // 2. Remember the file on the profile
      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({ resume_path: path })
        .eq("id", userId)
        .select("id");

      if (updateError || !data || data.length === 0) {
        setError(
          "The file uploaded, but we could not save it to your profile. Please try again."
        );
        return;
      }

      setHasResume(true);
      resetFileInput();
      setSuccess("Your resume has been uploaded.");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  async function handleView() {
    clearMessages();
    setBusy("opening");

    // Open the tab straight away, before waiting, so browsers do not block it
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;

    try {
      const supabase = createClient();
      // A temporary link that stops working after 60 seconds
      const { data, error: linkError } = await supabase.storage
        .from("resumes")
        .createSignedUrl(path, 60);

      if (linkError || !data?.signedUrl) {
        tab?.close();
        setError("We could not open your resume. Please try again.");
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

  async function handleRemove() {
    clearMessages();
    setBusy("removing");

    try {
      const supabase = createClient();

      const { error: removeError } = await supabase.storage
        .from("resumes")
        .remove([path]);

      if (removeError) {
        setError("We could not remove your resume. Please try again.");
        return;
      }

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({ resume_path: null })
        .eq("id", userId)
        .select("id");

      if (updateError || !data || data.length === 0) {
        setError("We could not update your profile. Please try again.");
        return;
      }

      setHasResume(false);
      setConfirmRemove(false);
      setSuccess("Your resume has been removed.");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy("");
    }
  }

  const working = busy !== "";

  return (
    <div className={styles.spacer}>
      <div className={formStyles.wrap}>
        <div className={formStyles.card}>
          <h2 className={styles.title}>Resume</h2>
          <p className={styles.help}>
            Upload your resume as a PDF, up to 2 MB. Only you can see it for
            now. Employers will only see it when you apply to their job.
          </p>

          {hasResume && (
            <div className={styles.status}>
              <span className={styles.statusText}>Resume uploaded (PDF)</span>

              {confirmRemove ? (
                <div className={styles.actions}>
                  <p className={styles.confirmText}>Remove your resume?</p>
                  <button
                    type="button"
                    className={`btn ${styles.compact} ${styles.danger}`}
                    onClick={handleRemove}
                    disabled={working}
                  >
                    {busy === "removing" ? "Removing..." : "Yes, remove"}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-secondary ${styles.compact}`}
                    onClick={() => setConfirmRemove(false)}
                    disabled={working}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={`btn btn-secondary ${styles.compact}`}
                    onClick={handleView}
                    disabled={working}
                  >
                    {busy === "opening" ? "Opening..." : "View"}
                  </button>
                  <button
                    type="button"
                    className={`btn btn-secondary ${styles.compact}`}
                    onClick={() => setConfirmRemove(true)}
                    disabled={working}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          )}

          <label htmlFor="resumeFile" className={formStyles.label}>
            {hasResume ? "Replace your resume" : "Choose your resume"}
          </label>
          <input
            ref={inputRef}
            id="resumeFile"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            disabled={working}
            className={styles.fileInput}
          />

          {error && (
            <div
              className={`${formStyles.alert} ${formStyles.alertError}`}
              role="alert"
            >
              {error}
            </div>
          )}
          {success && (
            <div
              className={`${formStyles.alert} ${formStyles.alertSuccess}`}
              role="status"
            >
              {success}
            </div>
          )}

          <button
            type="button"
            className={`btn btn-primary ${formStyles.submit}`}
            onClick={handleUpload}
            disabled={!file || working}
          >
            {busy === "uploading"
              ? "Uploading..."
              : hasResume
                ? "Upload new resume"
                : "Upload resume"}
          </button>
        </div>
      </div>
    </div>
  );
}