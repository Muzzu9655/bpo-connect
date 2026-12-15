// The reasons a candidate can choose when reporting a job.
// "value" is saved in the database and must match migration 008.
export const REPORT_REASONS = [
  {
    value: "asks_for_money",
    label: "Asks candidates for money (registration, training or deposit fees)",
  },
  { value: "fake_company", label: "The company or the job looks fake" },
  {
    value: "salary_mismatch",
    label: "The salary or details do not match what was advertised",
  },
  {
    value: "off_platform",
    label: "Asks candidates to contact them outside BPO Connect (WhatsApp, Telegram, personal number)",
  },
  { value: "inappropriate", label: "Inappropriate or offensive content" },
  { value: "other", label: "Something else (please explain)" },
];