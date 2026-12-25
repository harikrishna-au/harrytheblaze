import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, Check } from "lucide-react";
import LegalNote from "@/components/LegalNote";
import MascotVideo from "@/components/MascotVideo";
import { InstallAppButton } from "@/components/InstallAppButton";
import { supabase } from "@/integrations/supabase/client";
import { COMPANIES, addDays, buildPlan, daysBetween, getCompany, todayISO } from "@/lib/companies";
import { joinNames, summariseExperts } from "@/lib/connectStats";
import { openConsentSettings } from "@/lib/consent";
import { LIST_PRICE, SHOW_LIST_PRICES } from "@/lib/promo";
import { SE_LIST_PRICE, SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SceneArt, SkillArt } from "@/study/Art";
import { CountUp } from "@/study/CountUp";
import { DriveCalendar } from "@/study/DriveCalendar";
import { Face } from "@/study/guru/Face";
import { usePasses } from "@/study/pricing";
import { defaultRatings } from "@/study/store";
import { CompanyTile, SkillTile, niceDate } from "@/study/ui";
import { CQ, GAMES } from "./facts";

const Head = ({ id, title, children }: { id: string; title: string; children?: ReactNode }) => (
  <div className="hm-head hm-rise">
    <h2 id={id}>{title}</h2>
    {children && <p>{children}</p>}
  </div>
);

const STEPS = [
  ["Pick your test", "Start with the company and round you are facing, not a feature tour."],
  [
    "Practice on the clock",
    "Play the games, solve the questions, speak the answers. Your scores are saved to your account.",
  ],
  [
    "Then talk to a senior",
    "When you want the inside view, book 20 minutes with someone who was recently placed.",
  ],
];

/** How it works, and the plan itself: pick the drive day and see the first days before signing up. */
export function Plan({ companyId }: { companyId: string }) {
  const today = todayISO();
  const [drive, setDrive] = useState("");
  const [turn, setTurn] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const company = getCompany(companyId) ?? getCompany("infosys")!;
  // Two weeks fills in once they get here, so the calendar is seen working.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        setDrive((d) => d || addDays(todayISO(), 14));
      },
      { threshold: 0.35 },
    );
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const left = drive ? daysBetween(today, drive) : 0;
  const days = drive
    ? buildPlan(company, defaultRatings(), today, drive)
        .filter((d) => d.skill)
        .slice(0, 3)
    : [];
  return (
    <section className="hm-sec" aria-labelledby="steps-title">
      <Head id="steps-title" title="Three steps. No guesswork." />
      <ol className="hm-steps hm-rise">
        {STEPS.map(([t, b], i) => (
          <li key={t}>
            <span aria-hidden="true">{i + 1}</span>
            <div>
              <h3>{t}</h3>
              <p className="st-small">{b}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="hm-plan hm-rise" ref={box}>
        <h3 id="hm-cal-h">Try it: when is your drive?</h3>
        <DriveCalendar
          id="hm-cal"
          labelledBy="hm-cal-h"
          today={today}
          value={drive}
          onPick={(d) => {
            setDrive(d);
            setTurn((n) => n + 1);
          }}
        />
        <div className="dd-side">
          <div className="dd-who">
            <CompanyTile name={company.name} id={company.id} size="lg" />
            <div>
              <p>{company.name}</p>
              <p className="st-small">{drive ? `Drive on ${niceDate(drive)}` : "Pick a day"}</p>
            </div>
            <Face bare size={72} mood="happy" nonce={turn} play={turn > 0} />
          </div>
          <p className="dd-num">
            <strong>
              <CountUp value={left} />
            </strong>{" "}
            {left === 1 ? "day to prepare" : "days to prepare"}
          </p>
          {days.length > 0 && (
            <div>
              <p className="st-small">How your plan starts</p>
              <ol className="hm-days">
                {days.map((d) => (
                  <li key={d.date}>
                    <SkillTile skill={d.skill!} size="sm" />
                    <span>
                      <strong>{d.date === today ? "Today" : niceDate(d.date)}</strong> {d.title}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <Link
            to={`/setup?company=${company.id}${drive ? `&drive=${drive}` : ""}`}
            className="st-btn main wide"
          >
            Make this my plan, free
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Everything inside, one card each. */
export function Kit() {
  const items: [string, ReactNode, string, string][] = [
    [
      "/coding-questions",
      <SkillArt key="a" skill="coding" />,
      `${TOTAL_PROBLEMS} coding questions`,
      `In ${CQ.topics} topics. ${FREE_COUNT} are free, no sign-up.`,
    ],
    [
      "/games",
      <SkillArt key="a" skill="cognitive" />,
      `${GAMES.length} timed games`,
      "The Accenture and Cognizant sets, scored, with your best kept.",
    ],
    [
      "/game/communication-patterns",
      <SkillArt key="a" skill="english" />,
      "Speaking rounds",
      "Read aloud, repeat, fill the gap, write an email. Then AI feedback.",
    ],
    [
      "/ai-interview",
      <SkillArt key="a" skill="interview" />,
      "AI mock interview",
      "Get through the awkward first attempts here, not in the real one.",
    ],
    [
      "/everyday-india-coding",
      <SceneArt key="a" scene="practice" />,
      "Write and run code",
      "50 everyday problems in our own editor, with tests.",
    ],
    [
      "/forge",
      <SkillArt key="a" skill="aptitude" />,
      "Resume builder",
      "Build the resume you will send, and keep it in one place.",
    ],
    [
      "/hiring",
      <SceneArt key="a" scene="jobs" />,
      "Jobs that fit you",
      "Open roles, scored against the skills you have.",
    ],
    [
      "/plan",
      <SceneArt key="a" scene="progress" />,
      "A daily plan",
      "One short task a day, in the order your drive needs.",
    ],
  ];
  return (
    <section className="hm-sec" aria-labelledby="kit-title">
      <Head id="kit-title" title="Less reading. More rounds.">
        Start with the round you are facing. Everything else is extra.
      </Head>
      <ul className="hm-kit">
        {items.map(([to, art, t, b]) => (
          <li key={to} className="hm-rise">
            <Link to={to} className="hm-tool">
              {art}
              <span>
                <strong>{t}</strong>
                <span className="st-small">{b}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="hm-also">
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
        have their own guides. The{" "}
        <Link to="/blog" className="st-link">
          blog
        </Link>{" "}
        is free to read.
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
    <section id="connect" className="hm-sec" aria-labelledby="connect-title">
      <div className="hm-call hm-rise">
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
            <ul className="hm-people">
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
          <ol className="hm-calls">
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
    <section id="pricing" className="hm-sec" aria-labelledby="price-title">
      <Head id="price-title" title="Pay for the time you need">
        Practice gets you ready. The Playbook focuses it on one test. Connect gets you a real
        conversation.
      </Head>
      <div className="hm-prices hm-rise">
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
        <article className="st-offer hm-offer-call">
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

export function Closer() {
  return (
    <section className="hm-sec hm-closer" aria-labelledby="closer-title">
      <MascotVideo
        name="celebrate"
        mode="once"
        fade
        label="Two students find a name circled on the selected list and celebrate"
        hotspots={[{ label: "Make my free plan", to: "/plan", cx: 523, cy: 146, rx: 88, ry: 50 }]}
      />
      <div className="hm-head">
        <h2 id="closer-title">Your test date is already set.</h2>
        <Link to="/plan" className="st-btn main hm-go">
          Make my free plan <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

const EXPLORE = [
  ["/companies", "All companies"],
  ["/plan", "My placement plan"],
  ["/accenture-cognitive-games", "Accenture cognitive games"],
  ["/infosys-se", "Infosys System Engineer"],
  ["/infosys-sp-dse", "Infosys SP and DSE hiring"],
  ["/infosys-sp-dse#taster", "5-minute taster"],
  ["/coding-questions", "Infosys coding questions"],
  ["/hackwithinfy", "HackWithInfy prep hub"],
  ["/blog", "Placement blog"],
];
/** Direct links, so the company pages can be found without tapping a card. */
const COMPANY_LINKS = COMPANIES.map((c) => [`/companies/${c.id}`, `${c.name} rounds`]);
const ABOUT = [
  ["/about", "About"],
  ["/placed-guru", "Be a Guru"],
  ["/terms", "Terms"],
  ["/privacy", "Privacy"],
  ["/refund", "Refund policy"],
];

export function Footer() {
  return (
    <footer className="hm-foot">
      <div className="hm-sec">
        <div className="hm-install">
          <p>Install it on your phone. Practise from your home screen, no app store needed.</p>
          <InstallAppButton variant="outline" className="st-btn" />
        </div>
        <nav aria-label="Companies">
          {COMPANY_LINKS.map(([to, t]) => (
            <Link key={to} to={to}>
              {t}
            </Link>
          ))}
        </nav>
        <nav aria-label="Explore">
          {EXPLORE.map(([to, t]) => (
            <Link key={to} to={to}>
              {t}
            </Link>
          ))}
        </nav>
        <nav aria-label="Footer">
          {ABOUT.map(([to, t]) => (
            <Link key={to} to={to}>
              {t}
            </Link>
          ))}
          <button type="button" onClick={openConsentSettings}>
            Cookie settings
          </button>
        </nav>
        <p className="st-micro">
          Formerly <b>Harry the Blaze</b>. We are now <b>you’re selected</b>, at{" "}
          <b>youreselected.in</b>.
        </p>
        <LegalNote />
      </div>
    </footer>
  );
}
