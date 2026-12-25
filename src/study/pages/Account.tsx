import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { GENERAL, daysBetween, getCompany, todayISO } from "@/lib/companies";
import { readTarget, rememberTarget } from "@/lib/targetCompany";
import { useOnboarding } from "@/app/onboarding";
import { track } from "@/lib/analytics";
import { safeReturnPath } from "@/lib/authReturn";
import { CompanyPicker } from "../CompanyPicker";
import { DriveCalendar } from "../DriveCalendar";
import { ContactFields, EMPTY_DRAFT, draftError } from "../ContactForm";
import { useContact } from "../contact";
import { mayAsk, toMobile } from "../../../supabase/functions/_shared/contact";
import { companyPatch, update, useStudy } from "../store";
import { Page, PageHeader, niceDate } from "../ui";
import "../profile.css";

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
  // Never ticked for them: the date is what makes the plan theirs, so they are asked for it.
  const [noDate, setNoDate] = useState(false);
  const chosen = getCompany(company);
  // The company is known already, from their link or their plan: show it instead of asking again.
  const [picking, setPicking] = useState(!chosen);
  // A tap settles it and folds the choices away. Arrow keys pass through every choice, so they do not.
  const tapped = useRef(false);
  /** Each company has its own date. */
  const pick = (id: string) => {
    setCompany(id);
    const date = id === s.company ? s.drive : (s.profiles[id]?.drive ?? null);
    setDrive(date ?? "");
    setNoDate(false);
  };
  const [errors, setErrors] = useState<{ company?: string; drive?: string; phone?: string }>({});
  // New students only, and only when the number can really be saved. Later it is on the profile.
  const contact = useContact();
  const askNumber =
    !editing && typeof contact.contact !== "string" && mayAsk(contact.contact) && !!chosen;
  const [number, setNumber] = useState(EMPTY_DRAFT);
  const sawNumber = useRef(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const nextErrors: { company?: string; drive?: string; phone?: string } = {};

    if (!getCompany(company)) {
      nextErrors.company = "Choose a company.";
    }
    if (!noDate) {
      if (!drive) {
        nextErrors.drive = "Pick your test date, or select “I don’t know the date yet”.";
      } else if (!/^\d{4}-\d{2}-\d{2}$/.test(drive) || drive < today) {
        nextErrors.drive = "Choose today or a future date.";
      }
    }

    if (askNumber && draftError(number)) nextErrors.phone = draftError(number);

    setErrors(nextErrors);
    if (nextErrors.company) {
      const firstRadio = form.querySelector<HTMLInputElement>('input[name="company"]');
      firstRadio?.focus();
      return;
    }
    if (nextErrors.drive) {
      form.querySelector<HTMLButtonElement>('#drive-date td button[tabindex="0"]')?.focus();
      return;
    }

    if (nextErrors.phone) {
      form
        .querySelector<HTMLInputElement>(
          toMobile(number.phone) ? ".ct-agree input" : "input[type=tel]",
        )
        ?.focus();
      return;
    }

    if (askNumber) {
      // The plan never waits for this. If it fails, Home asks again.
      const given = !!number.phone.trim();
      if (given) {
        track("contact_saved", { from: "setup" });
        void contact.save(number.phone, "setup").catch(() => {});
      } else if (sawNumber.current) {
        track("contact_skipped", { from: "setup" });
        void contact.skip().catch(() => {});
      }
    }
    const nextDrive = noDate ? null : drive;
    const changedCompany = editing && s.company !== company;
    rememberTarget(company);
    // A company they prepared for before comes back with its own finished days.
    const moved = companyPatch(s, company, today);
    update({
      ...moved,
      drive: nextDrive,
      ...((moved.drive !== undefined ? moved.drive : s.drive) !== nextDrive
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
    <Page title={editing ? "Edit company and date" : "Set up your plan"}>
      <PageHeader
        back={
          editing
            ? {
                to: dest,
                label: dest === "/profile" ? "Profile" : dest === "/today" ? "Home" : "Back",
              }
            : undefined
        }
        title={
          chosen && !picking && !s.drive
            ? `When is your ${chosen === GENERAL ? "first" : chosen.name} test?`
            : editing
              ? "Your company and test date"
              : "Set up your plan"
        }
        sub="Your plan fits the days you have. You can change this any time."
      />

      <form className="st-stack-lg" onSubmit={onSubmit} noValidate>
        {!picking && chosen ? (
          <div className="su-co">
            <div>
              <h2>{chosen.name}</h2>
              <p className="st-small">{chosen.line}</p>
            </div>
            <button type="button" className="st-btn" onClick={() => setPicking(true)}>
              Change<span className="sr"> company</span>
            </button>
          </div>
        ) : (
          <div>
            <fieldset
              className="cpk-row"
              onPointerDown={() => (tapped.current = true)}
              onKeyDown={() => (tapped.current = false)}
              aria-invalid={!!errors.company}
              aria-describedby={errors.company ? "company-error" : undefined}
            >
              <legend className="st-label">Which company are you preparing for?</legend>
              <CompanyPicker
                name="company"
                value={company}
                other="Not sure yet"
                extra={s.own.map((c) => c.id)}
                onPick={(id) => {
                  pick(id);
                  if (tapped.current) setPicking(false);
                  if (errors.company) setErrors((prev) => ({ ...prev, company: undefined }));
                }}
              />
            </fieldset>
            {errors.company && (
              <p id="company-error" className="st-err">
                {errors.company}
              </p>
            )}
          </div>
        )}

        <div className="dd" hidden={!chosen}>
          <h2 id="drive-h">Test date</h2>
          <div className="dd-cols">
            <DriveCalendar
              id="drive-date"
              labelledBy="drive-h"
              describedBy={errors.drive ? "drive-error" : undefined}
              today={today}
              value={noDate ? "" : drive}
              invalid={!!errors.drive}
              onPick={(d) => {
                setDrive(d);
                setNoDate(false);
                setErrors((prev) => ({ ...prev, drive: undefined }));
              }}
            />
            <div className="dd-side" aria-live="polite">
              {!noDate && drive >= today ? (
                <>
                  <p className="st-small">{niceDate(drive)}</p>
                  <p className="dd-num">
                    <strong>{daysBetween(today, drive)}</strong>
                    {daysBetween(today, drive) === 1 ? "day to prepare" : "days to prepare"}
                  </p>
                </>
              ) : (
                <>
                  <p className="st-small">
                    {noDate ? "Until you know the date" : "Tap your test day"}
                  </p>
                  <p className="dd-num">
                    <strong>14</strong>
                    {noDate ? "days, to begin with" : "days without a date"}
                  </p>
                </>
              )}
              <label className="st-check">
                <input
                  type="checkbox"
                  checked={noDate}
                  onChange={(e) => {
                    setNoDate(e.target.checked);
                    setErrors((prev) => ({ ...prev, drive: undefined }));
                  }}
                />
                <span>I don’t know the date yet</span>
              </label>
            </div>
          </div>
          {errors.drive && (
            <p id="drive-error" className="st-err" role="alert">
              {errors.drive}
            </p>
          )}
        </div>

        {askNumber && (
          <ContactFields
            label="WhatsApp number (optional)"
            onSeen={() => (sawNumber.current = true)}
            draft={number}
            error={errors.phone ?? ""}
            onChange={(d) => {
              setNumber(d);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
            }}
          />
        )}

        <div className="su-save">
          <button type="submit" className="st-btn main wide">
            {editing && s.drive ? "Save changes" : "Show my plan"}
          </button>
        </div>
      </form>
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
