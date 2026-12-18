"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Field from "@/components/forms/Field";
import formStyles from "@/components/forms/AuthForm.module.css";
import styles from "./Account.module.css";

type FieldErrors = { password?: string; confirmText?: string };

// Turns the database's messages into friendly ones
function friendlyMessage(message: string | undefined): string {
  const text = message ?? "";
  if (text.includes("employer_has_live_jobs")) {
    return "You still have live jobs. Close them first (My jobs, then Close job), then try again.";
  }
  if (text.includes("employer_has_open_applications")) {
    return "Some candidates are still waiting for a decision. Finish reviewing your applicants first, then try again.";
  }
  if (text.includes("admin_cannot_delete")) {
    return "Administrator accounts cannot be deleted here.";
  }
  return "We could not delete your account. Please try again.";
}

export default function DeleteAccountForm({
  role,
}: {
  role: "candidate" | "employer";
}) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  function cancel() {
    setOpen(false);
    setPassword("");
    setConfirmText("");
    setErrors({});
    setFormError("");
  }

  async function handleDelete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const newErrors: FieldErrors = {};
    if (!password) newErrors.password = "Please enter your password.";
    if (confirmText.trim() !== "DELETE") {
      newErrors.confirmText = "Type DELETE in capital letters to confirm.";
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setLoading(true);
    let finished = false;
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !user.email) {
        setFormError("Your session has expired. Please log in again.");
        return;
      }

      // 1. Check the password, so a stranger at an open laptop cannot do this
      const check = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });
      if (check.error) {
        if (check.error.code === "invalid_credentials") {
          setErrors({ password: "That password is not correct." });
        } else {
          setFormError("We could not check your password. Please try again.");
        }
        return;
      }

      // 2. Job seekers: remove the resume file first, so it is not left behind
      if (role === "candidate") {
        const { error: removeError } = await supabase.storage
          .from("resumes")
          .remove([`${user.id}/resume.pdf`]);
        if (removeError) {
          setFormError(
            "We could not remove your resume file, so nothing was deleted. Please try again."
          );
          return;
        }
      }

      // 3. Delete the account. The database function can only ever delete
      //    the person who is logged in.
      const { error } = await supabase.rpc("delete_my_account");
      if (error) {
        setFormError(friendlyMessage(error.message));
        return;
      }

      // 4. Clear this browser's login and say goodbye
      await supabase.auth.signOut({ scope: "local" });
      finished = true;
      window.location.assign("/account-deleted");
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      if (!finished) setLoading(false);
    }
  }

  return (
    <section className={`${styles.panel} ${styles.danger}`}>
      <h2>Delete account</h2>

      {role === "candidate" ? (
        <>
          <p className={styles.help}>
            This permanently deletes your BPO Connect account. It cannot be
            undone.
          </p>
          <ul className={styles.dangerList}>
            <li>Your profile and login</li>
            <li>Your resume file</li>
            <li>All your applications</li>
          </ul>
          <p className={styles.dangerNote}>
            Employers you applied to may already have contacted you or saved
            your details outside BPO Connect. We cannot delete those.
          </p>
        </>
      ) : (
        <>
          <p className={styles.help}>
            This permanently deletes your BPO Connect account. It cannot be
            undone.
          </p>
          <ul className={styles.dangerList}>
            <li>Your company profile and login</li>
            <li>All your jobs</li>
            <li>All applications you received</li>
          </ul>
          <p className={styles.dangerNote}>
            You cannot delete your account while you have live jobs or
            candidates waiting for a decision. Close your jobs and finish
            reviewing applicants first.
          </p>
        </>
      )}

      {!open ? (
        <button
          type="button"
          className={`btn ${styles.dangerBtn}`}
          onClick={() => setOpen(true)}
        >
          Delete my account
        </button>
      ) : (
        <form onSubmit={handleDelete} noValidate className={styles.form}>
          {formError && (
            <div className={`${formStyles.alert} ${formStyles.alertError}`} role="alert">
              {formError}
            </div>
          )}

          <Field
            id="deletePassword"
            label="Your password"
            type="password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            autoComplete="current-password"
          />
          <Field
            id="deleteConfirm"
            label="Type DELETE to confirm"
            type="text"
            value={confirmText}
            onChange={setConfirmText}
            error={errors.confirmText}
            autoComplete="off"
            placeholder="DELETE"
          />

          <div className={styles.actions} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button
              type="submit"
              className={`btn ${styles.dangerBtn}`}
              disabled={loading}
            >
              {loading ? "Deleting..." : "Permanently delete my account"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={cancel}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}