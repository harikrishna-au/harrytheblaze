import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Check } from "lucide-react";
import LegalNote from "@/components/LegalNote";
import { InstallAppButton } from "@/components/InstallAppButton";
import { supabase } from "@/integrations/supabase/client";
import { COMPANIES } from "@/lib/companies";
import { joinNames, summariseExperts } from "@/lib/connectStats";
import { openConsentSettings } from "@/lib/consent";
import { LIST_PRICE, SHOW_LIST_PRICES } from "@/lib/promo";
import { SE_LIST_PRICE, SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { Icon3d, type IconName } from "@/study/Icon3d";
import { usePasses } from "@/study/pricing";
import { CompanyTile } from "@/study/ui";
import { CQ, GAMES } from "./facts";
import { startAt } from "./Hero";
import { Roll } from "./Roll";

const Head = ({ id, title, children }: { id: string; title: string; children?: ReactNode }) => (
  <div className="ld-head ld-rise">
    <h2 id={id}>{title}</h2>
    {children && <p>{children}</p>}
  </div>
);

/** Everything inside. The two that matter most are bigger. */
const KIT: [to: string, icon: IconName, tone: string, title: string, what: string][] = [
  [
    "/coding-questions",
    "coding",
    "rust",
    `${TOTAL_PROBLEMS} coding questions`,
    `In ${CQ.topics} topics. ${FREE_COUNT} are free, no sign-up.`,
  ],
  ["/games", "games", "purple", `${GAMES.length} timed games`, "The Accenture and Cognizant sets."],
  ["/ai-interview", "mic", "teal", "AI mock interview", "Speak, then read what to fix."],
  ["/game/communication-patterns", "speaking", "green", "Speaking rounds", "Read, repeat, write."],
  ["/everyday-india-coding", "lab", "rust", "Coding lab", "50 problems you run right here."],
  ["/forge", "resume", "teal", "Resume builder", "The one you will send. With a pass."],
  ["/today", "plan", "amber", "A daily plan", "One short day at a time, up to the drive."],
  ["/plan", "check", "navy", "Readiness check", "10 questions, 5 minutes, free."],
  ["/arena", "arena", "rust", "Compete with friends", "One problem, side by side."],
  [
    "/hiring",
    "jobs",
    "green",
    "Jobs that fit you",
    "Open roles, each scored against the skills you have.",
  ],
];
export function Kit() {
  return (
    <section className="ld-sec" aria-labelledby="kit-title">
      <Head id="kit-title" title="All of it in one place." />
      <ul className="kit">
        {KIT.map(([to, icon, tone, t, b]) => (
          <li key={to} className={`kit-${tone}`}>
            <Link to={to}>
              <Icon3d name={icon} />
              <span>
                <strong>{t}</strong>
                <span>{b}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="ld-also">
        Facing Infosys?{" "}
        <Link to="/infosys-sp-dse" className="st-link">
          SP and DSE
        </Link>
        ,{" "}
        <Link to="/infosys-se" className="st-link">
          System Engineer
        </Link>{" "}
        and{" "}
        <Link to="/hackwithinfy" className="st-link">
          HackWithInfy
        </Link>{" "}
        have their own guides.
      </p>
    </section>
  );
}

interface Senior {
  id: string;
  name: string;
  title: string | null;
  company: string | null;
  photo_url: string | null;
  price_inr: number;
  proof_url: string | null;
}
/** The seniors people can book right now. Empty while loading, when none are listed, or when it fails. */
export function useSeniors() {
  const [people, setPeople] = useState<Senior[]>([]);
  useEffect(() => {
    let live = true;
    supabase
      .from("experts")
      .select("id, name, title, company, photo_url, price_inr, proof_url")
      .eq("approved", true)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (live && Array.isArray(data)) setPeople(data as Senior[]);
      });
    return () => {
      live = false;
    };
  }, []);
  return people;
}

const CALL_STEPS = [
  ["Pick a senior", "See who was recently placed at the company you are preparing for."],
  ["Choose a slot and pay", "Through Razorpay. You see the price before you pay."],
  ["We send one meeting link", "Our team confirms by hand and sends it to you both."],
];

export function Connect({ people }: { people: Senior[] }) {
  const facts = people.length ? summariseExperts(people) : null;
  return (
    <section id="connect" className="ld-sec" aria-labelledby="connect-title">
      <div className="ld-call ld-rise">
        <div>
          <h2 id="connect-title">20 minutes with someone just placed</h2>
          <p>
            Ask what the interview was really like, what to skip, and what they would do
            differently. A real call with a real senior, not a chatbot.
          </p>
          {facts && (
            <p className="st-small">
              {facts.count} placed {facts.count === 1 ? "senior" : "seniors"}
              {facts.companies.length > 0 && `: ${joinNames(facts.companies)}`}
            </p>
          )}
          <Link to="/connect" className="st-btn">
            Browse seniors <ArrowRight aria-hidden="true" />
          </Link>
          <p className="st-small">
            It is not instant: after you pay, our team confirms your slot and sends the link.
          </p>
        </div>
        <div>
          {people.length > 0 && (
            <ul className="ld-people">
              {people.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <Link to={`/connect/${p.id}`}>
                    {p.photo_url ? (
                      <img src={p.photo_url} alt="" width={48} height={48} loading="lazy" />
                    ) : (
                      <CompanyTile name={p.name} size="md" active />
                    )}
                    <span>
                      <strong>
                        {p.name}
                        {p.proof_url && (
                          <>
                            {" "}
                            <BadgeCheck aria-hidden="true" />
                            <span className="sr">, placement proof on file</span>
                          </>
                        )}
                      </strong>
                      <span className="st-small">
                        {[p.title, p.company].filter(Boolean).join(", ") || "Recently placed"}
                      </span>
                    </span>
                    <b>₹{p.price_inr.toLocaleString("en-IN")}</b>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <ol className="ld-calls">
            {CALL_STEPS.map(([t, b]) => (
              <li key={t}>
                <strong>{t}</strong> <span className="st-small">{b}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const Ticks = ({ items }: { items: string[] }) => (
  <ul className="st-offer-points">
    {items.map((x) => (
      <li key={x}>
        <Check aria-hidden="true" /> {x}
      </li>
    ))}
  </ul>
);

export function Prices({ people }: { people: Senior[] }) {
  const { drive, season, live } = usePasses();
  const from = people.length ? summariseExperts(people).minPrice : null;
  return (
    <section id="pricing" className="ld-sec" aria-labelledby="price-title">
      <Head id="price-title" title="Pay for the time you need">
        Practice gets you ready. The Playbook focuses it on one test. Connect gets you a real
        conversation.
      </Head>
      <div className="ld-prices ld-rise">
        <article className="st-offer st-offer-drive">
          <h3>Drive Pass</h3>
          <p className="st-offer-price">
            {!live && SHOW_LIST_PRICES && drive.price < LIST_PRICE && <s>₹{LIST_PRICE}</s>}{" "}
            <span className="st-num">₹{drive.price}</span>{" "}
            <span className="st-small">for {drive.days} days</span>
          </p>
          <Ticks
            items={[
              `All ${TOTAL_PROBLEMS} coding questions, each with a direct link`,
              "Every level in the games",
              "Full Accenture and Cognizant communication rounds",
              "AI mock interview, resume builder and job match",
              "One payment, never renews on its own",
            ]}
          />
          <Link to="/?checkout=drive" className="st-btn main wide">
            Get the Drive Pass
          </Link>
          <Link to="/coding-questions" className="st-btn wide">
            Try {FREE_COUNT} questions free
          </Link>
          {live && (
            <p className="st-small">
              Facing several drives? <strong>Season Pass ₹{season.price}</strong> for 6 months.
            </p>
          )}
        </article>
        <article className="st-offer st-offer-playbook">
          <h3>Infosys SE Playbook</h3>
          <p className="st-offer-price">
            {SHOW_LIST_PRICES && <s>₹{SE_LIST_PRICE}</s>}{" "}
            <span className="st-num">₹{SE_PRICE}</span> <span className="st-small">once</span>
          </p>
          <Ticks
            items={[
              "30 ranked formula cards",
              "86 solved questions",
              "Two timed half-mocks and a full 54-question online mock",
              "Interview answers",
              "PDF to your inbox",
            ]}
          />
          <Link to="/infosys-se" className="st-btn wide">
            See the Playbook
          </Link>
        </article>
        <article className="st-offer ld-offer-call">
          <h3>Connect 1:1</h3>
          <p className="st-offer-price">
            {from ? (
              <>
                <span className="st-num">₹{from}</span>{" "}
                <span className="st-small">and up, per call</span>
              </>
            ) : (
              <span className="st-num">Per senior</span>
            )}
          </p>
          <Ticks
            items={[
              "A 20-minute live call",
              "With someone recently placed",
              "You see the price before you pay",
              "Booked separately from a pass",
            ]}
          />
          <Link to="/connect" className="st-btn wide">
            See who is available
          </Link>
        </article>
      </div>
      <p className="st-small">
        Community-reported practice material, not official. Not affiliated with any company named on
        this site.
      </p>
    </section>
  );
}

/** The page ends where it began: the same list, with their name on it. */
export function Closer({
  name,
  id,
  isSignedIn,
}: {
  name: string;
  id: string;
  isSignedIn: boolean;
}) {
  return (
    <section className="closer" aria-labelledby="closer-title">
      <div aria-hidden="true">
        <Roll name={name} />
      </div>
      <h2 id="closer-title">Your test date is already set.</h2>
      <Link to={startAt(isSignedIn, id)} className="st-btn main ld-go">
        {isSignedIn ? "Open my plan" : "Start with 3 questions"} <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  );
}

/** Direct links, so the company pages can be found without tapping a card. */
const LINKS: [title: string, links: [to: string, label: string][]][] = [
  [
    "Companies",
    [
      ...COMPANIES.map((c): [string, string] => [`/companies/${c.id}`, c.name]),
      ["/companies", "All companies"],
    ],
  ],
  [
    "Practice",
    [
      ["/plan", "Readiness check"],
      ["/coding-questions", "Coding questions"],
      ["/accenture-cognitive-games", "Accenture games"],
      ["/infosys-sp-dse#taster", "5-minute taster"],
      ["/hiring", "Open jobs"],
      ["/blog", "Placement blog"],
    ],
  ],
  [
    "Infosys",
    [
      ["/infosys-se", "System Engineer"],
      ["/infosys-sp-dse", "SP and DSE"],
      ["/hackwithinfy", "HackWithInfy"],
    ],
  ],
  [
    "About us",
    [
      ["/about", "About"],
      ["/placed-guru", "Be a Guru"],
      ["/terms", "Terms"],
      ["/privacy", "Privacy"],
      ["/refund", "Refunds"],
    ],
  ],
];

export function Footer() {
  return (
    <footer className="ft">
      <div className="ft-in">
        <div className="ft-app">
          <img src="/icons/icon-192.png" alt="" width={88} height={88} loading="lazy" />
          <div>
            <h2>Keep it on your phone.</h2>
            <p>Practise from your home screen. No app store needed.</p>
          </div>
          <InstallAppButton variant="outline" className="st-btn" />
        </div>
        <div className="ft-cols">
          {LINKS.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h3>{title}</h3>
              <ul>
                {links.map(([to, t]) => (
                  <li key={to}>
                    <Link to={to}>{t}</Link>
                  </li>
                ))}
                {title === "About us" && (
                  <li>
                    <button type="button" onClick={openConsentSettings}>
                      Cookie settings
                    </button>
                  </li>
                )}
              </ul>
            </nav>
          ))}
        </div>
        <div className="ft-legal">
          <LegalNote />
          <p>
            Formerly Harry the Blaze. Now <b>you’re selected</b>, at youreselected.in.
          </p>
        </div>
      </div>
      <p className="ft-word" aria-hidden="true">
        you’re selected
      </p>
    </footer>
  );
}
