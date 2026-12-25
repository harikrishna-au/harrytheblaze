import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useClerk } from "@clerk/clerk-react";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { COMPANIES, daysBetween, getCompany, todayISO } from "@/lib/companies";
import { readTarget, rememberTarget } from "@/lib/targetCompany";
import { useOnboarding } from "@/app/onboarding";
import { track } from "@/lib/analytics";
import { safeReturnPath } from "@/lib/authReturn";
import { openSupport } from "@/lib/support";
import { targetCompany, update, useStudy } from "../store";
import { passName, usePasses } from "../pricing";
import { CompanyTile, Page, PageHeader, RowLink, niceDate } from "../ui";

const setupReturn = (search: string) => {
  const path = safeReturnPath(new URLSearchParams(search).get("return_to"));
  return path && !path.startsWith("/setup") ? path : "/today";
};

export function Setup() {
  const nav = useNavigate();
  const { search } = useLocation();
  const s = useStudy();
  const today = todayISO();
  const dest = setupReturn(search);
  const editing = s.setupDone;
  const onboarding = useOnboarding();

  const [company, setCompany] = useState<string>(() => {
    const fromState = getCompany(s.company ?? undefined)?.id;
    const fromQuery = getCompany(new URLSearchParams(search).get("company") ?? undefined)?.id;
    const answered = onboarding.answers?.companies?.map(getCompany).find(Boolean)?.id;
    return fromQuery ?? fromState ?? readTarget()?.id ?? answered ?? "";
  });
  const [drive, setDrive] = useState<string>(() => s.drive ?? "");
  const [noDate, setNoDate] = useState<boolean>(() => editing && s.drive === null);
  // Came from a company's own page: show that choice instead of asking again.
  const [picking, setPicking] = useState(
    () => !getCompany(new URLSearchParams(search).get("company") ?? undefined),
  );
  const chosen = getCompany(company);
  const [errors, setErrors] = useState<{ company?: string; drive?: string }>({});

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const nextErrors: { company?: string; drive?: string } = {};

    if (!getCompany(company)) {
      nextErrors.company = "Choose a company.";
    }
    if (!noDate) {
      if (!drive) {
        nextErrors.drive = "Enter your drive date, or select “I don’t know the date yet”.";
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(drive) || drive < today) {
        nextErrors.drive = "Choose today or a future date.";
      }
    }

    setErrors(nextErrors);
    if (nextErrors.company) {
      const firstRadio = form.querySelector<HTMLInputElement>('input[name="company"]');
      firstRadio?.focus();
      return;
    }
    if (nextErrors.drive) {
      form.querySelector<HTMLInputElement>("#drive-date")?.focus();
      return;
    }

    const nextDrive = noDate ? null : drive;
    const changedCompany = editing && s.company !== company;
    rememberTarget(company);
    update({
      company,
      drive: nextDrive,
      // Skill ratings carry over to a new company. Its readiness number does not.
      ...(s.diagnostic && s.company && s.company !== company ? { diagnostic: null } : {}),
      ...(!editing || changedCompany
        ? { planStart: today, planDone: [] }
        : s.drive !== nextDrive
          ? { planStart: today }
          : {}),
    });
    // The coaches and older pages read the target company from here.
    void onboarding.save({ companies: [company] });
    if (!editing || changedCompany)
      track("plan_created", {
        company,
        days_left: nextDrive ? daysBetween(today, nextDrive) : null,
      });
    nav(dest, { replace: true });
  };

  return (
    <Page title={editing ? "Edit company and date" : "Set up your plan"} narrow>
      <PageHeader
        back={
          editing
            ? {
                to: dest,
                label: dest === "/profile" ? "Profile" : dest === "/today" ? "Home" : "Back",
              }
            : undefined
        }
        title={editing ? "Your company and drive date" : "Set up your plan"}
        sub={
          editing
            ? "Changing these updates your daily plan."
            : "Two quick choices so your daily practice matches your drive."
        }
      />

      <form className="st-stack-lg" onSubmit={onSubmit} noValidate>
        {!picking && chosen ? (
          <div className="st-hub-card">
            <CompanyTile name={chosen.name} id={chosen.id} size="md" active />
            <span className="st-row-main">
              <span className="st-row-t">{chosen.name}</span>
              <span className="st-small">{chosen.line}</span>
            </span>
            <button type="button" className="st-link" onClick={() => setPicking(true)}>
              Change
            </button>
          </div>
        ) : (
          <div>
            <fieldset
              className="st-choices two"
              aria-invalid={!!errors.company}
              aria-describedby={errors.company ? "company-error" : undefined}
            >
              <legend className="st-label">Which company are you preparing for?</legend>
              {COMPANIES.map((c) => (
                <label key={c.id} className="st-choice">
                  <input
                    type="radio"
                    name="company"
                    value={c.id}
                    checked={company === c.id}
                    onChange={() => {
                      setCompany(c.id);
                      if (errors.company) setErrors((prev) => ({ ...prev, company: undefined }));
                    }}
                  />
                  <CompanyTile name={c.name} id={c.id} size="sm" />
                  <span>{c.name}</span>
                </label>
              ))}
            </fieldset>
            {errors.company && (
              <p id="company-error" className="st-err">
                {errors.company}
              </p>
            )}
          </div>
        )}

        <div className="st-tight">
          <div className="st-field">
            <label htmlFor="drive-date">Drive date</label>
            <input
              id="drive-date"
              name="drive"
              type="date"
              className="st-input"
              min={today}
              value={noDate ? "" : drive}
              disabled={noDate}
              aria-invalid={!!errors.drive}
              aria-describedby={
                [noDate && "drive-hint", errors.drive && "drive-error"].filter(Boolean).join(" ") ||
                undefined
              }
              onChange={(e) => {
                setDrive(e.target.value);
                if (errors.drive) setErrors((prev) => ({ ...prev, drive: undefined }));
              }}
            />
            {errors.drive && (
              <p id="drive-error" className="st-err">
                {errors.drive}
              </p>
            )}
          </div>

          <label className="st-check">
            <input
              type="checkbox"
              checked={noDate}
              onChange={(e) => {
                const checked = e.target.checked;
                setNoDate(checked);
                if (checked && errors.drive) setErrors((prev) => ({ ...prev, drive: undefined }));
              }}
            />
            <span>I don’t know the date yet</span>
          </label>
          {noDate && (
            <p id="drive-hint" className="st-small">
              We will start with a 2-week plan. You can add a date any time.
            </p>
          )}
        </div>

        <div>
          <button type="submit" className="st-btn main wide">
            {editing ? "Save changes" : "Continue"}
          </button>
        </div>
      </form>
    </Page>
  );
}

export function Profile() {
  const s = useStudy();
  const passes = usePasses();
  const clerk = useClerk();
  const company = targetCompany(s);

  if (!s.user) return null;

  return (
    <Page title="Profile">
      <PageHeader
        lead={<CompanyTile name={s.user.name || s.user.email} size="lg" active />}
        title={s.user.name || "Your profile"}
        sub={s.user.email}
      />

      <section className="st-card quiet" aria-labelledby="profile-study">
        <h2 id="profile-study">Company and drive date</h2>
        <ul className="st-list">
          <li>
            <RowLink
              to="/setup?return_to=%2Fprofile"
              lead={
                company ? (
                  <CompanyTile name={company.name} id={company.id} size="sm" active />
                ) : undefined
              }
              title={company ? company.name : "No company set"}
              sub={
                s.drive
                  ? `Drive on ${niceDate(s.drive)}`
                  : company
                    ? "No drive date yet"
                    : "Choose your company and drive date"
              }
              end="Edit"
            />
          </li>
        </ul>
      </section>

      <section className="st-card quiet" aria-labelledby="profile-pass">
        <h2 id="profile-pass">Pass</h2>
        <ul className="st-list">
          <li>
            {s.pass ? (
              <div className="st-row">
                <span className="st-row-main">
                  <span className="st-row-t">{passName(s.pass)}</span>
                  <span className="st-small">
                    {s.pass.until
                      ? `Active until ${niceDate(s.pass.until)}`
                      : "Active, with no end date"}
                  </span>
                </span>
                <span className="st-receipt-status">
                  <CheckCircle2 aria-hidden="true" />
                  Active
                </span>
              </div>
            ) : (
              <RowLink
                to="/pass"
                title="Free account"
                sub="See Drive Pass and Season Pass"
                end={`From ₹${passes.drive.price}`}
              />
            )}
          </li>
        </ul>
      </section>

      <section className="st-card quiet" aria-labelledby="profile-more">
        <h2 id="profile-more">Your progress and account</h2>
        <ul className="st-list">
          <li>
            <RowLink
              to="/profile/activity"
              title="Activity and coding profiles"
              sub="Practice calendar, scores, LeetCode and other linked profiles"
            />
          </li>
          <li>
            <RowLink
              to={s.pass ? "/forge/profile" : "/pass?return_to=%2Fforge%2Fprofile"}
              title="Resume details"
              sub="Used by the resume builder and job match"
              end={s.pass ? undefined : "With a pass"}
            />
          </li>
          <li>
            <button
              type="button"
              className="st-row st-row-btn"
              onClick={() => clerk.openUserProfile()}
            >
              <span className="st-row-main">
                <span className="st-row-t">Email and password</span>
                <span className="st-small">Change how you sign in</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          </li>
          <li>
            <RowLink
              to="/feedback"
              title="Tell us what to build"
              sub="A minute of feedback shapes what comes next"
            />
          </li>
          <li>
            <button
              type="button"
              className="st-row st-row-btn"
              onClick={() => openSupport("Account help")}
            >
              <span className="st-row-main">
                <span className="st-row-t">Get help</span>
                <span className="st-small">Payments, bugs or anything else</span>
              </span>
              <ChevronRight aria-hidden="true" />
            </button>
          </li>
        </ul>
      </section>

      <section className="st-tight" aria-label="Account actions">
        <div>
          <button
            type="button"
            className="st-btn"
            onClick={() => {
              // A full load: the route guard would otherwise send this page to sign-in first.
              void clerk.signOut({ redirectUrl: "/" });
            }}
          >
            Sign out
          </button>
        </div>
        <p className="st-small">Your progress stays saved on your account.</p>
      </section>
    </Page>
  );
}

export function NotFound() {
  const { user, setupDone } = useStudy();
  const homeTo = user && setupDone ? "/today" : "/";
  const { pathname, search } = useLocation();
  // A link pasted with a stray space in it. None of our addresses has one.
  let tidy = pathname;
  try {
    tidy = decodeURIComponent(pathname).replace(/\s+/g, "");
  } catch {
    /* not a readable address */
  }
  if (/\s|%20/.test(pathname)) return <Navigate to={tidy + search} replace />;

  return (
    <Page title="Page not found">
      <div className="st-stack">
        <PageHeader
          title="We could not find this page"
          sub="The link may be old, or the address has a typo."
        />
        <div>
          <Link to={homeTo} className="st-btn main">
            Go home
          </Link>
        </div>
      </div>
    </Page>
  );
}
