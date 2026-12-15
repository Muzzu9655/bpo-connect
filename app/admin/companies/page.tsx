import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/require-admin";
import { formatDate } from "@/components/jobs/JobCard";
import CompanyReviewActions from "@/components/admin/CompanyReviewActions";
import styles from "@/components/admin/Admin.module.css";

export const metadata: Metadata = {
  title: "Review Employers",
  robots: { index: false },
};

const TABS = [
  { value: "pending", label: "Waiting for review" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "all", label: "All" },
];

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
};

const badgeClass: Record<string, string> = {
  pending: styles.pending,
  verified: styles.verified,
  rejected: styles.rejected,
};

// A free email address is a reason to look more closely, not a proof of fraud
const FREE_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "yahoo.in",
  "outlook.com",
  "hotmail.com",
  "rediffmail.com",
  "icloud.com",
  "proton.me",
  "protonmail.com",
];

function usesFreeEmail(email: string | null): boolean {
  const domain = email?.split("@")[1]?.toLowerCase();
  return domain ? FREE_EMAIL_DOMAINS.includes(domain) : false;
}

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function first(value: string | string[] | undefined): string {
  const single = Array.isArray(value) ? value[0] : value;
  return (single ?? "").trim();
}

// Runs on the server for every visit, because it depends on who is logged in.
async function CompaniesContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Wait for a real visitor (avoids the pre-build time warning)
  await connection();

  // Sends anyone who is not a logged-in admin somewhere else
  const { supabase } = await requireAdmin();

  const params = await searchParams;
  const requested = first(params.status);
  const status = TABS.some((tab) => tab.value === requested)
    ? requested
    : "pending";

  // Counts for the three tabs
  const countFor = async (value: string) => {
    const { count } = await supabase
      .from("companies")
      .select("id", { count: "exact", head: true })
      .eq("verification_status", value);
    return count ?? 0;
  };
  const [pendingCount, verifiedCount, rejectedCount] = await Promise.all([
    countFor("pending"),
    countFor("verified"),
    countFor("rejected"),
  ]);
  const counts: Record<string, number | null> = {
    pending: pendingCount,
    verified: verifiedCount,
    rejected: rejectedCount,
    all: null,
  };

  // Oldest first in the waiting list, so nobody waits forever
  let query = supabase
    .from("companies")
    .select(
      "id, name, location, website, description, hr_name, hr_email, hr_phone, verification_status, rejection_reason, created_at"
    )
    .order("created_at", { ascending: status === "pending" })
    .limit(50);

  if (status !== "all") {
    query = query.eq("verification_status", status);
  }

  const { data: companies, error } = await query;

  if (error) {
    return (
      <div className={styles.wrap}>
        <div className={styles.empty}>
          <h1>We could not load the employers</h1>
          <p>Please refresh the page or try again in a few minutes.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <Link href="/admin" className={styles.back}>
        &larr; Back to admin
      </Link>

      <div className={styles.header}>
        <h1>Review employers</h1>
        <p className={styles.sub}>
          Candidates see a green Verified employer badge only for companies
          you verify here.
        </p>
      </div>

      <div className={styles.checklist}>
        <strong>Before you verify, suggested checks</strong>
        <ul>
          <li>The website exists and matches the company name and location.</li>
          <li>
            The HR email uses the company&apos;s own domain, not a free email
            address.
          </li>
          <li>
            You called the HR number, and the person confirmed the company is
            hiring through BPO Connect.
          </li>
          <li>
            Registration details, where the company has them, match public
            business records.
          </li>
        </ul>
      </div>

      <nav className={styles.tabs} aria-label="Filter by status">
        {TABS.map((tab) => (
          <Link
            key={tab.value}
            href={`/admin/companies?status=${tab.value}`}
            className={`${styles.tab} ${status === tab.value ? styles.tabActive : ""}`}
          >
            {tab.label}
            {counts[tab.value] !== null ? ` (${counts[tab.value]})` : ""}
          </Link>
        ))}
      </nav>

      {companies.length === 0 ? (
        <div className={styles.empty}>
          <h2>Nothing here</h2>
          <p>No companies match this filter right now.</p>
        </div>
      ) : (
        <>
          <p className={styles.count}>
            {companies.length}{" "}
            {companies.length === 1 ? "company" : "companies"} shown
          </p>

          <ul className={styles.list}>
            {companies.map((company) => (
              <li key={company.id} className={styles.card}>
                <div className={styles.top}>
                  <h2 className={styles.name}>{company.name}</h2>
                  <span
                    className={`${styles.badge} ${badgeClass[company.verification_status] ?? ""}`}
                  >
                    {STATUS_LABELS[company.verification_status] ??
                      company.verification_status}
                  </span>
                </div>

                <dl className={styles.details}>
                  <div className={styles.detail}>
                    <dt>Location</dt>
                    <dd>{company.location}</dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>Website</dt>
                    <dd>
                      {company.website?.startsWith("http") ? (
                        <a
                          href={company.website}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                        >
                          {company.website}
                        </a>
                      ) : (
                        "Not provided"
                      )}
                    </dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>HR contact</dt>
                    <dd>{company.hr_name || "Not provided"}</dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>HR email</dt>
                    <dd>
                      {company.hr_email || "Not provided"}
                      {usesFreeEmail(company.hr_email) && (
                        <span className={styles.flag}>Free email address</span>
                      )}
                    </dd>
                  </div>
                  <div className={styles.detail}>
                    <dt>HR phone</dt>
                    <dd>{company.hr_phone || "Not provided"}</dd>
                  </div>
                </dl>

                {company.description && (
                  <p className={styles.description}>{company.description}</p>
                )}

                {company.verification_status === "rejected" &&
                  company.rejection_reason && (
                    <p className={styles.reason}>
                      Rejection reason: {company.rejection_reason}
                    </p>
                  )}

                <p className={styles.meta}>
                  Registered on {formatDate(company.created_at)}
                </p>

                <CompanyReviewActions
                  companyId={company.id}
                  status={company.verification_status}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminCompaniesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="section section-grey">
      <div className="container">
        <Suspense fallback={<p>Loading employers...</p>}>
          <CompaniesContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}