import { useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useClerk, useUser } from "@clerk/clerk-react";
import {
  CalendarPlus,
  ChevronRight,
  KeyRound,
  LifeBuoy,
  LogOut,
  Smartphone,
  MessageSquareHeart,
  type LucideIcon,
} from "lucide-react";
import { GENERAL, daysBetween, getCompany, streak, todayISO } from "@/lib/companies";
import { openSupport } from "@/lib/support";
import { track } from "@/lib/analytics";
import {
  NUMBER_NOTICE,
  WHATSAPP_CONSENT,
  maskMobile,
} from "../../../supabase/functions/_shared/contact";
import { CLERK_COLOURS } from "../clerkLook";
import { ContactForm } from "../ContactForm";
import { useContact } from "../contact";
import { Icon3d, type IconName } from "../Icon3d";
import { passName, usePasses } from "../pricing";
import { targetCompany, useStudy } from "../store";
import { Page, companyMonogram, niceDate } from "../ui";
import "../profile.css";

const TILES: [to: string, icon: IconName, title: string, what: string][] = [
  ["/profile/activity", "progress", "Activity", "Calendar and coding profiles"],
  ["/forge/profile", "resume", "Resume details", "What your resume is built from"],
  ["/progress", "result", "Progress", "Every skill and score"],
  ["/mistakes", "mistakes", "Mistakes", "Questions to put right"],
];

const Act = ({
  icon: Icon,
  title,
  sub,
  to,
  onClick,
  expanded,
}: {
  icon: LucideIcon;
  title: string;
  sub: string;
  to?: string;
  onClick?: () => void;
  /** Set when it opens something just below itself. */
  expanded?: boolean;
}) => {
  const inside: ReactNode = (
    <>
      <span className="pf-ico">
        <Icon aria-hidden="true" />
      </span>
      <span className="st-row-main">
        <span className="st-row-t">{title}</span>
        <span className="st-small" aria-live={expanded === undefined ? undefined : "polite"}>
          {sub}
        </span>
      </span>
      <ChevronRight aria-hidden="true" />
    </>
  );
  return to ? (
    <Link to={to} className="st-row">
      {inside}
    </Link>
  ) : (
    <button type="button" className="st-row st-row-btn" onClick={onClick} aria-expanded={expanded}>
      {inside}
    </button>
  );
};

/** Their mobile number, and WhatsApp reminders: add, change or delete. */
function MobileNumber() {
  const { contact, remove, whatsapp } = useContact();
  const [open, setOpen] = useState<"" | "mine" | "form">("");
  const [note, setNote] = useState("");
  if (contact === "waiting") return null;
  const phone = typeof contact === "string" ? null : contact.phone;
  const reminders = typeof contact !== "string" && contact.whatsapp;
  return (
    <>
      <Act
        icon={Smartphone}
        title="Mobile number"
        sub={
          contact === "failed"
            ? "Could not be loaded. Open this page again in a minute."
            : note ||
              (phone
                ? `${maskMobile(phone)}${reminders ? ", with WhatsApp reminders" : ""}`
                : "Add it to keep your account safe")
        }
        expanded={contact === "failed" ? undefined : !!open}
        onClick={() => {
          if (contact === "failed") return;
          setNote("");
          setOpen(open ? "" : phone ? "mine" : "form");
        }}
      />
      {open === "mine" && phone && (
        <div className="ct-mine">
          <p className="st-small">{NUMBER_NOTICE}</p>
          <label className="st-check ct-agree">
            <input
              type="checkbox"
              checked={reminders}
              onChange={(e) =>
                whatsapp(e.target.checked).catch((err: Error) => setNote(err.message))
              }
            />
            <span>{WHATSAPP_CONSENT}</span>
          </label>
          <div className="st-actions">
            <button type="button" className="st-btn" onClick={() => setOpen("form")}>
              Change number
            </button>
            <button
              type="button"
              className="st-link"
              onClick={() =>
                remove()
                  .then(() => {
                    setOpen("");
                    setNote("Deleted. We will not use it again.");
                    track("contact_removed", {});
                  })
                  .catch((e: Error) => setNote(e.message))
              }
            >
              Delete my number
            </button>
          </div>
        </div>
      )}
      {open === "form" && (
        <div className="ct-mine">
          <ContactForm
            from="profile"
            cancel="Cancel"
            whatsapp={reminders}
            onCancel={() => setOpen("")}
            onDone={() => setOpen("")}
          />
        </div>
      )}
    </>
  );
}

export function Avatar({ name }: { name: string }) {
  const { user } = useUser();
  // Clerk makes a picture of initials for everyone. Only a photo they added is worth showing.
  return user?.hasImage && user.imageUrl ? (
    <img className="pf-face" src={user.imageUrl} alt="" width={96} height={96} />
  ) : (
    <span className="pf-face" aria-hidden="true">
      {companyMonogram(name)}
    </span>
  );
}

export function Profile() {
  const s = useStudy();
  const passes = usePasses();
  const clerk = useClerk();
  const { user } = useUser();
  const company = targetCompany(s);
  if (!s.user) return null;

  const today = todayISO();
  const left = s.drive ? daysBetween(today, s.drive) : null;
  const others = Object.keys(s.profiles).filter((id) => id !== s.company);
  const run = streak(s.days, today);
  const pass = s.pass;
  const infy = pass ? null : s.infy;
  const passDays = pass?.id === "season" ? passes.season.days : passes.drive.days;
  const ending = pass?.daysLeft != null && pass.daysLeft <= 7;
  const facts: [number, string][] = [
    [s.days.length, s.days.length === 1 ? "day practised" : "days practised"],
    [run, run === 1 ? "day in a row" : "days in a row"],
    [Object.keys(s.sets).length, Object.keys(s.sets).length === 1 ? "set done" : "sets done"],
    [s.solved.length + s.lab.length, "coding solved"],
  ];

  return (
    <Page title="Profile" wide>
      <header className="pf-hero">
        <Avatar name={s.user.name} />
        <div className="pf-who">
          <h1>{s.user.name}</h1>
          <p>{s.user.email}</p>
          {user?.createdAt && (
            <p className="st-small">
              Here since{" "}
              {user.createdAt.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </p>
          )}
        </div>
        <dl className="pf-facts">
          {facts.map(([n, label]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="pf-two">
        <section className="pf-card co" aria-labelledby="pf-co">
          <div className="pf-card-top">
            <div>
              <h2 id="pf-co">
                {!company
                  ? "No company yet"
                  : company.id === GENERAL.id
                    ? "Any company"
                    : company.name}
              </h2>
              <p className="st-small">
                {!company
                  ? "Pick one to get a plan for it"
                  : s.drive
                    ? `Test on ${niceDate(s.drive)}`
                    : "No test date yet"}
              </p>
            </div>
            <Link to="/setup?return_to=%2Fprofile" className="st-btn">
              {company ? "Edit" : "Choose"}
              <span className="sr"> company and test date</span>
            </Link>
          </div>
          {!company ? null : left === null ? (
            <Link to="/setup?return_to=%2Fprofile" className="pf-add">
              <CalendarPlus aria-hidden="true" /> Add your test date to fit the plan to it
            </Link>
          ) : (
            <p className="pf-big">
              <strong>{Math.max(left, 0)}</strong>
              {left > 0
                ? left === 1
                  ? "day to your test"
                  : "days to your test"
                : left === 0
                  ? "days left. It is today."
                  : "days left. The date has passed."}
            </p>
          )}
          {others.length > 0 && (
            <p className="pf-others">
              <span className="st-small">Also in your list</span>
              {others.slice(0, 4).map((id) => (
                <span key={id}>{getCompany(id)?.name}</span>
              ))}
              {others.length > 4 && <span className="st-small">+{others.length - 4} more</span>}
            </p>
          )}
        </section>

        <section className="pf-card pass" aria-labelledby="pf-pass">
          <div className="pf-card-top">
            <Icon3d name="pass" size={64} />
            <div>
              <h2 id="pf-pass">{pass ? passName(pass) : infy ? "Infy Pass" : "Free account"}</h2>
              <p className="st-small">
                {infy
                  ? `Infosys practice, until ${niceDate(infy.until)}`
                  : !pass
                    ? "The first sets and 3 job scores are open"
                    : pass.until
                      ? `Runs until ${niceDate(pass.until)}`
                      : "Yours for good"}
              </p>
            </div>
          </div>
          {pass ? (
            <>
              {pass.daysLeft !== null && (
                <>
                  <p className="pf-big">
                    <strong>{pass.daysLeft}</strong> {pass.daysLeft === 1 ? "day" : "days"} left
                  </p>
                  <span
                    className={`pf-bar${ending ? " ending" : ""}`}
                    style={{ "--p": Math.min(1, pass.daysLeft / passDays) } as CSSProperties}
                  />
                </>
              )}
              {passes.live && (pass.id === "drive" || (pass.id === "season" && ending)) && (
                <Link to="/pass" className="st-action-link">
                  {pass.id === "drive"
                    ? `More drives coming? Season Pass, ₹${passes.season.price}`
                    : `Renew for ₹${passes.season.price}`}
                </Link>
              )}
            </>
          ) : infy ? (
            <>
              <p className="pf-big">
                <strong>{infy.daysLeft}</strong> {infy.daysLeft === 1 ? "day" : "days"} left
              </p>
              <Link to="/pass" className="st-action-link">
                Other companies too? Drive Pass, ₹{passes.drive.price}
              </Link>
            </>
          ) : (
            <>
              <p className="pf-big">
                <strong>₹{passes.drive.price}</strong> opens everything for {passes.drive.days} days
              </p>
              <Link to="/pass" className="st-btn main">
                See the passes
              </Link>
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="pf-rec">
        <h2 id="pf-rec">Your record</h2>
        <ul className="pf-tiles">
          {TILES.map(([to, icon, title, what]) => (
            <li key={to}>
              <Link to={to}>
                <Icon3d name={icon} />
                <span>
                  <strong>{title}</strong>
                  <span className="st-small">{what}</span>
                  {to === "/forge/profile" && !pass && <span className="pf-lock">With a pass</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pf-acc">
        <h2 id="pf-acc">Account</h2>
        <ul className="st-list pf-acts">
          <li>
            <Act
              icon={KeyRound}
              title="Name, email and password"
              sub="Change how you sign in"
              onClick={() => clerk.openUserProfile({ appearance: { variables: CLERK_COLOURS } })}
            />
          </li>
          <li>
            <MobileNumber />
          </li>
          <li>
            <Act
              icon={LifeBuoy}
              title="Get help"
              sub="Payments, bugs or anything else"
              onClick={() => openSupport("Account help")}
            />
          </li>
          <li>
            <Act
              icon={MessageSquareHeart}
              title="Tell us what to build"
              sub="A minute of feedback shapes what comes next"
              to="/feedback"
            />
          </li>
          <li>
            <Act
              icon={LogOut}
              title="Sign out"
              sub="Your progress stays on your account"
              // A full load: the route guard would otherwise send this page to sign-in first.
              onClick={() => void clerk.signOut({ redirectUrl: "/" })}
            />
          </li>
        </ul>
      </section>
    </Page>
  );
}
