import { Link } from "react-router-dom";
import Header from "@/components/Header";
import SEO from "@/components/SEO";
import { openConsentSettings } from "@/lib/consent";
import { DISPLAY, WRAP } from "@/pages/companies/ui";

const CONTACT = "nallanahk@gmail.com";
const UPDATED = "23 December 2026";

const sections: Array<{ title: string; body: React.ReactNode }> = [
  {
    title: "Who we are",
    body: (
      <p>
        you’re selected is an independent placement-practice website for students in India. This
        policy explains what personal data we collect, why, who we share it with, and the choices
        you have. Contact us at{" "}
        <a className="underline" href={`mailto:${CONTACT}`}>
          {CONTACT}
        </a>
        .
      </p>
    ),
  },
  {
    title: "What we collect",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li>
          <b>Account details.</b> Your name, email address and sign-in details, handled by our
          sign-in provider.
        </li>
        <li>
          <b>What you do on the site.</b> Practice scores, progress, your placement plan, saved
          resumes and the answers you submit.
        </li>
        <li>
          <b>Voice and text answers.</b> If you use the AI mock interview or the communication
          rounds, your microphone is used only when you start a round, and your spoken or typed
          answers are processed to transcribe and score them.
        </li>
        <li>
          <b>Forms you send.</b> Feedback, feature requests, surveys, support messages, blog posts
          and Connect bookings or applications.
        </li>
        <li>
          <b>Payments.</b> Payment is handled by Razorpay. We receive the payment status, amount and
          reference. We never see or store your card or UPI details.
        </li>
        <li>
          <b>Usage data.</b> A random browser ID, the pages you open, the page you came from,
          campaign tags in the link (UTM), and whether you use a phone or a computer. This is our
          own analytics. It does not contain your name or email, and it stays off if your browser
          sends Do Not Track.
        </li>
        <li>
          <b>On your device.</b> Your plan, progress and choices are kept in your browser storage so
          the site works without an account where possible.
        </li>
      </ul>
    ),
  },
  {
    title: "Why we use it",
    body: (
      <p>
        To run your account and the features you ask for, take and confirm payments, answer support
        requests, keep the site secure, understand which parts are used so we can improve them, and,
        only if you accept, measure site usage with Google Analytics and Microsoft Clarity and
        measure our advertising. We do not sell your personal data.
      </p>
    ),
  },
  {
    title: "Cookies, analytics, visit recordings and the advertising pixel",
    body: (
      <>
        <p>
          We load Google Analytics (through Google Tag Manager), Microsoft Clarity and a Meta
          (Facebook) advertising pixel only if you press Accept in the notice. If you decline, or
          ignore it, none of them load. If you accepted an earlier notice that named fewer of these,
          the ones it named keep loading until you choose again. You can change your choice at any
          time.
        </p>
        <p className="mt-3">
          Google Analytics sets cookies and receives the pages you open, actions such as scrolling,
          link clicks and form use, and your device, browser and approximate location. We keep
          Google’s advertising uses of this data switched off.
        </p>
        <p className="mt-3">
          Microsoft Clarity sets cookies and records how you use our pages: the pages you open, page
          layout, clicks, taps, scrolling and mouse movement, and your device, browser and
          approximate location. We use the recordings and heatmaps to find and fix problems. Clarity
          is set to hide page text and what you type before it leaves your browser. Arena match and
          invite pages are not recorded. Microsoft handles this data under the{" "}
          <a
            href="https://www.microsoft.com/privacy/privacystatement"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline underline-offset-2"
          >
            Microsoft Privacy Statement
          </a>
          .
        </p>
        <p className="mt-3">
          <button
            type="button"
            onClick={openConsentSettings}
            className="font-semibold underline underline-offset-2"
          >
            Open cookie settings
          </button>
        </p>
        <p className="mt-3">
          Our pages also include a Google AdSense script. We do not currently show ads from it in
          the app. If that changes, we will update this policy and ask for your choice first.
        </p>
      </>
    ),
  },
  {
    title: "Who we share it with",
    body: (
      <>
        <p>
          We use service providers to run the site. They process data for us and for their own
          security and legal duties:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Clerk, for sign-in and accounts</li>
          <li>Supabase and Amazon Web Services, for databases and file storage</li>
          <li>Razorpay, for payments</li>
          <li>Cloudflare, for hosting</li>
          <li>
            AI and speech providers (such as Amazon Web Services, OpenAI and Microsoft Azure
            Speech), for the AI interview and the communication rounds
          </li>
          <li>Google, for usage analytics, only if you accept</li>
          <li>Microsoft, for Clarity visit recordings and heatmaps, only if you accept</li>
          <li>Meta, only if you accept the advertising pixel</li>
          <li>Email and support tools, to reply to you</li>
        </ul>
        <p className="mt-3">
          Some of these providers process data outside India. We also share data when the law
          requires it, or to protect our users and the site. If you book a Connect call, the senior
          you book and our Connect team see the details needed to arrange it.
        </p>
      </>
    ),
  },
  {
    title: "How long we keep it",
    body: (
      <p>
        We keep your data while your account is active and for as long as we need it to provide the
        service, keep payment and tax records, resolve disputes and meet legal duties. You can ask
        us to delete your account and data at any time (see below).
      </p>
    ),
  },
  {
    title: "Your choices and rights",
    body: (
      <>
        <p>
          You can ask us to show you what we hold about you, correct it, delete it, or stop using
          it. You can withdraw any consent you gave.
        </p>
        <p className="mt-3">
          Email{" "}
          <a className="underline" href={`mailto:${CONTACT}`}>
            {CONTACT}
          </a>{" "}
          from the address on your account. We aim to reply within 30 days. This address is also our
          grievance contact. If you are not satisfied with our answer, you can complain to the Data
          Protection Board of India once it is operating.
        </p>
      </>
    ),
  },
  {
    title: "Young users",
    body: (
      <p>
        you’re selected is built for college students. If you are under 18, please use the site
        together with a parent or guardian, and have them contact us if you want your data removed.
      </p>
    ),
  },
  {
    title: "Security",
    body: (
      <p>
        We use well-known providers and access controls to protect your data, but no online service
        is completely secure. Please use a strong password and tell us at once if you think your
        account was misused.
      </p>
    ),
  },
  {
    title: "Changes to this policy",
    body: (
      <p>
        If we change this policy in a way that matters, we will update the date below and, where the
        law requires, ask for your choice again. See also our{" "}
        <Link to="/terms" className="underline">
          Terms of Service
        </Link>
        .
      </p>
    ),
  },
];

const PrivacyPolicy = () => (
  <div className="min-h-screen bg-[var(--color-paper)] font-sans text-[var(--color-ink)]">
    <SEO
      title="Privacy Policy | you’re selected"
      description="What personal data you’re selected collects, why, who we share it with, and the choices you have."
    />
    <Header />
    <main className={`${WRAP} max-w-[820px] pb-20 pt-28 lg:pt-32`}>
      <p className="text-base font-medium text-[var(--color-muted)]">Legal</p>
      <h1 className={`${DISPLAY} mt-3 text-[clamp(2.25rem,5vw,3.5rem)] leading-[0.95]`}>
        Privacy Policy
      </h1>
      <p className="mt-4 text-sm text-[var(--color-muted)]">Last updated {UPDATED}</p>
      <div className="mt-10 grid gap-9">
        {sections.map((s) => (
          <section key={s.title} aria-labelledby={s.title.replace(/\W+/g, "-")}>
            <h2 id={s.title.replace(/\W+/g, "-")} className="text-xl font-semibold">
              {s.title}
            </h2>
            <div className="mt-2 text-[15px] leading-relaxed">{s.body}</div>
          </section>
        ))}
      </div>
    </main>
  </div>
);

export default PrivacyPolicy;
