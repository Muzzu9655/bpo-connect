"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  validateJobTitle,
  validateJobDescription,
  validateJobLocation,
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
import Field from "./Field";
import SelectField from "./SelectField";
import TextAreaField from "./TextAreaField";
import styles from "./AuthForm.module.css";
import jobStyles from "./JobForm.module.css";

type FieldErrors = {
  title?: string;
  description?: string;
  processType?: string;
  marketType?: string;
  location?: string;
  experience?: string;
  openings?: string;
  salaryMin?: string;
  salaryMax?: string;
  salaryNote?: string;
};

// Turns database error codes into friendly messages
function friendlyMessage(code: string | undefined): string {
  switch (code) {
    case "42501":
      return "You do not have permission to post this job.";
    case "23514":
      return "Some of the job details are not valid. Please check them and try again.";
    case "23503":
      return "We could not find your company. Please save your company profile first.";
    default:
      return "We could not submit your job. Please try again.";
  }
}

export default function JobForm({ companyId }: { companyId: string }) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [processType, setProcessType] = useState("");
  const [marketType, setMarketType] = useState("");
  const [location, setLocation] = useState("Bengaluru");
  const [experience, setExperience] = useState("");
  const [openings, setOpenings] = useState("1");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [salaryNote, setSalaryNote] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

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
      location: validateJobLocation(location) ?? undefined,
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

    // 2. Save to Supabase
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

      // The status is always "pending_review". The database refuses any
      // attempt to send "published", so a job cannot skip admin approval.
      const { data, error } = await supabase
        .from("jobs")
        .insert({
          company_id: companyId,
          title: title.trim(),
          description: description.trim(),
          process_type: processType,
          market_type: marketType,
          location: location.trim(),
          experience_required: experience,
          openings: parseWholeNumber(openings),
          salary_min: parseWholeNumber(salaryMin),
          salary_max: parseWholeNumber(salaryMax),
          salary_note: salaryNote.trim() || null,
          status: "pending_review",
        })
        .select("id");

      if (error || !data || data.length === 0) {
        setFormError(friendlyMessage(error?.code));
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
          <h1>Post a job</h1>
          <p>
            Our team reviews every job before it goes live. Salary details are
            required, so candidates know what to expect.
          </p>
        </div>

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
          <Field
            id="location"
            label="Job location"
            type="text"
            value={location}
            onChange={setLocation}
            error={errors.location}
            autoComplete="off"
          />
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
              {loading ? "Submitting..." : "Submit for review"}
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