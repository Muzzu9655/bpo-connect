import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { findPlace } from "@/lib/cities";
import { SITE_URL } from "@/lib/site";

type LiveJob = { id: string; published_at: string | null; city: string };

// The list of live jobs is remembered for a while, so Google asking for the
// sitemap does not hit the database every time. Demo jobs are left out.
async function getLiveJobs(): Promise<LiveJob[]> {
  "use cache";
  cacheLife("hours");

  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("public_jobs")
    .select("id, published_at, city")
    .eq("is_demo", false)
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(1000);

  if (error) {
    throw new Error("Could not load jobs for the sitemap.");
  }
  return (data ?? []) as LiveJob[];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/jobs`, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/signup`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/login`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // If the database cannot be reached, the sitemap still lists the main pages
  let jobs: LiveJob[] = [];
  try {
    jobs = await getLiveJobs();
  } catch {
    jobs = [];
  }

  // A city page is listed only when that city has a real live job
  const citySlugs = [...new Set(jobs.map((job) => job.city))].filter((slug) =>
    findPlace(slug)
  );
  const cityPages: MetadataRoute.Sitemap = citySlugs.map((slug) => ({
    url: `${SITE_URL}/bpo-jobs/${slug}`,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const jobPages: MetadataRoute.Sitemap = jobs.map((job) => ({
    url: `${SITE_URL}/jobs/${job.id}`,
    lastModified: job.published_at ? new Date(job.published_at) : undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...pages, ...cityPages, ...jobPages];
}