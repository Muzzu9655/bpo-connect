import { createBrowserClient } from "@supabase/ssr";

// Creates the connection to Supabase for code that runs in the browser.
// Any page or form that needs the database will call createClient().
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  // A clear message if the .env.local file is missing or has a typo
  if (!url || !key) {
    throw new Error(
      "Supabase settings are missing. Check your .env.local file and restart the site."
    );
  }

  return createBrowserClient(url, key);
}