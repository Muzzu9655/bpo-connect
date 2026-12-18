"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  validateFullName,
  validatePhone,
  validateCity,
  cleanPhone,
} from "@/lib/validation";
import { EXPERIENCE_LEVELS, BPO_PROCESSES } from "@/lib/constants";
import { CITY_NAMES } from "@/lib/cities";
import Field from "./Field";
import SelectField from "./SelectField";
import styles from "./AuthForm.module.css";

export type ProfileValues = {
  fullName: string;
  phone: string;
  city: string;
  experienceLevel: string;
  preferredProcess: string;
};

type FieldErrors = {
  fullName?: string;
  phone?: string;
  city?: string;
};

export default function ProfileForm({
  email,
  initial,
}: {
  email: string;
  initial: ProfileValues;
}) {
  const router = useRouter();

  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone);
  const [city, setCity] = useState(initial.city);
  const [experienceLevel, setExperienceLevel] = useState(
    initial.experienceLevel
  );
  const [preferredProcess, setPreferredProcess] = useState(
    initial.preferredProcess
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSuccess("");

    // 1. Check the fields in the browser first
    const newErrors: FieldErrors = {};
    const nameError = validateFullName(fullName);
    const phoneError = validatePhone(phone);
    const cityError = validateCity(city);
    if (nameError) newErrors.fullName = nameError;
    if (phoneError) newErrors.phone = phoneError;
    if (cityError) newErrors.city = cityError;

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    // 2. Save to Supabase
    setLoading(true);
    try {
      const supabase = createClient();

      // Confirm who is logged in
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setFormError("Your session has expired. Please log in again.");
        return;
      }

      // Only these five fields can be changed. The database rules also
      // stop anyone changing their role, email or anyone else's profile.
      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: cleanPhone(phone) || null,
          city: city.trim() || null,
          experience_level: experienceLevel || null,
          preferred_process: preferredProcess || null,
        })
        .eq("id", user.id)
        .select("id");

      if (error || !data || data.length === 0) {
        setFormError("We could not save your profile. Please try again.");
        return;
      }

      setSuccess("Your profile has been saved.");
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
          <h1>Your profile</h1>
          <p>Employers will use these details to understand your background.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <Field
            id="fullName"
            label="Full name"
            type="text"
            value={fullName}
            onChange={setFullName}
            error={errors.fullName}
            autoComplete="name"
          />

          {/* Email is shown but cannot be edited here */}
          <div className={styles.field}>
            <label htmlFor="email" className={styles.label}>
              Email address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              disabled
              className={styles.input}
              style={{ background: "var(--grey-50)", color: "var(--grey-600)" }}
            />
          </div>

          <Field
            id="phone"
            label="Phone number"
            type="tel"
            value={phone}
            onChange={setPhone}
            error={errors.phone}
            autoComplete="tel"
            placeholder="98765 43210"
          />
          <Field
            id="city"
            label="City"
            type="text"
            value={city}
            onChange={setCity}
            error={errors.city}
            autoComplete="address-level2"
            placeholder="Start typing your city"
            suggestions={CITY_NAMES}
          />
          <SelectField
            id="experienceLevel"
            label="Experience level"
            value={experienceLevel}
            onChange={setExperienceLevel}
            options={EXPERIENCE_LEVELS}
            placeholder="Select your experience"
          />
          <SelectField
            id="preferredProcess"
            label="Preferred BPO process"
            value={preferredProcess}
            onChange={setPreferredProcess}
            options={BPO_PROCESSES}
            placeholder="Select a process"
          />

          <p className={styles.hint}>
            Resume upload (PDF) will be added in the next step.
          </p>

          {formError && (
            <div className={`${styles.alert} ${styles.alertError}`} role="alert">
              {formError}
            </div>
          )}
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
            {loading ? "Saving..." : "Save profile"}
          </button>
        </form>
      </div>
    </div>
  );
}