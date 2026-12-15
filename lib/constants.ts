// Shared choices used by forms and filters across the site.
// "value" is what is saved in the database. "label" is what people see.

export const EXPERIENCE_LEVELS = [
  { value: "fresher", label: "Fresher (no experience)" },
  { value: "under_1_year", label: "Less than 1 year" },
  { value: "1_to_3_years", label: "1 to 3 years" },
  { value: "3_to_5_years", label: "3 to 5 years" },
  { value: "over_5_years", label: "More than 5 years" },
];

export const BPO_PROCESSES = [
  { value: "voice", label: "Voice process / Customer support" },
  { value: "non_voice", label: "Non-voice process" },
  { value: "chat_email", label: "Chat and Email support" },
  { value: "technical_support", label: "Technical support" },
  { value: "back_office", label: "Back-office operations" },
];

// ---------- Added for jobs ----------

export const MARKET_TYPES = [
  { value: "domestic", label: "Domestic (India)" },
  { value: "international", label: "International" },
];

// What employers see next to each of their jobs
export const JOB_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending_review: "Waiting for review",
  published: "Live",
  rejected: "Not approved",
  closed: "Closed",
};