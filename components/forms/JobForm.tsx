"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  validateJobTitle,
  validateJobDescription,
  validateSalaryMin,
  validateSalaryMax,
  validateOpenings,
  validateSalaryNote,
  validateRequiredChoice,
  parseWholeNumber,
} from "@/lib/validation";
import {
  BPO_PROCESSES,
  EXPERIENCE_LEVELS,
  MARKET_TYPES,
} from "@/lib/constants";
import { PLACE_OPTIONS, REMOTE, buildLocation, findPlace } from "@/lib/cities";
import Field from "./Field";
import SelectField from "./SelectField";
import TextAreaField from "./TextAreaField";
import styles from "./AuthForm.module.css";
import jobStyles from "./JobForm.module.css";
import actionStyles from "@/components/jobs/JobActions.module.css";

export type JobFormValues = {
  title: string;
  description: string;
  processType: string;
  marketType: string;
  city: string;
  area: string;
  experience: string;
  openings: string;
  salaryMin: string;
  salaryMax: string;
  salaryNote: string;
};

// What a brand new job form starts with
const EMPTY: JobFormValues = {
  title: "",
  description: "",
  processType: "",
  marketType: "",
  city: "",
  area: "",
  experience: "",
  openings: "1",
  salaryMin: "",
  salaryMax: "",
  salaryNote: "",
};

type FieldErrors = {
  title?: string;
  description?: string;
  processType?: string;
  marketType?: string;
  city?: string;
  area?: string;
  experience?: string;
  openings?: string;
  salaryMin?: string;
  salaryMax?: string;
  salaryNote?: string;
};

function validateArea(value: string): string | null {
  return value.trim().length > 60
    ? "Area must be 60 characters or fewer."
    : null;
}

// A fingerprint of the form, used to notice when nothing was changed
function snapshot(values: JobFormValues): string {
  return JSON.stringify([
    values.title.trim(),
    values.description.trim(),
    values.processType,
    values.marketType,
    values.city,
    values.city === REMOTE.slug ? "" : values.area.trim(),
    values.experience,
    parseWholeNumber(values.openings),
    parseWholeNumber(values.salaryMin),
    parseWholeNumber(values.salaryMax),
    values.salaryNote.trim(),
  ]);
}

// Turns database error codes into friendly messages
function friendlyMessage(code: string | undefined, editing: boolean): string {
  switch (code) {
    case "42501":
      return editing
        ? "You do not have permission to change this job."
        : "You do not have permission to post this job.";
    case "23514":
      return "Some of the job details are not valid. Please check them and try again.";
    case "23503":
      return "We could not find your company. Please save your company profile first.";
    default:
      return editing
        ? "We could not save your changes. Please try again."
        : "We could not submit your job. Please try again.";
  }
}

export default function JobForm({
  companyId,
  jobId,
  initial,
  currentStatus,
  rejectionReason,
}: {
  companyId: string;
  // These three are only given when editing an existing job
  jobId?: string;
  initial?: JobFormValues;
  currentStatus?: string;
  rejectionReason?: string;
}) {
  const router = useRouter();
  const editing = Boolean(jobId);
  const start = initial ?? EMPTY;

  const [title, setTitle] = useState(start.title);
  const [description, setDescription] = useState(start.description);
  const [processType, setProcessType] = useState(start.processType);
  const [marketType, setMarketType] = useState(start.marketType);
  const [city, setCity] = useState(start.city);
  const [area, setArea] = useState(start.area);
  const [experience, setExperience] = useState(start.experience);
  const [openings, setOpenings] = useState(start.openings);
  const [salaryMin, setSalaryMin] = useState(start.salaryMin);
  const [salaryMax, setSalaryMax] = useState(start.salaryMax);
  const [salaryNote, setSalaryNote] = useState(start.salaryNote);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  // The text on the main button depends on what saving will do
  function buttonLabel(): string {
    if (!editing) return loading ? "Submitting..." : "Submit for review";
    if (loading) return "Saving...";
    if (currentStatus === "published") return "Save and send for review";
    if (currentStatus === "rejected") return "Resubmit for review";
    if (currentStatus === "closed") return "Reopen and submit for review";
    if (currentStatus === "draft") return "Submit for review";
    return "Save changes";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    // 1. Check every field in the browser first
    const results: FieldErrors = {
      title: validateJobTitle(title) ?? undefined,
      description: validateJobDescription(description) ?? undefined,
      processType:
        validateRequiredChoice(processType, "Please choose a BPO process.") ??
        undefined,
      marketType:
        validateRequiredChoice(marketType, "Please choose domestic or international.") ??
        undefined,
      city: !city
        ? "Please choose a city."
        : !findPlace(city)
          ? "Please choose a city from the list."
          : undefined,
      area: validateArea(area) ?? undefined,
      experience:
        validateRequiredChoice(experience, "Please choose the experience required.") ??
        undefined,
      openings: validateOpenings(openings) ?? undefined,
      salaryMin: validateSalaryMin(salaryMin) ?? undefined,
      salaryMax: validateSalaryMax(salaryMax, salaryMin) ?? undefined,
      salaryNote: validateSalaryNote(salaryNote) ?? undefined,
    };
    setErrors(results);
    if (Object.values(results).some(Boolean)) return;

    // 2. When editing, do not save if nothing changed
    const current: JobFormValues = {
      title,
      description,
      processType,
      marketType,
      city,
      area,
      experience,
      openings,
      salaryMin,
      salaryMax,
      salaryNote,
    };
    if (
      editing &&
      snapshot(current) === snapshot(start) &&
      (currentStatus === "pending_review" || currentStatus === "published")
    ) {
      setFormError("You have not changed anything yet.");
      return;
    }

    // 3. Save to Supabase
    setLoading(true);
    let navigating = false;
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setFormError("Your session has expired. Please log in again.");
        return;
      }

      const details = {
        title: title.trim(),
        description: description.trim(),
        process_type: processType,
        market_type: marketType,
        city,
        location: buildLocation(city, area),
        experience_required: experience,
        openings: parseWholeNumber(openings),
        salary_min: parseWholeNumber(salaryMin),
        salary_max: parseWholeNumber(salaryMax),
        salary_note: salaryNote.trim() || null,
      };

      if (jobId) {
        // Editing. A rejected, closed or draft job is sent back for review.
        // For a live job we send no status at all: the database itself moves
        // it back to "waiting for review" and hides it from candidates.
        // The database refuses any attempt to publish a job directly.
        const resubmit =
          currentStatus === "rejected" ||
          currentStatus === "closed" ||
          currentStatus === "draft";

        const { data, error } = await supabase
          .from("jobs")
          .update(resubmit ? { ...details, status: "pending_review" } : details)
          .eq("id", jobId)
          .select("id");

        if (error || !data || data.length === 0) {
          setFormError(friendlyMessage(error?.code, true));
          return;
        }

        const savedKey =
          currentStatus === "published"
            ? "review"
            : currentStatus === "pending_review"
              ? "updated"
              : currentStatus === "draft"
                ? "submitted"
                : "resubmitted";

        navigating = true;
        router.push(`/employer/jobs?saved=${savedKey}`);
        router.refresh();
        return;
      }

      // Posting a new job. The status is always "pending_review". The
      // database refuses "published", so a job cannot skip admin approval.
      const { data, error } = await supabase
        .from("jobs")
        .insert({ ...details, company_id: companyId, status: "pending_review" })
        .select("id");

      if (error || !data || data.length === 0) {
        setFormError(friendlyMessage(error?.code, false));
        return;
      }

      navigating = true;
      router.push("/employer/jobs?saved=submitted");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      if (!navigating) setLoading(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>{editing ? "Edit job" : "Post a job"}</h1>
          <p>
            {editing
              ? "Update the details below. Salary details are required, so candidates know what to expect."
              : "Our team reviews every job before it goes live. Salary details are required, so candidates know what to expect."}
          </p>
        </div>

        {editing && currentStatus === "published" && (
          <div className={actionStyles.warning}>
            <strong>This job is live</strong>
            <p>
              If you save changes, the job is hidden from candidates and sent
              back to our team for review. It goes live again once approved.
            </p>
          </div>
        )}
        {editing && currentStatus === "rejected" && (
          <div className={`${actionStyles.warning} ${actionStyles.warningDanger}`}>
            <strong>Our team did not approve this job</strong>
            <p>
              {rejectionReason
                ? `Reason: ${rejectionReason}`
                : "No reason was recorded."}{" "}
              Fix the problem and resubmit it for review.
            </p>
          </div>
        )}
        {editing && currentStatus === "closed" && (
          <div className={actionStyles.warning}>
            <strong>This job is closed</strong>
            <p>
              Saving sends it to our team for review before it can go live
              again.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {formError && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              {formError}
            </div>
          )}

          <Field
            id="title"
            label="Job title"
            type="text"
            value={title}
            onChange={setTitle}
            error={errors.title}
            autoComplete="off"
            placeholder="For example: Customer Support Executive (Voice)"
          />
          <TextAreaField
            id="description"
            label="Job description"
            value={description}
            onChange={setDescription}
            error={errors.description}
            maxLength={5000}
            placeholder="Describe the role, shift timings, languages needed and any other requirements."
          />

          <SelectField
            id="processType"
            label="BPO process"
            value={processType}
            onChange={setProcessType}
            options={BPO_PROCESSES}
            placeholder="Select a process"
            error={errors.processType}
          />
          <SelectField
            id="marketType"
            label="Domestic or international"
            value={marketType}
            onChange={setMarketType}
            options={MARKET_TYPES}
            placeholder="Select one"
            error={errors.marketType}
          />

          <SelectField
            id="city"
            label="City"
            value={city}
            onChange={setCity}
            options={PLACE_OPTIONS}
            placeholder="Select a city"
            error={errors.city}
          />
          {city !== REMOTE.slug && (
            <Field
              id="area"
              label="Area or address (optional)"
              type="text"
              value={area}
              onChange={setArea}
              error={errors.area}
              autoComplete="off"
              placeholder="For example: Whitefield, or Sector 62"
            />
          )}

          <SelectField
            id="experience"
            label="Experience required"
            value={experience}
            onChange={setExperience}
            options={EXPERIENCE_LEVELS}
            placeholder="Select experience"
            error={errors.experience}
          />
          <Field
            id="openings"
            label="Number of openings"
            type="text"
            value={openings}
            onChange={setOpenings}
            error={errors.openings}
            autoComplete="off"
          />

          <div className={jobStyles.row}>
            <Field
              id="salaryMin"
              label="Minimum salary per month (₹)"
              type="text"
              value={salaryMin}
              onChange={setSalaryMin}
              error={errors.salaryMin}
              autoComplete="off"
              placeholder="15000"
            />
            <Field
              id="salaryMax"
              label="Maximum salary per month (₹)"
              type="text"
              value={salaryMax}
              onChange={setSalaryMax}
              error={errors.salaryMax}
              autoComplete="off"
              placeholder="22000"
            />
          </div>
          <TextAreaField
            id="salaryNote"
            label="Salary details (optional)"
            value={salaryNote}
            onChange={setSalaryNote}
            error={errors.salaryNote}
            maxLength={300}
            placeholder="For example: incentives, night shift allowance, cab facility."
          />

          <div className={jobStyles.buttons}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {buttonLabel()}
            </button>
            <Link href="/employer/jobs" className={jobStyles.cancel}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}