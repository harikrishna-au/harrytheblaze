import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, Mic, Timer } from "lucide-react";
import {
  SKILLS,
  getCompany,
  roundSkills,
  testRounds,
  type Company,
  type SkillId,
} from "@/lib/companies";
import { Face } from "@/study/guru/Face";
import { CompanyPic } from "@/study/CompanyPic";
import { Icon3d, skillArt } from "@/study/Icon3d";
import "@/study/guru/guru.css";
import { Ring } from "./Roll";

const at = (i: number) => ({ "--i": i }) as CSSProperties;

/** One real free question of each kind: sums for companies that test them, a series for the rest. */
const SUMS = {
  type: "Aptitude",
  ask: "35% of a number is 84. What is the number?",
  options: ["220", "240", "260", "280"],
  why: "84 ÷ 0.35 = 240",
};
const SERIES = {
  type: "Reasoning",
  ask: "2, 6, 12, 20, … What comes next?",
  options: ["26", "30", "28", "32"],
  why: "The gaps grow by 2: 4, 6, 8, 10",
};

function Apply({ company }: { company: Company }) {
  return (
    <>
      <div className="sc-co">
        <CompanyPic id={company.id} />
        <p>
          <strong>{company.name}</strong>
          <span>{company.roles[0]}</span>
        </p>
      </div>
      <p className="sc-label">Rounds students report</p>
      <ol className="sc-rounds">
        {company.rounds.slice(0, 5).map((r, i) => (
          <li key={r.name} style={at(i)}>
            <i>{i + 1}</i> {r.name}
          </li>
        ))}
      </ol>
      <p className="sc-done" style={at(6)}>
        <Check /> Marked as applied
      </p>
    </>
  );
}

function Prepare({ company }: { company: Company }) {
  const skills = roundSkills(company).slice(0, 3);
  return (
    <>
      <div className="sc-guru">
        <Face size={64} mood="happy" play />
        <p>
          <strong>Today, three steps</strong>
          <span>Then you are done.</span>
        </p>
      </div>
      <ol className="sc-steps">
        {skills.map((s, i) => (
          <li key={s} style={at(i)}>
            <Icon3d name={skillArt(s)} size={52} />
            <span>{SKILLS[s].label}</span>
            <b>
              <Check />
            </b>
          </li>
        ))}
      </ol>
    </>
  );
}

function Test({ company }: { company: Company }) {
  const q = roundSkills(company).includes("aptitude") ? SUMS : SERIES;
  return (
    <>
      <p className="sc-clock">
        <span>{q.type}</span>
        <span>
          <Timer /> On the clock
        </span>
      </p>
      <span className="sc-bar" />
      <p className="sc-ask">{q.ask}</p>
      <ul className="sc-options">
        {q.options.map((o, i) => (
          <li key={o} className={i === 1 ? "right" : undefined}>
            {o} {i === 1 && <Check />}
          </li>
        ))}
      </ul>
      <p className="sc-why">{q.why}</p>
    </>
  );
}

function Interview() {
  return (
    <>
      <p className="sc-clock">
        <span>AI interviewer</span>
        <span>
          <Mic /> Listening
        </span>
      </p>
      <p className="sc-ask">Tell me about a project you built. What was hard?</p>
      <span className="sc-wave">
        {Array.from({ length: 27 }, (_, i) => (
          <i
            key={i}
            style={{ ...at(i), "--h": 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7)) } as CSSProperties}
          />
        ))}
      </span>
      <ul className="sc-notes">
        <li style={at(0)}>Say what you did, not the team</li>
        <li style={at(1)}>Add one number</li>
        <li style={at(2)}>Slow down at the end</li>
      </ul>
      <p className="sc-small">Example of notes written by AI</p>
    </>
  );
}

function Result({ name }: { name: string }) {
  return (
    <div className="sc-list">
      <span>Ananya R.</span>
      <span>Rahul K.</span>
      <strong className="rl on">
        <span className="rl-size">
          <span>{name || "Your name"}</span>
          <Ring />
        </span>
      </strong>
      <span>Sneha P.</span>
      <span>Arjun M.</span>
    </div>
  );
}

/** Short names, for the middle of a sentence. */
const WORD: Record<SkillId, string> = {
  aptitude: "aptitude",
  reasoning: "reasoning",
  english: "English",
  coding: "coding",
  cognitive: "games",
  interview: "interviews",
};
const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

const STEPS: {
  t: string;
  b: (c: Company) => string;
  view: (c: Company, name: string) => ReactNode;
}[] = [
  {
    t: "Apply",
    b: (c) =>
      `Open ${c.name} roles, the last date, and what each round is reported to ask. One tap marks it applied.`,
    view: (c) => <Apply company={c} />,
  },
  {
    t: "Prepare",
    b: (c) =>
      `Guruji picks at most three steps a day, only for what ${c.name} tests: ${list(
        roundSkills(c)
          .slice(0, 3)
          .map((s) => WORD[s]),
      )}.`,
    view: (c) => <Prepare company={c} />,
  },
  {
    t: "Test",
    b: (c) =>
      `${testRounds(c)[0].name} comes first. Practise against the clock. What you get wrong comes back until it is right.`,
    view: (c) => <Test company={c} />,
  },
  {
    t: "Interview",
    b: () =>
      "Answer out loud to an AI interviewer and read what to fix. Or book a call with a senior who was just placed.",
    view: () => <Interview />,
  },
  {
    t: "Result",
    b: () =>
      "The part you are here for. If this drive does not work out, your practice carries over to the next company.",
    view: (_, name) => <Result name={name} />,
  },
];

/** One company from applying to the result. The phone stays on screen and shows the step being read. */
export default function Story({ id, name }: { id: string; name: string }) {
  const company = getCompany(id || "infosys")!;
  const [now, setNow] = useState(0);
  const steps = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = steps.current;
    if (!el) return;
    const wide = window.matchMedia("(min-width: 860px)");
    let watch: IntersectionObserver;
    // On a phone the words sit under the pinned screen, so the line that counts is lower.
    const start = () => {
      watch?.disconnect();
      watch = new IntersectionObserver(
        (entries) =>
          entries.forEach((e) => e.isIntersecting && setNow([...el.children].indexOf(e.target))),
        { rootMargin: wide.matches ? "-50% 0px -49% 0px" : "-74% 0px -25% 0px" },
      );
      [...el.children].forEach((li) => watch.observe(li));
    };
    start();
    wide.addEventListener("change", start);
    return () => {
      watch.disconnect();
      wide.removeEventListener("change", start);
    };
  }, []);

  return (
    <section id="how" className="sy" aria-labelledby="how-title">
      <div className="sy-in">
        <div className="ld-head sy-head">
          <h2 id="how-title">
            {id && company.id !== "general" ? company.name : "One company"}, from apply to result.
          </h2>
          <p>Everything on screen is for that company. The rest stays out of your way.</p>
        </div>
        <div className="sy-stage" aria-hidden="true">
          <div className="sy-phone">
            <div className={`sy-screen s${now}`} key={`${now}-${company.id}`}>
              {STEPS[now].view(company, name)}
            </div>
          </div>
          <ol className="sy-dots" style={{ "--now": now } as CSSProperties}>
            {STEPS.map((s, i) => (
              <li key={s.t} className={i <= now ? "on" : undefined} />
            ))}
          </ol>
        </div>
        <ol className="sy-steps" ref={steps}>
          {STEPS.map((s, i) => (
            <li key={s.t} className={i === now ? "on" : undefined}>
              <div>
                <h3>{s.t}</h3>
                <p>{s.b(company)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
