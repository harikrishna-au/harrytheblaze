import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Github, Linkedin, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { useResume } from "@/hooks/useResume";
import type { ResumeData } from "@/pages/forge/types";
import { Icon3d, type IconName } from "../Icon3d";
import { Back, Loading, Page, PageHeader } from "../ui";
import "../profile.css";

const lines = (text?: string) =>
  (text ?? "")
    .split("\n")
    .map((l) => l.replace(/^[\s•\-–]+/, "").trim())
    .filter(Boolean);
/** They may have saved "github.com/me" or the whole link. Anything else is not opened. */
const web = (link: string) => {
  const url = /^https?:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`;
  return URL.canParse?.(url) === false ? undefined : url;
};

const Part = ({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children: ReactNode;
}) => (
  <section className="st-card rs-part" aria-label={title}>
    <div className="rs-h">
      <Icon3d name={icon} size={52} />
      <h2>{title}</h2>
    </div>
    {children}
  </section>
);
const Entry = ({
  title,
  sub,
  when,
  points = [],
  children,
}: {
  title: string;
  sub?: string;
  when?: string;
  points?: string[];
  children?: ReactNode;
}) => (
  <li>
    <div className="rs-top">
      <h3>{title}</h3>
      {when && <span className="st-small">{when}</span>}
    </div>
    {sub && <p className="st-small">{sub}</p>}
    {children}
    {points.length > 0 && (
      <ul className="rs-points">
        {points.map((p, i) => (
          <li key={i}>{p}</li>
        ))}
      </ul>
    )}
  </li>
);

function Details({ data }: { data: ResumeData }) {
  const { personal: p, skills } = data;
  const contact: [LucideIcon, string | undefined, string | undefined][] = [
    [Mail, p.email, p.email && `mailto:${p.email}`],
    [Phone, p.phone, undefined],
    [MapPin, p.location, undefined],
    [Linkedin, p.linkedin && "LinkedIn", p.linkedin && web(p.linkedin)],
    [Github, p.github && "GitHub", p.github && web(p.github)],
    [ExternalLink, p.portfolio && "Portfolio", p.portfolio && web(p.portfolio)],
  ];
  const groups = (
    [
      ["Languages", skills.languages],
      ["Frameworks", skills.technical],
      ["Tools", skills.tools],
      ["People skills", skills.soft],
    ] as const
  ).filter(([, items]) => items.length);
  const education = data.education.filter((e) => e.degree || e.institution);
  const projects = data.projects.filter((x) => x.name);
  const jobs = data.experience.filter((x) => x.company || x.role);
  const certificates = data.certifications.filter((c) => c.name);
  const wins = data.achievements.filter(Boolean);
  // What recruiters look for first and is still empty.
  const missing = [
    !p.phone && "a phone number",
    !education.length && "your education",
    !projects.length && "a project",
    !groups.length && "your skills",
  ].filter((x): x is string => !!x);

  return (
    <>
      <header className="pf-hero rs-hero">
        <div className="pf-who">
          <h1>{p.name || "Your resume"}</h1>
          <ul className="rs-contact">
            {contact.map(
              ([Icon, text, href]) =>
                text && (
                  <li key={text}>
                    <Icon aria-hidden="true" />
                    {href ? (
                      <a
                        href={href}
                        className="st-link"
                        {...(href.startsWith("http")
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                      >
                        {text}
                      </a>
                    ) : (
                      text
                    )}
                  </li>
                ),
            )}
          </ul>
        </div>
        <Link to="/forge" className="st-btn main">
          Edit in the builder
        </Link>
      </header>
      {missing.length > 0 && (
        <p className="rs-missing">
          Still to add: {missing.join(", ")}. Recruiters look for{" "}
          {missing.length > 1 ? "these" : "it"} first.
        </p>
      )}
      <div className="rs-cols">
        {groups.length > 0 && (
          <Part icon="coding" title="Skills">
            {groups.map(([label, items]) => (
              <div key={label} className="rs-skills">
                <h3>{label}</h3>
                <ul>
                  {items.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </Part>
        )}
        {education.length > 0 && (
          <Part icon="guide" title="Education">
            <ul className="rs-list">
              {education.map((e, i) => (
                <Entry
                  key={i}
                  title={[e.degree, e.branch].filter(Boolean).join(", ") || e.institution}
                  sub={[e.degree && e.institution, e.cgpa && `CGPA ${e.cgpa}`]
                    .filter(Boolean)
                    .join(" · ")}
                  when={e.year}
                />
              ))}
            </ul>
          </Part>
        )}
        {jobs.length > 0 && (
          <Part icon="jobs" title="Experience">
            <ul className="rs-list">
              {jobs.map((x, i) => (
                <Entry
                  key={i}
                  title={x.role || x.company}
                  sub={x.role ? x.company : undefined}
                  when={x.duration}
                  points={lines(x.description)}
                />
              ))}
            </ul>
          </Part>
        )}
        {projects.length > 0 && (
          <Part icon="lab" title="Projects">
            <ul className="rs-list">
              {projects.map((x, i) => (
                <Entry key={i} title={x.name} sub={x.tech} points={lines(x.description)}>
                  {x.link && web(x.link) && (
                    <a
                      href={web(x.link)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="st-action-link"
                    >
                      Open the project
                    </a>
                  )}
                </Entry>
              ))}
            </ul>
          </Part>
        )}
        {certificates.length > 0 && (
          <Part icon="pass" title="Certificates">
            <ul className="rs-list">
              {certificates.map((c, i) => (
                <Entry key={i} title={c.name} sub={c.issuer} when={c.date} />
              ))}
            </ul>
          </Part>
        )}
        {wins.length > 0 && (
          <Part icon="result" title="Achievements">
            <ul className="rs-points">
              {wins.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </Part>
        )}
      </div>
    </>
  );
}

/** What the resume builder has saved, to read at a glance. Editing happens in the builder. */
export function ResumeDetails() {
  const { savedData, loading, failed } = useResume();
  if (loading) return <Loading>Getting your resume</Loading>;
  return (
    <Page title="Resume details" wide>
      {savedData ? (
        <>
          <Back to="/profile">Profile</Back>
          <Details data={savedData} />
        </>
      ) : (
        <>
          <PageHeader back={{ to: "/profile", label: "Profile" }} title="Resume details" />
          <section className="st-card rs-empty">
            <Icon3d name="resume" size={120} />
            <div>
              <h2>{failed ? "Your resume could not be loaded" : "No resume yet"}</h2>
              <p className="st-sub">
                {failed
                  ? "Nothing is lost. Check your connection and try again."
                  : "Upload the one you have or start fresh. Job match reads the same details."}
              </p>
              {failed ? (
                <button type="button" className="st-btn" onClick={() => window.location.reload()}>
                  Try again
                </button>
              ) : (
                <Link to="/forge" className="st-btn main">
                  Open the resume builder
                </Link>
              )}
            </div>
          </section>
        </>
      )}
    </Page>
  );
}
