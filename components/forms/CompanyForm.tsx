"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  validateCompanyName,
  validateCompanyLocation,
  validateWebsite,
  validateCompanyDescription,
  validateHrName,
  validateHrEmail,
  validatePhone,
  normalizeWebsite,
  cleanPhone,
} from "@/lib/validation";
import Field from "./Field";
import TextAreaField from "./TextAreaField";
import styles from "./AuthForm.module.css";
import companyStyles from "./CompanyForm.module.css";

export type VerificationStatus = "pending" | "verified" | "rejected";

export type CompanyValues = {
  name: string;
  location: string;
  website: string;
  description: string;
  hrName: string;
  hrEmail: string;
  hrPhone: string;
};

type FieldErrors = Partial<Record<keyof CompanyValues, string>>;

// Turns database error codes into friendly messages
function friendlyMessage(code: string | undefined): string {
  switch (code) {
    case "23505":
      return "A company is already linked to your account. Please refresh the page.";
    case "42501":
      return "You do not have permission to do that.";
    case "23514":
      return "Some of the details are not valid. Please check them and try again.";
    default:
      return "We could not save your company. Please try again.";
  }
}

export default function CompanyForm({
  initial,
  exists: initialExists,
  status,
  rejectionReason,
}: {
  initial: CompanyValues;
  exists: boolean;
  status: VerificationStatus | null;
  rejectionReason: string;
}) {
  const router = useRouter();

  const [exists, setExists] = useState(initialExists);
  const [name, setName] = useState(initial.name);
  const [location, setLocation] = useState(initial.location);
  const [website, setWebsite] = useState(initial.website);
  const [description, setDescription] = useState(initial.description);
  const [hrName, setHrName] = useState(initial.hrName);
  const [hrEmail, setHrEmail] = useState(initial.hrEmail);
  const [hrPhone, setHrPhone] = useState(initial.hrPhone);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // A saved company with no status yet is shown as pending
  const currentStatus: VerificationStatus = status ?? "pending";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    // 1. Check every field in the browser first
    const results: FieldErrors = {
      name: validateCompanyName(name) ?? undefined,
      location: validateCompanyLocation(location) ?? undefined,
      website: validateWebsite(website) ?? undefined,
      description: validateCompanyDescription(description) ?? undefined,
      hrName: validateHrName(hrName) ?? undefined,
      hrEmail: validateHrEmail(hrEmail) ?? undefined,
      hrPhone: validatePhone(hrPhone) ?? undefined,
    };
    setErrors(results);
    if (Object.values(results).some(Boolean)) return;

    // 2. Save to Supabase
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

      // These are the only fields the form can send. The verification
      // columns are locked in the database, so they cannot be set from here.
      const details = {
        name: name.trim(),
        location: location.trim(),
        website: normalizeWebsite(website) || null,
        description: description.trim() || null,
        hr_name: hrName.trim(),
        hr_email: hrEmail.trim(),
        hr_phone: cleanPhone(hrPhone) || null,
      };

      if (exists) {
        const { data, error } = await supabase
          .from("companies")
          .update(details)
          .eq("owner_id", user.id)
          .select("id");

        if (error || !data || data.length === 0) {
          setFormError(friendlyMessage(error?.code));
          return;
        }
      } else {
        const { data, error } = await supabase
          .from("companies")
          .insert({ ...details, owner_id: user.id })
          .select("id");

        if (error || !data || data.length === 0) {
          setFormError(friendlyMessage(error?.code));
          return;
        }
        setExists(true);
      }

      setSuccess("Your company details have been saved.");
      router.refresh();
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.heading}>
          <h1>Company profile</h1>
          <p>Tell candidates and our team about your company.</p>
        </div>

        {/* Verification status. Employers can see it but cannot change it. */}
        {exists && currentStatus === "pending" && (
          <div className={`${companyStyles.banner} ${companyStyles.pending}`}>
            <strong className={companyStyles.bannerTitle}>
              Not verified yet
            </strong>
            <p>
              Verification is done by our admin team. Employers cannot verify
              themselves.
            </p>
          </div>
        )}
        {exists && currentStatus === "verified" && (
          <div className={`${companyStyles.banner} ${companyStyles.verified}`}>
            <strong className={companyStyles.bannerTitle}>Verified</strong>
            <p>
              Your company has been verified by our team. If you change the
              company name or location, it goes back to pending review.
            </p>
          </div>
        )}
        {exists && currentStatus === "rejected" && (
          <div className={`${companyStyles.banner} ${companyStyles.rejected}`}>
            <strong className={companyStyles.bannerTitle}>
              Not approved
            </strong>
            <p>
              Our team could not verify this company.
              {rejectionReason ? ` Reason: ${rejectionReason}` : ""}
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
            id="name"
            label="Company name"
            type="text"
            value={name}
            onChange={setName}
            error={errors.name}
            autoComplete="organization"
          />
          <Field
            id="location"
            label="Company location"
            type="text"
            value={location}
            onChange={setLocation}
            error={errors.location}
            autoComplete="off"
            placeholder="For example: Whitefield, Bengaluru"
          />
          <Field
            id="website"
            label="Website (optional)"
            type="text"
            value={website}
            onChange={setWebsite}
            error={errors.website}
            autoComplete="url"
            placeholder="www.example.com"
          />
          <TextAreaField
            id="description"
            label="About the company (optional)"
            value={description}
            onChange={setDescription}
            error={errors.description}
            maxLength={2000}
            placeholder="What does your company do, and what kind of BPO work do you hire for?"
          />

          <h2 className={companyStyles.sectionTitle}>HR contact details</h2>

          <Field
            id="hrName"
            label="HR contact name"
            type="text"
            value={hrName}
            onChange={setHrName}
            error={errors.hrName}
            autoComplete="name"
          />
          <Field
            id="hrEmail"
            label="HR contact email"
            type="email"
            value={hrEmail}
            onChange={setHrEmail}
            error={errors.hrEmail}
            autoComplete="email"
          />
          <Field
            id="hrPhone"
            label="HR phone number (optional)"
            type="tel"
            value={hrPhone}
            onChange={setHrPhone}
            error={errors.hrPhone}
            autoComplete="tel"
            placeholder="98765 43210"
          />

          {success && (
            <div
              className={`${styles.alert} ${styles.alertSuccess}`}
              role="status"
            >
              {success}
            </div>
          )}

          <button
            type="submit"
            className={`btn btn-primary ${styles.submit}`}
            disabled={loading}
          >
            {loading
              ? "Saving..."
              : exists
                ? "Save changes"
                : "Save company"}
          </button>
        </form>
      </div>
    </div>
  );
}