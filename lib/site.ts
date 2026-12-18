// Basic facts about the site, used by the SEO files.
export const SITE_NAME = "BPO Connect";

export const SITE_TAGLINE = "BPO jobs in Bengaluru";

// The full address of the site, without a trailing slash.
// Set NEXT_PUBLIC_SITE_URL in .env.local and on your hosting.
function readSiteUrl(): string {
  const value = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");
  try {
    new URL(value);
    return value;
  } catch {
    return "http://localhost:3000";
  }
}

export const SITE_URL = readSiteUrl();