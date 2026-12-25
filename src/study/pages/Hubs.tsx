import { useState } from "react";
import { Link } from "react-router-dom";
import { AudioLines, FileText, HeartHandshake, Mic, Sparkles, Target } from "lucide-react";
import { GROUPS } from "@/components/dashboard/CognitiveGamesPage";
import { useActivityResults } from "@/hooks/useActivityResults";
import { formatBestScore } from "@/lib/activityResults";
import { useScenarioInterviewAvailable } from "@/lib/interviewAvailability";
import { useLocation } from "react-router-dom";
import { getCompany } from "@/lib/companies";
import { readTarget } from "@/lib/targetCompany";
import { GameArt, SceneArt, SkillArt } from "../Art";
import { GuruBanner } from "../guru/Guru";
import { FULL_ITEMS } from "../data";
import { usePasses } from "../pricing";
import { useStudy } from "../store";
import { CompanyTile, Page, PageHeader, RowLink, SkillTile } from "../ui";

/** Games whose later levels need a pass. */
const LIMITED: Record<string, string> = {
  "/game/matrix": "2 free levels",
  "/game/hidden-maze": "2 free levels",
  "/game/balloon": "3 free rounds",
};

/** Every cognitive game, the student's own company first. */
export function Games() {
  const state = useStudy();
  const { search } = useLocation();
  const results = useActivityResults();
  const mine =
    getCompany(new URLSearchParams(search).get("company") ?? undefined)?.id ??
    state.company ??
    readTarget()?.id;
  // A company with games of its own shows only those. The rest are one tap away.
  const own = GROUPS.find((g) => g.id === mine);
  const [all, setAll] = useState(!own);
  const groups = own && !all ? [own] : GROUPS;
  const played = groups.flatMap((g) => g.games).filter((g) => results[g.path]).length;
  const total = groups.flatMap((g) => g.games).length;

  return (
    <Page title="Cognitive games" wide>
      <PageHeader
        back={{ to: "/practice/cognitive", label: "Cognitive" }}
        art={<SkillArt skill="cognitive" />}
        tone="cognitive"
        title="Cognitive games"
        sub="Short timed games like the ones in company assessments. Play each one until the rules feel automatic."
        meta={played ? `${played} of ${total} played on this device` : `${total} games to try`}
      />
      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`games-${group.id}`}>
          <div className="st-hub-head">
            <CompanyTile name={group.name} id={group.id} size="sm" active={group.id === mine} />
            <div>
              <h2 id={`games-${group.id}`}>{group.name}-style games</h2>
              <p className="st-small">{group.blurb}</p>
            </div>
          </div>
          <ul className="st-games">
            {group.games.map((g) => {
              const best = formatBestScore(results[g.path]);
              return (
                <li key={g.path}>
                  <Link to={g.path} className="st-game">
                    <GameArt path={g.path} />
                    <span className="st-game-body">
                      <span className="st-row-t">{g.name}</span>
                      <span className="st-small">{g.desc}</span>
                      <span className={`st-hub-foot${best ? " good" : ""}`}>
                        {best || "Not played yet"}
                        {!state.pass && LIMITED[g.path] ? ` · ${LIMITED[g.path]}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {own && !all && (
        <button type="button" className="st-btn wide" onClick={() => setAll(true)}>
          Show games for other companies too
        </button>
      )}
    </Page>
  );
}

const INTERVIEWS = [
  {
    type: "hr",
    name: "HR interview",
    what: "Your introduction, strengths, goals and how you handled real situations.",
    best: "Start here if this is your first one.",
  },
  {
    type: "technical",
    name: "Technical interview",
    what: "Your projects, core subjects and how you explain a solution out loud.",
    best: "Best once you can explain one project end to end.",
  },
  {
    type: "case_study",
    name: "Case study",
    what: "One realistic business case: your assumptions, numbers and final advice.",
    best: "For analyst and consulting roles.",
  },
  {
    type: "group_discussion",
    name: "Group discussion",
    what: "Respond to made-up viewpoints, find common ground and sum up. You practise alone.",
    best: "For campuses that run a group round.",
  },
];

export function InterviewHub() {
  const { pass, user } = useStudy();
  const passes = usePasses();
  const { available, checking } = useScenarioInterviewAvailable();
  const [main, ...others] = INTERVIEWS;
  const open = (type: string) => available || type === "hr" || type === "technical";

  return (
    <Page title="AI mock interview" wide>
      <PageHeader
        back={user ? { to: "/practice/interview", label: "Interview" } : undefined}
        art={<SkillArt skill="interview" />}
        tone="interview"
        title="AI mock interview"
        sub="Speak your answers to an AI interviewer that asks from your resume, then read what to fix."
      />
      <div className="st-cols">
        <div className="st-col-main">
          {pass ? (
            <>
              <section className="st-card focus st-stack" aria-labelledby="iv-main">
                <div className="st-tight">
                  <h2 id="iv-main">{main.name}</h2>
                  <p className="st-sub">{main.what}</p>
                  <p className="st-small">{main.best}</p>
                </div>
                <div className="st-actions">
                  <Link to={`/ai-interview/${main.type}`} className="st-btn main">
                    Start {main.name}
                  </Link>
                </div>
              </section>
              <section aria-labelledby="iv-more">
                <h2 id="iv-more">Other interviews</h2>
                <ul className="st-list">
                  {others.map((i) =>
                    open(i.type) ? (
                      <li key={i.type}>
                        <RowLink
                          to={`/ai-interview/${i.type}`}
                          lead={<SkillTile skill="interview" size="sm" />}
                          title={i.name}
                          sub={`${i.what} ${i.best}`}
                        />
                      </li>
                    ) : (
                      <li key={i.type} className="st-row">
                        <SkillTile skill="interview" size="sm" />
                        <span className="st-row-main">
                          <span className="st-row-t">{i.name}</span>
                          <span className="st-small">{i.what}</span>
                        </span>
                        <span className="st-row-end">{checking ? "Checking" : "Opens soon"}</span>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            </>
          ) : (
            <section className="st-card focus st-stack" aria-labelledby="iv-free">
              <div className="st-tight">
                <h2 id="iv-free">Try one question free</h2>
                <p className="st-sub">
                  Introduce yourself out loud and see what your answer covers. No sign-in needed.
                </p>
              </div>
              <div className="st-actions">
                <Link to="/try/interview" className="st-btn main">
                  Answer one question
                </Link>
                <Link to="/full/interview" className="st-btn">
                  See the full interview, from ₹{passes.drive.price}
                </Link>
              </div>
            </section>
          )}
        </div>
        <aside className="st-col-side">
          <section className="st-card quiet" aria-labelledby="iv-how">
            <h2 id="iv-how">How it works</h2>
            <ol className="st-steps">
              <li>Add your resume, so the questions fit your projects.</li>
              <li>Allow the microphone and answer out loud, for about 10 minutes.</li>
              <li>Read your strengths, what to improve and a rating out of 10.</li>
            </ol>
            <p className="st-small">
              A quiet room and earphones help. The feedback is written by AI and can be wrong.
            </p>
          </section>
        </aside>
      </div>
    </Page>
  );
}

/** The three company-style speaking rounds, the student's own company first. */
export function CommunicationHub() {
  const state = useStudy();
  const passes = usePasses();
  const results = useActivityResults();
  const mine = state.company ?? readTarget()?.id;
  const rounds = FULL_ITEMS.filter((x) => x.skill === "english").sort(
    (a, b) => Number(b.company === mine) - Number(a.company === mine),
  );
  const [first, ...rest] = rounds;
  const linkFor = (r: (typeof rounds)[number]) => (state.pass ? r.to : `/full/${r.id}`);
  const status = (r: (typeof rounds)[number]) =>
    formatBestScore(results[r.to]) || (state.pass ? "Not started" : `From ₹${passes.drive.price}`);

  return (
    <Page title="Communication rounds" wide>
      <PageHeader
        back={state.user ? { to: "/practice/english", label: "Communication" } : undefined}
        art={<SkillArt skill="english" />}
        tone="english"
        title="Communication rounds"
        sub="Speak, listen and write against the clock. AI scores each section and says what to fix."
      />
      <div className="st-cols">
        <div className="st-col-main">
          <section className="st-card focus st-stack" aria-labelledby="com-main">
            <div className="st-tight">
              <h2 id="com-main">{state.pass ? first.name : "Try a short sample free"}</h2>
              <p className="st-sub">
                {state.pass
                  ? first.what
                  : "Listen and repeat, then fix a sentence. It takes a few minutes and needs no pass."}
              </p>
              {state.pass && <p className="st-small">{status(first)}</p>}
            </div>
            <div className="st-actions">
              <Link to={state.pass ? first.to : "/try/communication"} className="st-btn main">
                {state.pass ? "Start the round" : "Try the sample"}
              </Link>
            </div>
          </section>
          <section aria-labelledby="com-more">
            <h2 id="com-more">{state.pass ? "Other rounds" : "Full rounds with a pass"}</h2>
            <ul className="st-list">
              {(state.pass ? rest : rounds).map((r) => (
                <li key={r.id}>
                  <RowLink
                    to={linkFor(r)}
                    lead={<SkillTile skill="english" size="sm" />}
                    title={r.name}
                    sub={`${r.sections.length} sections. ${r.what}`}
                    end={status(r)}
                  />
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="st-col-side">
          <section className="st-card quiet" aria-labelledby="com-tips">
            <h2 id="com-tips">Before you start</h2>
            <ul className="st-steps">
              <li>Sit somewhere quiet and use earphones with a microphone.</li>
              <li>Speak at your normal pace. Clear beats fast.</li>
              <li>Finish in one sitting. A round is not saved halfway.</li>
            </ul>
          </section>
        </aside>
      </div>
    </Page>
  );
}

const AI = [
  {
    to: "/ai-interview",
    name: "Mock interview",
    tone: "interview",
    what: "Answer out loud. Get a score out of 10 and better answers to try.",
    icon: Mic,
    free: "1 question free",
  },
  {
    to: "/game/communication-patterns",
    name: "Speaking and writing",
    tone: "english",
    what: "Company-style rounds scored for fluency, grammar and vocabulary.",
    icon: AudioLines,
    free: "Short sample free",
  },
  {
    to: "/forge",
    name: "Resume builder",
    tone: "reasoning",
    what: "Upload a resume and AI fills the form. Then improve each line.",
    icon: FileText,
  },
  {
    to: "/hiring",
    name: "Job match",
    tone: "aptitude",
    what: "Every open role scored against your skills, with what is missing.",
    icon: Target,
    free: "3 newest roles free",
  },
  {
    to: "/coaches/guruji",
    name: "Daily study coach",
    tone: "coding",
    what: "A short note on what to practise today, from your own plan.",
    icon: Sparkles,
    free: "Free",
  },
  {
    to: "/coaches/buddy",
    name: "After a drive",
    tone: "cognitive",
    what: "Log how it went and see the one thing to fix first.",
    icon: HeartHandshake,
    free: "Free",
  },
];

/** Everything on the site that uses AI, with what is free and what needs a pass said on each card. */
export function AiPractice() {
  const { pass } = useStudy();
  const passes = usePasses();
  return (
    <Page title="AI practice" wide>
      <PageHeader
        art={<SceneArt scene="ai" />}
        tone="ai"
        title="AI practice"
        sub="Speak, write and get told what to fix, as often as you need."
      />
      <section className="st-card focus st-stack" aria-labelledby="ai-first" data-guru="ai-first">
        <div className="st-tight">
          <h2 id="ai-first">
            {pass ? "Sit a mock interview" : "Hear yourself answer one question"}
          </h2>
          <p className="st-sub">
            {pass
              ? "About 10 minutes. The questions come from your resume."
              : "“Tell me about yourself.” Two minutes, free, and you see what your answer missed."}
          </p>
        </div>
        <div className="st-actions">
          <Link to={pass ? "/ai-interview" : "/try/interview"} className="st-btn main">
            {pass ? "Choose an interview" : "Try it free"}
          </Link>
          {!pass && (
            <Link to="/pass?return_to=%2Fai" className="st-btn">
              Unlock all AI practice, ₹{passes.drive.price}
            </Link>
          )}
        </div>
      </section>
      <GuruBanner
        title="Ask Guruji anything"
        body="What to do today, how a company tests, where something is. He knows your plan and this site."
        ask
      />
      <section aria-labelledby="ai-all" data-guru="tools">
        <h2 id="ai-all">All AI tools</h2>
        <ul className="st-hub-grid">
          {AI.map((x) => (
            <li key={x.to}>
              <Link to={x.to} className="st-hub-card">
                <span className={`st-tile st-tile-${x.tone} st-tile-md`} aria-hidden="true">
                  <x.icon />
                </span>
                <span className="st-row-main">
                  <span className="st-row-t">{x.name}</span>
                  <span className="st-small">{x.what}</span>
                  <span className={`st-hub-foot${!pass && !x.free ? " locked" : ""}`}>
                    {pass ? "Open" : (x.free ?? "With a pass")}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="st-card quiet" aria-labelledby="ai-how">
        <h2 id="ai-how">What you get back</h2>
        <ol className="st-three">
          <li>
            <strong>A score</strong>
            <span className="st-small">
              For each part, so you can see it move from one try to the next.
            </span>
          </li>
          <li>
            <strong>What to fix</strong>
            <span className="st-small">The exact answer that was weak, and why.</span>
          </li>
          <li>
            <strong>A better answer</strong>
            <span className="st-small">An example to say out loud before you try again.</span>
          </li>
        </ol>
        <p className="st-small">
          AI feedback is an estimate and can be wrong. Use it to practise, not as a result.
        </p>
      </section>
    </Page>
  );
}
