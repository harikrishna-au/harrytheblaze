import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { Page, PageHeader } from "../ui";

export interface LegalSection {
  title: string;
  body: ReactNode;
}

const TABS = [
  { to: "/terms", label: "Terms" },
  { to: "/privacy", label: "Privacy" },
  { to: "/refund", label: "Refunds" },
];
const idOf = (title: string) => title.toLowerCase().replace(/\W+/g, "-");

/** Terms, Privacy and Refunds share this screen: the short version first, then the sections. */
export function LegalPage({
  title,
  description,
  updated,
  short,
  sections,
}: {
  title: string;
  description: string;
  updated?: string;
  /** The main points in plain words. */
  short: string[];
  sections: LegalSection[];
}) {
  const { pathname, hash } = useLocation();
  // A link to one section, e.g. /terms#takedown-requests.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <Page title={title} description={description}>
      <PageHeader title={title} sub={updated && `Last updated ${updated}`} />
      <nav className="st-auth-switch three" aria-label="Legal pages">
        {TABS.map((t) => (
          <Link key={t.to} to={t.to} aria-current={pathname === t.to ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
      </nav>
      <section className="st-legal-short" aria-labelledby="legal-short">
        <h2 id="legal-short">In short</h2>
        <ul className="st-steps">
          {short.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </section>
      <div className="st-legal">
        {sections.map((s) => (
          <section key={s.title} id={idOf(s.title)} aria-labelledby={`${idOf(s.title)}-h`}>
            <h2 id={`${idOf(s.title)}-h`}>{s.title}</h2>
            <div>{s.body}</div>
          </section>
        ))}
      </div>
    </Page>
  );
}
