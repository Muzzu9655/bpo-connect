import Link from "next/link";
import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How BPO Connect collects, uses, shares and protects personal information.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        This policy explains what personal information {LEGAL.brandName}{" "}
        collects, why we collect it, who can see it, and the choices you have.
        {" "}{LEGAL.companyName} (we, us) runs {LEGAL.brandName}.
      </p>

      <h2>1. Who we are</h2>
      <ul>
        <li>Company: {LEGAL.companyName}</li>
        <li>Address: {LEGAL.address}</li>
        <li>Contact email: {LEGAL.contactEmail}</li>
        <li>
          Grievance officer: {LEGAL.grievanceOfficerName},{" "}
          {LEGAL.grievanceEmail}
        </li>
      </ul>

      <h2>2. What we collect</h2>
      <h3>If you are a job seeker</h3>
      <ul>
        <li>
          Account details: your name, your email address and your password. We
          never see your password in readable form.
        </li>
        <li>
          Profile details you choose to add: phone number, city, experience
          level and preferred BPO process.
        </li>
        <li>Your resume, if you upload one (PDF only).</li>
        <li>
          Your applications: the jobs you apply to, your optional note to the
          employer, and the status the employer gives your application.
        </li>
        <li>Reports you send us about suspicious jobs.</li>
      </ul>
      <h3>If you are an employer</h3>
      <ul>
        <li>Account details: your name, email address and password.</li>
        <li>
          Company details: company name, location, website and description.
        </li>
        <li>HR contact details: name, email address and phone number.</li>
        <li>The jobs you post and the decisions you make on applicants.</li>
      </ul>
      <h3>For everyone</h3>
      <ul>
        <li>
          A record of when you agreed to our Terms of Service and this Privacy
          Policy, and which version you agreed to.
        </li>
        <li>
          Records of decisions made by our admin team, such as verifying an
          employer or approving a job.
        </li>
        <li>
          Like most websites, our servers and service providers process
          technical information such as your IP address and browser type, to
          keep the service running and secure.
        </li>
      </ul>

      <h2>3. Why we use your information</h2>
      <ul>
        <li>To create and secure your account and keep you logged in.</li>
        <li>
          To show jobs, let job seekers apply, and let employers manage their
          hiring.
        </li>
        <li>
          To review employers and jobs before they appear, and to investigate
          reports of suspicious jobs.
        </li>
        <li>
          To send you emails that the service needs, such as email verification
          and password reset.
        </li>
        <li>To prevent fraud and misuse, and to keep the platform secure.</li>
        <li>To answer your questions and complaints.</li>
        <li>To meet our legal obligations.</li>
      </ul>

      <h2>4. Who can see your information</h2>
      <h3>Employers you apply to</h3>
      <p>
        When you apply for a job, that employer receives your name, email
        address, phone number, city, experience level and preferred BPO process
        from your profile, plus your note, and can open your resume if you
        uploaded one. Employers cannot browse or search job seekers
        profiles. They see details only for people who applied to their jobs.
      </p>
      <p>
        If you withdraw an application, the employer can no longer open your
        resume through our service. The employer may already have saved your
        details or a copy of your resume, and we cannot control that.
      </p>
      <h3>Job seekers and visitors</h3>
      <p>
        Anyone can see published jobs, including the company name, whether our
        team has verified the employer, the salary range and the job details.
        HR contact details are never shown publicly.
      </p>
      <h3>Our admin team</h3>
      <p>
        Our admins can see company profiles, jobs and reports so they can
        review them. When you report a job, the employer is not told who
        reported it.
      </p>
      <h3>Service providers</h3>
      <p>
        We use these companies to run the service. They process information
        only to provide their service to us:
      </p>
      <ul>
        <li>Supabase: login, database and private file storage.</li>
        <li>{LEGAL.hostingProvider}: website hosting.</li>
        <li>{LEGAL.emailProvider}: sending service emails.</li>
      </ul>
      <p>Our database is hosted in: {LEGAL.databaseLocation}.</p>
      <h3>Other cases</h3>
      <p>
        We may share information when the law requires it, or to protect the
        safety of our users. We do not sell personal information, and we do not
        show advertising.
      </p>

      <h2>5. Resumes</h2>
      <p>
        Resumes are stored in private storage. They are opened only through
        short-lived links, by you, and by an employer you applied to while your
        application is active.
      </p>

      <h2>6. Cookies</h2>
      <p>
        We currently use only the cookies needed to keep you logged in and the
        service working. We do not use advertising or tracking cookies.
      </p>

      <h2>7. How long we keep your information</h2>
      <p>
        We keep your information while your account exists. You can delete
        your account at any time from Account settings. Deleting your account
        removes your login, profile and resume file, and your applications. For
        employers, it also removes the company, its jobs and the applications
        received. An employer account cannot be deleted while it has live jobs
        or applicants waiting for a decision. Backups may keep copies for a
        limited time after deletion. Records of admin decisions are kept
        without your personal details.
      </p>

      <h2>8. Security</h2>
      <p>
        We use encrypted connections, access rules that let each person see
        only the information they are allowed to see, private storage for
        resumes, and a record of admin decisions. No online service is
        completely secure, so please choose a strong password and keep it
        private.
      </p>

      <h2>9. Your rights and choices</h2>
      <p>
        Under Indian data protection law you have rights over your personal
        data, including to access it, correct it, have it erased, raise a
        grievance, and nominate another person to exercise your rights if you
        cannot.
      </p>
      <ul>
        <li>
          Correct your information: edit your profile or company profile at
          any time.
        </li>
        <li>
          Delete your information and withdraw your consent: use Delete
          account in Account settings.
        </li>
        <li>
          Anything else, or if you need help: email {LEGAL.grievanceEmail}. We
          will reply within {LEGAL.grievanceResponseDays} days.
        </li>
      </ul>
      <p>
        If you are not satisfied with our reply, you may complain to the Data
        Protection Board of India.
      </p>

      <h2>10. Children</h2>
      <p>
        {LEGAL.brandName} is for people who are at least 18 years old. We do not
        knowingly collect information from anyone under 18. If you believe a
        child has registered, please email {LEGAL.grievanceEmail} and we will
        remove the account.
      </p>

      <h2>11. Changes to this policy</h2>
      <p>
        We may update this policy. If the changes are important, we will tell
        you before they take effect. The version of the policy you accepted is
        saved with your account.
      </p>

      <h2>12. Contact us</h2>
      <p>
        Questions about this policy: {LEGAL.contactEmail}. Please also read our{" "}
        <Link href="/terms">Terms of Service</Link>.
      </p>
    </LegalPage>
  );
}