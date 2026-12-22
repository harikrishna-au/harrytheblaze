import { useEffect, useRef, useState } from "react";
import { useRecordOnFinish } from "@/hooks/useActivityResults";
import { GameEnd, GameIntro, GameShell, Hud } from "./GameFrame";

// Statement Reasoning: read a few short statements, then pick the option that is
// closest to the truth based only on them. Original questions, written for practice.

interface Q {
  facts: string[];
  options: string[];
  answer: number;
  why: string;
}

const BANK: Q[] = [
  {
    facts: ["All interns in the team write unit tests.", "Ravi is an intern in the team."],
    options: ["Ravi writes unit tests.", "Ravi writes only unit tests.", "Only interns write unit tests.", "Ravi does not review code."],
    answer: 0,
    why: "Ravi is an intern, and all interns write unit tests. Nothing says only interns do, or only tests.",
  },
  {
    facts: ["Some servers in the lab run Linux.", "Every Linux server in the lab is backed up nightly."],
    options: ["All lab servers are backed up nightly.", "Some lab servers are backed up nightly.", "No Windows server is backed up.", "Every backed-up server runs Linux."],
    answer: 1,
    why: "The Linux ones are some of the servers, and they are all backed up, so at least some servers are.",
  },
  {
    facts: ["The build fails whenever a test fails.", "Today's build passed."],
    options: ["No test failed today.", "At least one test failed today.", "Tests were skipped today.", "The build never fails."],
    answer: 0,
    why: "If any test had failed, the build would have failed. It passed, so no test failed.",
  },
  {
    facts: ["Meena reached the office before Arjun.", "Arjun reached before Kiran.", "Kiran reached before Sana."],
    options: ["Sana was first.", "Meena reached before Sana.", "Arjun was last.", "Kiran was second."],
    answer: 1,
    why: "The order is Meena, Arjun, Kiran, Sana, so Meena came before Sana.",
  },
  {
    facts: ["No manager in the unit works night shifts.", "Priya works night shifts."],
    options: ["Priya is a manager.", "Priya is not a manager in the unit.", "Priya works only night shifts.", "Managers work day shifts only."],
    answer: 1,
    why: "If Priya were a manager in the unit she could not work nights. She does, so she is not one.",
  },
  {
    facts: ["If it rains, the outdoor event moves to the hall.", "The event was held outdoors."],
    options: ["It rained.", "It did not rain.", "The hall was booked.", "The event was cancelled."],
    answer: 1,
    why: "Rain would have moved it indoors. It stayed outdoors, so it did not rain.",
  },
  {
    facts: ["Most trainees passed the first assessment.", "Only those who passed the first assessment sat the second."],
    options: ["All trainees sat the second assessment.", "Everyone who sat the second assessment passed the first.", "Most trainees passed the second assessment.", "Nobody failed the first assessment."],
    answer: 1,
    why: "Only those who passed the first could sit the second, so everyone in the second passed the first.",
  },
  {
    facts: ["Every Python course in the list is free.", "Some free courses in the list include a certificate."],
    options: ["Every Python course includes a certificate.", "Some Python courses include a certificate.", "Every Python course is free.", "No paid course has a certificate."],
    answer: 2,
    why: "That is directly stated. The certificate courses may or may not be Python courses.",
  },
  {
    facts: ["The report is sent only after the manager approves it.", "The report has not been approved yet."],
    options: ["The report has been sent.", "The report has not been sent.", "The manager rejected the report.", "The report has errors."],
    answer: 1,
    why: "It cannot be sent before approval, and there is no approval yet.",
  },
  {
    facts: ["Tower A is taller than Tower B.", "Tower C is shorter than Tower B."],
    options: ["Tower C is the tallest.", "Tower A is taller than Tower C.", "Tower B is the shortest.", "Towers A and C are equal."],
    answer: 1,
    why: "A is above B, and B is above C, so A is above C.",
  },
  {
    facts: ["All the laptops issued this year have SSDs.", "Some laptops with SSDs are slow to boot."],
    options: ["Some laptops issued this year are slow to boot.", "All laptops issued this year have SSDs.", "No laptop issued this year is slow.", "Every slow laptop was issued this year."],
    answer: 1,
    why: "It is stated directly. The slow ones might all be from other years.",
  },
  {
    facts: ["Either the API is down or the key has expired.", "The API is not down."],
    options: ["The key has expired.", "The key is valid.", "Both are fine.", "The API will go down soon."],
    answer: 0,
    why: "One of the two must be true. The API is up, so the key has expired.",
  },
  {
    facts: ["No one without an ID card can enter the lab.", "Farhan entered the lab."],
    options: ["Farhan had an ID card.", "Farhan works in the lab.", "Farhan had no ID card.", "Everyone with an ID card entered."],
    answer: 0,
    why: "Entering needs an ID card. Farhan entered, so he had one.",
  },
  {
    facts: ["The meeting is on a weekday.", "The meeting is not on Monday, Tuesday or Wednesday.", "The meeting is not on Friday."],
    options: ["The meeting is on Thursday.", "The meeting is on Saturday.", "The day cannot be known.", "The meeting is on Friday."],
    answer: 0,
    why: "Of the five weekdays only Thursday is left.",
  },
  {
    facts: ["Some engineers on the floor are also designers.", "All designers on the floor use Figma."],
    options: ["All engineers use Figma.", "Some engineers on the floor use Figma.", "No engineer uses Figma.", "All Figma users are designers."],
    answer: 1,
    why: "The engineers who are designers use Figma, so at least some engineers do.",
  },
  {
    facts: ["Whenever the cache is cleared, the page loads slowly once.", "The page loaded quickly every time today."],
    options: ["The cache was cleared today.", "The cache was not cleared today.", "The page is broken.", "The cache is cleared daily."],
    answer: 1,
    why: "Clearing the cache would cause one slow load. There was none, so it was not cleared.",
  },
];

const COUNT = 10;
const Q_MS = 45000;

export default function StatementReasoningGame() {
  const [phase, setPhase] = useState<"intro" | "playing" | "end">("intro");
  const [qs, setQs] = useState<Q[]>([]);
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(Q_MS);
  const shownAt = useRef(0);

  useRecordOnFinish("/game/statement-reasoning", phase === "end", () => ({
    score,
    total: COUNT,
    label: "correct",
  }));

  const start = () => {
    setQs([...BANK].sort(() => Math.random() - 0.5).slice(0, COUNT));
    setI(0);
    setScore(0);
    setChosen(null);
    shownAt.current = Date.now();
    setLeft(Q_MS);
    setPhase("playing");
  };

  // Time running out locks the question as unanswered.
  useEffect(() => {
    if (phase !== "playing" || chosen !== null) return;
    const t = setInterval(() => {
      const l = Q_MS - (Date.now() - shownAt.current);
      setLeft(Math.max(0, l));
      if (l <= 0) setChosen(-1);
    }, 200);
    return () => clearInterval(t);
  }, [phase, i, chosen]);

  const choose = (k: number) => {
    if (chosen !== null) return;
    setChosen(k);
    if (k === qs[i].answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (i + 1 >= COUNT) {
      setPhase("end");
      return;
    }
    setI(i + 1);
    setChosen(null);
    shownAt.current = Date.now();
    setLeft(Q_MS);
  };

  if (phase === "intro")
    return (
      <GameIntro
        title="Statement Logic"
        blurb="A reasoning drill in the style of the statement questions reported in campus cognitive rounds. Use only what the statements say, not what you assume."
        how={[
          "Read the statements and treat them as true.",
          "Pick the option that is closest to the truth based on them alone.",
          "You get 45 seconds per question, and a short reason after each one.",
        ]}
        stats={[
          [String(COUNT), "Questions"],
          ["45s", "Each"],
          ["Logic", "Skill"],
        ]}
        onStart={start}
      />
    );

  if (phase === "end")
    return (
      <GameEnd
        heading="Done!"
        stats={[
          [`${score}/${COUNT}`, "Correct"],
          [COUNT - score, "Wrong"],
          [`${Math.round((score / COUNT) * 100)}%`, "Score"],
        ]}
        note="Watch the words all, some, only and none: most traps hide there."
        onAgain={() => setPhase("intro")}
      />
    );

  const q = qs[i];
  return (
    <GameShell wide>
      <Hud
        onQuit={() => setPhase("intro")}
        left={<span>Q {i + 1}/{COUNT}</span>}
        right={<span className={left < 10000 ? "text-red-600" : ""}>{Math.ceil(left / 1000)}s</span>}
        frac={left / Q_MS}
      />
      <div className="rounded-2xl border-2 border-[var(--color-ink)] bg-white p-5">
        <p className="font-['Inter'] text-xs font-bold uppercase tracking-[0.12em] text-stone-500">
          Statements
        </p>
        <ul className="mt-2 space-y-1.5 font-['Inter'] text-[15px] text-stone-900">
          {q.facts.map((f) => (
            <li key={f}>• {f}</li>
          ))}
        </ul>
      </div>
      <p className="mt-5 font-['Inter'] text-sm font-semibold text-stone-700">
        Which is closest to the truth?
      </p>
      <div className="mt-2 grid gap-2">
        {q.options.map((o, k) => {
          const done = chosen !== null;
          const right = done && k === q.answer;
          const wrongPick = done && k === chosen && k !== q.answer;
          return (
            <button
              key={o}
              onClick={() => choose(k)}
              disabled={done}
              className="rounded-xl border-2 px-4 py-3 text-left font-['Inter'] text-[15px] transition-colors"
              style={{
                borderColor: right ? "#16a34a" : wrongPick ? "#dc2626" : "var(--color-ink)",
                background: right ? "#dcfce7" : wrongPick ? "#fee2e2" : "#fff",
              }}
            >
              {o}
            </button>
          );
        })}
      </div>
      {chosen !== null && (
        <div className="mt-4">
          <p className="font-['Inter'] text-sm text-stone-700">
            <b>{chosen === -1 ? "Time's up. " : chosen === q.answer ? "Correct. " : "Not quite. "}</b>
            {q.why}
          </p>
          <button
            onClick={next}
            className="mt-3 rounded-full border-2 border-[var(--color-ink)] bg-[var(--color-ink)] px-5 py-2 font-['Inter'] text-sm font-semibold text-white"
          >
            {i + 1 >= COUNT ? "See result" : "Next"}
          </button>
        </div>
      )}
    </GameShell>
  );
}
