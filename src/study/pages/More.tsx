import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Brain,
  BriefcaseBusiness,
  Check,
  Code2,
  FileText,
  ListChecks,
  MessageSquareText,
  Mic,
  NotebookPen,
  Sparkles,
  Swords,
  Target,
  Terminal,
  Timer,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { GROUPS } from "@/components/dashboard/CognitiveGamesPage";
import { useActivityResults } from "@/hooks/useActivityResults";
import { useSeAccess } from "@/hooks/useSeAccess";
import { bestPercent } from "@/lib/activityResults";
import { SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SceneArt, SkillArt } from "../Art";
import { GuruBanner } from "../guru/Guru";
import { openedTools } from "../opened";
import { FREE_SET_COUNT, SET_COUNT } from "../sets";
import { useStudy } from "../store";
import { Page, PageHeader } from "../ui";

interface Tool {
  to: string;
  name: string;
  what: string;
  icon: LucideIcon;
  /** How far along the student is, in their own numbers. Null when they have not tried it. */
  now: string | null;
  /** 0 to 1, for tools that can be finished. */
  share?: number;
  /** Shown instead of progress when it does not open for them yet. */
  lock?: string;
}
interface Stage {
  id: string;
  name: string;
  why: string;
  tone: string;
  art: ReactNode;
  tools: Tool[];
}

const LAB_COUNT = 50;

/** Every tool in the order most students need them, with what this student has done in each. */
function useStages(): Stage[] {
  const s = useStudy();
  const results = useActivityResults();
  const playbook = useSeAccess();
  const seen = openedTools();
  const hasPass = !!s.pass;

  const count = (n: number, total: number, word: string) => ({
    now: n > 0 ? `${n} of ${total} ${word}` : null,
    share: n / total,
  });
  /** The best result among some practices, as a percentage where there is one. */
  const best = (...prefixes: string[]) => {
    const tried = Object.keys(results).filter((k) =>
      prefixes.some((p) => k === p || k.startsWith(`${p}/`)),
    );
    if (!tried.length) return null;
    const top = Math.max(...tried.map((k) => bestPercent(results[k]) ?? -1));
    return top >= 0 ? `Best score ${top}%` : "Tried";
  };
  const opened = (to: string) => (seen.includes(to) ? "Opened" : null);
  const lock = hasPass ? undefined : "With a pass";
  const games = GROUPS.flatMap((g) => g.games);
  const setTotal = hasPass ? SET_COUNT : FREE_SET_COUNT;
  const scored = Object.keys(s.scores).length;
  const codingTotal = hasPass ? TOTAL_PROBLEMS : FREE_COUNT;

  return [
    {
      id: "learn",
      name: "Build the basics",
      why: "A little every day, until the common questions feel easy.",
      tone: "practice",
      art: <SceneArt scene="practice" />,
      tools: [
        {
          to: "/practice",
          name: "Practice sets",
          what: "Five questions at a time, every answer explained",
          icon: ListChecks,
          ...count(Math.min(Object.keys(s.sets).length, setTotal), setTotal, "sets"),
          // Scores from before sets were counted one by one still show.
          ...(!Object.keys(s.sets).length && scored
            ? { now: `Scores in ${scored} of 6 skills` }
            : {}),
        },
        {
          to: "/coding-questions",
          name: "Coding questions",
          what: "By topic, easy to hard",
          icon: Code2,
          ...count(Math.min(s.solved.length, codingTotal), codingTotal, "solved"),
        },
        {
          to: "/everyday-india-coding",
          name: "Coding lab",
          what: "Write and run code right here",
          icon: Terminal,
          ...count(Math.min(s.lab.length, LAB_COUNT), LAB_COUNT, "solved"),
        },
        {
          to: "/games",
          name: "Cognitive games",
          what: "Short timed games, as in the assessments",
          icon: Brain,
          ...count(games.filter((g) => results[g.path]).length, games.length, "played"),
        },
      ],
    },
    {
      id: "speak",
      name: "Say it out loud",
      why: "Knowing the answer is half of it. Saying it well is the other half.",
      tone: "interview",
      art: <SkillArt skill="interview" />,
      tools: [
        {
          to: "/ai-interview",
          name: "Mock interview",
          what: "Speak to an AI interviewer and see what to fix",
          icon: Mic,
          now: best("/ai-interview", "/try/interview"),
        },
        {
          to: "/game/communication-patterns",
          name: "Speaking rounds",
          what: "Read, listen, repeat and write on the clock",
          icon: AudioLines,
          now: best(
            "/game/communication",
            "/game/communication-p2",
            "/game/communication-capgemini",
            "/try/communication",
          ),
        },
      ],
    },
    {
      id: "test",
      name: "Test yourself",
      why: "Find the weak spots here, not on drive day.",
      tone: "progress",
      art: <SceneArt scene="progress" />,
      tools: [
        {
          to: s.company ? `/check?company=${s.company}` : "/check",
          name: "Readiness check",
          what: "10 questions across the rounds, 5 minutes",
          icon: Target,
          now: s.ratings ? "Taken" : opened("/check"),
        },
        {
          to: "/mistakes",
          name: "Mistakes notebook",
          what: "Redo what you got wrong until it is right",
          icon: NotebookPen,
          now: s.missed.length
            ? `${s.missed.length} to put right`
            : Object.keys(s.sets).length
              ? "All put right"
              : null,
        },
        {
          to: "/playbook",
          name: "Infosys full mock",
          what: "54 questions against the clock",
          icon: Timer,
          now: playbook.access ? "Yours" : null,
          lock: playbook.access || hasPass ? undefined : `₹${SE_PRICE}`,
        },
        {
          to: "/arena",
          name: "Compete with friends",
          what: "Solve one problem live, side by side",
          icon: Swords,
          now: opened("/arena"),
        },
      ],
    },
    {
      id: "apply",
      name: "Get hired",
      why: "A resume that is ready, roles that fit, and someone who has done it.",
      tone: "companies",
      art: <SceneArt scene="companies" />,
      tools: [
        {
          to: "/hiring",
          name: "Jobs and match score",
          what: "Open roles, scored against your skills",
          icon: BriefcaseBusiness,
          now: s.jobs.applied.length
            ? `${s.jobs.applied.length} applied`
            : s.jobs.saved.length
              ? `${s.jobs.saved.length} saved`
              : opened("/hiring"),
        },
        {
          to: "/forge",
          name: "Resume builder",
          what: "Upload yours, then improve it line by line",
          icon: FileText,
          now: opened("/forge"),
          lock,
        },
        {
          to: "/connect",
          name: "Talk to a senior",
          what: "A 1:1 call with someone already placed",
          icon: Users,
          now: opened("/connect"),
        },
      ],
    },
  ];
}

const ALSO = [
  { to: "/progress", label: "Your progress", icon: TrendingUp },
  { to: "/coaches", label: "AI coaches", icon: Sparkles },
  { to: "/blog", label: "Student stories", icon: BookOpen },
  { to: "/feedback", label: "Tell us what to build", icon: MessageSquareText },
];

const tried = (t: Tool) => t.now !== null && !t.lock;

function ToolCard({ tool, signedIn }: { tool: Tool; signedIn: boolean }) {
  const status = tool.lock ?? (signedIn ? tool.now : null);
  return (
    <Link to={tool.to} className={`st-tool${signedIn && tried(tool) ? " tried" : ""}`}>
      <span className="st-tool-i" aria-hidden="true">
        <tool.icon />
      </span>
      <span className="st-tool-t">
        <span className="st-row-t">{tool.name}</span>
        <span className="st-small">{tool.what}</span>
        {status && (
          <span className={`st-tool-s${tool.lock ? " lock" : ""}`}>
            {!tool.lock && tool.now && <Check aria-hidden="true" />}
            {status}
          </span>
        )}
        {signedIn && !tool.lock && !!tool.share && (
          <span
            className="st-tool-bar"
            style={{ "--p": `${Math.max(4, Math.round(tool.share * 100))}%` } as CSSProperties}
            aria-hidden="true"
          />
        )}
      </span>
    </Link>
  );
}

/** The whole site as one road, from the first question to the first job. */
export function More() {
  const { user } = useStudy();
  const stages = useStages();
  const signedIn = !!user;
  const tools = stages.flatMap((x) => x.tools);
  const done = tools.filter(tried).length;
  const isDone = (x: Stage) => x.tools.filter((t) => !t.lock).every(tried);
  const here = signedIn ? stages.findIndex((x) => !isDone(x)) : -1;
  const next = signedIn ? tools.find((t) => !t.lock && !t.now) : undefined;

  return (
    <Page title="More" wide>
      <PageHeader
        art={<SceneArt scene="more" />}
        tone="more"
        title="From first question to first job"
        sub="Every tool on the site, in the order most students need them."
      />

      {signedIn && (
        <section className="st-road-top" aria-labelledby="road-h">
          <div className="st-road-count">
            <p>
              <span className="st-num">{done}</span>
              <span id="road-h">of {tools.length} tools tried</span>
            </p>
            <div className="st-road-dots" aria-hidden="true">
              {stages.map((x) => (
                <span key={x.id} className={`st-art-${x.tone}`}>
                  {x.tools.map((t) => (
                    <i key={t.to} className={tried(t) ? "on" : undefined} />
                  ))}
                </span>
              ))}
            </div>
          </div>
          {next ? (
            <div className="st-road-next">
              <span className="st-tight">
                <span className="st-small">Try this next</span>
                <strong>{next.name}</strong>
              </span>
              <Link to={next.to} className="st-btn main" aria-label={`Open ${next.name}`}>
                Open <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <p className="st-road-next st-small">
              You have tried everything open to you. Well done.
            </p>
          )}
        </section>
      )}

      <ol className="st-road">
        {stages.map((x, i) => {
          const n = x.tools.filter(tried).length;
          const full = signedIn && isDone(x);
          const state = full ? "done" : i === here ? "here" : "";
          return (
            <li key={x.id} className={`st-stage st-art-${x.tone} ${state}`}>
              <span className="st-stage-n" aria-hidden="true">
                {full ? <Check /> : i + 1}
              </span>
              <section className="st-stage-box" aria-labelledby={`stage-${x.id}`}>
                <div className="st-stage-top">
                  <div className="st-tight">
                    {i === here && <p className="st-stage-here">You are here</p>}
                    <h2 id={`stage-${x.id}`}>{x.name}</h2>
                    <p>{x.why}</p>
                    {signedIn && (
                      <p className="st-stage-c">
                        {n} of {x.tools.length} tried
                      </p>
                    )}
                  </div>
                  <div className="st-stage-art">{x.art}</div>
                </div>
                <ul className="st-tools">
                  {x.tools.map((t) => (
                    <li key={t.to}>
                      <ToolCard tool={t} signedIn={signedIn} />
                    </li>
                  ))}
                </ul>
              </section>
            </li>
          );
        })}
      </ol>

      <section aria-labelledby="also-h">
        <h2 id="also-h">Along the way</h2>
        <ul className="st-also">
          {ALSO.map((x) => (
            <li key={x.to}>
              <Link to={x.to}>
                <x.icon aria-hidden="true" /> {x.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <GuruBanner
        title="Not sure where to go?"
        body="Tell Guruji what you want to do and he will take you there."
        ask
      />
    </Page>
  );
}
