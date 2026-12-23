import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Mic, Square, X } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import SampleNotice from "@/components/SampleNotice";
import { useRecordActivityResult } from "@/hooks/useActivityResults";
import { track } from "@/lib/analytics";
import { checkIntroduction } from "@/lib/freeSamples";
import SampleReport from "./SampleReport";
import { useDictation } from "./useDictation";

const TryInterview = () => {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<ReturnType<typeof checkIntroduction> | null>(null);
  const mic = useDictation(setAnswer);
  const record = useRecordActivityResult();
  const enough = answer.trim().split(/\s+/).length >= 15;

  const submit = () => {
    mic.stop();
    const r = checkIntroduction(answer);
    setResult(r);
    record("/try/interview", { score: r.checks.filter((c) => c.ok).length, total: 6 });
  };
  const passed = result?.checks.filter((c) => c.ok).length ?? 0;
  const missing = result?.checks.filter((c) => !c.ok) ?? [];

  return (
    <AppShell>
      <SEO
        title="Free Interview Question: Tell Me About Yourself | you’re selected"
        description="Answer one common fresher interview question and see what your introduction is missing. Free, no sign-in needed."
      />
      <div className="ws-page">
        <div className="sn-grid">
          <SampleNotice kind="interview" />
          <div>
            <p className="ws-kicker">Free sample · about 2 minutes</p>
            <h1 className="ws-h1">
              Tell me about <em>yourself</em>
            </h1>
            {!result ? (
              <>
                <p className="ws-sub">
                  Most interviews open with this. Answer as you would in the room, then see what is
                  missing.
                </p>
                <label htmlFor="intro-answer" className="mt-5 block font-semibold">
                  Your answer
                </label>
                <textarea
                  id="intro-answer"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  readOnly={mic.listening}
                  rows={8}
                  placeholder={mic.supported ? "Speak or type your answer" : "Type your answer"}
                  className="mt-2 w-full rounded-[16px] border border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 text-base"
                />
                {mic.error && (
                  <p role="alert" className="ws-note">
                    {mic.error}
                  </p>
                )}
                <div className="ws-acts">
                  {mic.supported && (
                    <button
                      type="button"
                      className="ws-btn"
                      onClick={() => (mic.listening ? mic.stop() : mic.start(answer))}
                    >
                      {mic.listening ? <Square aria-hidden /> : <Mic aria-hidden />}
                      {mic.listening ? "Stop" : "Speak"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="ws-btn primary"
                    disabled={!enough}
                    onClick={submit}
                  >
                    Check my answer
                  </button>
                </div>
                <p className="ws-note">
                  {enough ? "" : "Write or say at least 15 words. "}
                  We do not save your answer. If you speak, your browser’s own speech service turns
                  it into text.
                </p>
              </>
            ) : (
              <>
                <p className="ws-sub" role="status">
                  Your answer covers {passed} of 6 things a strong introduction has. It is{" "}
                  {result.words} words
                  {result.fillers > 0 &&
                    `, with ${result.fillers} filler ${result.fillers === 1 ? "word" : "words"}`}
                  .
                </p>
                <ul className="mt-5 grid gap-3">
                  {result.checks.map((c) => (
                    <li key={c.id} className="flex gap-3">
                      {c.ok ? (
                        <Check size={20} className="mt-0.5 shrink-0" aria-label="Covered" />
                      ) : (
                        <X
                          size={20}
                          className="mt-0.5 shrink-0 text-[var(--color-accent)]"
                          aria-label="Missing"
                        />
                      )}
                      <span>
                        <b>{c.label}</b>
                        {!c.ok && <span className="ws-muted block">{c.tip}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
                <section className="ws-sec">
                  <h2 className="ws-h2">An order that works</h2>
                  <ol className="ws-tips">
                    <li>Your name, degree, branch and year.</li>
                    <li>One or two skills you are ready to be asked about.</li>
                    <li>One project: the problem, what you built and what came of it.</li>
                    <li>Why you want this role.</li>
                  </ol>
                </section>
                <div className="ws-acts">
                  <button type="button" className="ws-btn primary" onClick={() => setResult(null)}>
                    {missing.length ? "Improve my answer" : "Try it again"}
                  </button>
                  <Link
                    to="/ai-interview"
                    className="ws-btn"
                    onClick={() => track("sample_upgrade_click", { sample: "interview" })}
                  >
                    Full AI interview (Premium)
                  </Link>
                </div>
                <p className="ws-note">
                  This sample uses simple checks, not AI. It looks for key parts, so it can miss
                  good wording. The full interview uses AI, asks questions based on your resume and
                  gives feedback at the end.
                </p>
              </>
            )}
            <SampleReport />
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default TryInterview;
