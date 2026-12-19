// The facts used by the Privacy Policy and the Terms of Service.
// Fill in every [BRACKETED] value, then ask a lawyer to review both pages.
// Only after that, change reviewedByLawyer to true.

// Saved with every new account, so you can show which version a person accepted.
// Change this whenever the Terms or Privacy Policy change in a way that matters.
export const TERMS_VERSION = "2026-12-draft";

export const LEGAL = {
  // Keep this false until a lawyer has approved the pages.
  reviewedByLawyer: false,

  version: TERMS_VERSION,
  lastUpdated: "18 December 2026",

  brandName: "BPO Connect",
  companyName: "[YOUR REGISTERED COMPANY NAME]",
  address: "[YOUR REGISTERED ADDRESS]",
  contactEmail: "[YOUR SUPPORT EMAIL]",

  grievanceOfficerName: "[NAME OF YOUR GRIEVANCE OFFICER]",
  grievanceEmail: "[GRIEVANCE EMAIL ADDRESS]",
  // How quickly you promise to reply to a complaint. Only promise what you can keep.
  grievanceResponseDays: 30,

  // Check these in your accounts before you publish.
  databaseLocation: "[CONFIRM WHERE YOUR DATABASE IS HOSTED, e.g. India (Mumbai)]",
  hostingProvider: "[YOUR WEBSITE HOSTING PROVIDER]",
  emailProvider: "[YOUR EMAIL SENDING SERVICE]",

  courtsCity: "[CITY WHOSE COURTS WILL HANDLE DISPUTES]",
};

// True while the pages are not ready to publish
export function isDraft(): boolean {
  if (!LEGAL.reviewedByLawyer) return true;
  return Object.values(LEGAL).some(
    (value) => typeof value === "string" && value.includes("[")
  );
}