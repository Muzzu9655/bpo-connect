import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Pages that only logged-in people use. Search engines should skip them.
const PRIVATE_PATHS = [
  "/account",
  "/admin",
  "/auth/",
  "/candidate/",
  "/dashboard",
  "/employer/",
  "/forgot-password",
  "/home",
  "/reset-password",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}