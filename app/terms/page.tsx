import Link from "next/link";
import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The rules for using BPO Connect as a job seeker or as an employer.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>
        These terms are the agreement between you and {LEGAL.companyName} (we,
        us), which runs {LEGAL.brandName}. By creating an account you agree to
        them. Please also read our{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>

      <h2>1. What {LEGAL.brandName} is</h2>
      <p>
        {LEGAL.brandName} is a recruitment consultancy and online hiring
        platform for BPO jobs. We connect job seekers with employers. We do not
        guarantee that you will get a job, or that an employer will find a
        suitable candidate.
      </p>

      <h2>2. Who can use it</h2>
      <ul>
        <li>You must be at least 18 years old.</li>
        <li>
          The information you give us must be true, and you must keep it up to
          date.
        </li>
        <li>You may have only one account.</li>
        <li>
          You are responsible for what happens on your account. Keep your
          password private and tell us at once if someone else uses it.
        </li>
      </ul>

      <h2>3. For job seekers</h2>
      <ul>
        <li>Creating an account and applying for jobs is free.</li>
        <li>
          When you apply, the employer receives the details described in our
          Privacy Policy, and can open your resume.
        </li>
        <li>
          No employer on {LEGAL.brandName} may ask you for money, such as
          registration, training, uniform or deposit fees. If anyone does,
          please use the Report this job link and do not pay.
        </li>
        <li>
          Do not upload a resume or details that belong to someone else.
        </li>
      </ul>

      <h2>4. For employers</h2>
      <ul>
        <li>
          Our team reviews every company, and every job before it goes live.
          We may approve, reject, or remove them, and we will give a reason
          when we reject.
        </li>
        <li>
          Job details must be accurate, including the salary range, location,
          role and experience required.
        </li>
        <li>
          You must not ask candidates for money at any stage of hiring.
        </li>
        <li>
          You must not ask candidates to contact you outside {LEGAL.brandName}
          before they have applied, for example by posting personal phone
          numbers, WhatsApp or Telegram links in a job.
        </li>
        <li>
          Your jobs and hiring must follow the law and must not discriminate
          unlawfully.
        </li>
        <li>
          Candidate details you receive through applications may be used only
          for hiring for that job. You must keep them private and secure, and
          not sell or share them.
        </li>
        <li>
          Fees for hiring through {LEGAL.brandName} are agreed with you
          separately in writing.
        </li>
      </ul>

      <h2>5. What Verified employer means</h2>
      <p>
        A Verified employer badge means our team completed our checks on that
        company at the time. It is not a guarantee about the company, its jobs
        or how it treats candidates. Always take care when sharing personal
        details.
      </p>

      <h2>6. Reporting and moderation</h2>
      <p>
        Job seekers can report suspicious jobs. We review reports and may
        remove jobs, reject companies, or suspend accounts. A report does not
        remove a job by itself.
      </p>

      <h2>7. What you must not do</h2>
      <ul>
        <li>Post false, misleading or illegal content.</li>
        <li>Pretend to be another person or company.</li>
        <li>
          Collect other users details, or use automated tools to copy the
          site.
        </li>
        <li>Harass other users, or send spam.</li>
        <li>Try to break, overload or get around the security of the service.</li>
      </ul>

      <h2>8. Your content</h2>
      <p>
        You keep ownership of what you upload, such as your resume or job
        text. You give us permission to store it and show it to the people
        described in the Privacy Policy, only to run the service.
      </p>

      <h2>9. Ending your account</h2>
      <p>
        You can delete your account at any time from Account settings. We may
        suspend or close an account that breaks these terms. Some parts of
        these terms continue after an account ends, such as the limits on our
        responsibility.
      </p>

      <h2>10. Limits on our responsibility</h2>
      <p>
        We provide the service as it is. We do not guarantee that it will
        always be available or free of errors. To the extent the law allows, we
        are not responsible for the actions of employers or job seekers, or for
        any job offer, hiring decision or loss that arises from using the
        service.
      </p>

      <h2>11. Governing law</h2>
      <p>
        These terms are governed by the laws of India. Disputes will be handled
        by the courts at {LEGAL.courtsCity}.
      </p>

      <h2>12. Changes and contact</h2>
      <p>
        We may update these terms. If the changes are important, we will tell
        you before they take effect. The version you accepted is saved with
        your account. Questions: {LEGAL.contactEmail}.
      </p>
    </LegalPage>
  );
}