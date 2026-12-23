import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Mic, Square, Volume2 } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import SampleNotice from "@/components/SampleNotice";
import { useRecordActivityResult } from "@/hooks/useActivityResults";
import { track } from "@/lib/analytics";
import { GRAMMAR, LISTEN_SENTENCE, READ_SENTENCE, matchWords } from "@/lib/freeSamples";
import { COMMUNICATION_ROUND, readTarget } from "@/lib/targetCompany";
import { useDictation } from "./useDictation";

const canPlay = () => typeof window !== "undefined" && "speechSynthesis" in window;

const TryCommunication = () => {
  const [step, setStep] = useState(0);
  const [read, setRead] = useState("");
  const [heard, setHeard] = useState("");
  const [plays, setPlays] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(GRAMMAR.map(() => null));
  const mic = useDictation(setRead);
  const record = useRecordActivityResult();

  useEffect(() => () => void (canPlay() && window.speechSynthesis.cancel()), []);

  const play = () => {
    const u = new SpeechSynthesisUtterance(LISTEN_SENTENCE);
    u.lang = "en-IN";
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    setPlays((n) => n + 1);
  };

  const reading = read.trim() ? matchWords(READ_SENTENCE, read) : null;
  const listening = heard.trim() ? matchWords(LISTEN_SENTENCE, heard) : null;
  const grammar = GRAMMAR.filter((g, i) => picks[i] === g.answer).length;
  const percent = (r: { matched: number; total: number }) =>
    Math.round((r.matched / r.total) * 100);

  const finish = () => {
    // Skipped parts are left out of the score, not marked wrong.
    const parts = [reading, listening].filter((r) => r !== null);
    record("/try/communication", {
      score: grammar + parts.filter((r) => percent(r) >= 80).length,
      total: GRAMMAR.length + parts.length,
    });
    setStep(3);
  };
  const next = () => {
    mic.stop();
    setStep((s) => s + 1);
  };
  const restart = () => {
    setRead("");
    setHeard("");
    setPlays(0);
    setPicks(GRAMMAR.map(() => null));
    setStep(0);
  };

  const target = readTarget();
  const round = (target && COMMUNICATION_ROUND[target.id]) || "/game/communication-patterns";
  const missed = (r: { missed: string[] }) =>
    r.missed.length ? `Missed: ${r.missed.join(", ")}.` : "You got every word.";

  return (
    <AppShell>
      <SEO
        title="Free Communication Round Sample | you’re selected"
        description="Read a sentence aloud, listen and type, and answer three grammar questions. See your result straight away. Free, no sign-in needed."
      />
      <div className="ws-page">
        <div className="sn-grid">
          <SampleNotice kind="communication" />
          <div>
            <p className="ws-kicker">
              {step < 3 ? `Free sample · part ${step + 1} of 3` : "Your result"}
            </p>
            <h1 className="ws-h1">
              Communication <em>sample</em>
            </h1>

            {step === 0 && (
              <section aria-labelledby="read-title">
                <h2 id="read-title" className="ws-h2 mt-5">
                  Read this aloud
                </h2>
                <p className="mt-3 text-xl font-semibold leading-snug">{READ_SENTENCE}</p>
                <p className="ws-note" aria-live="polite">
                  {read
                    ? `We heard: ${read}`
                    : mic.supported
                      ? "Tap Speak, read the sentence, then tap Stop."
                      : "This browser cannot turn speech into text. Skip this part, or open the page in Chrome."}
                </p>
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
                      onClick={() => {
                        if (mic.listening) return mic.stop();
                        setRead("");
                        mic.start();
                      }}
                    >
                      {mic.listening ? <Square aria-hidden /> : <Mic aria-hidden />}
                      {mic.listening ? "Stop" : read ? "Read again" : "Speak"}
                    </button>
                  )}
                  <button type="button" className="ws-btn primary" onClick={next}>
                    {read ? "Next" : "Skip this part"}
                  </button>
                </div>
                <p className="ws-note">
                  We do not save your voice. Your browser’s own speech service turns it into text.
                </p>
              </section>
            )}

            {step === 1 && (
              <section aria-labelledby="listen-title">
                <h2 id="listen-title" className="ws-h2 mt-5">
                  Listen, then type what you heard
                </h2>
                {canPlay() ? (
                  <button
                    type="button"
                    className="ws-btn"
                    style={{ marginTop: 12 }}
                    disabled={plays >= 2}
                    onClick={play}
                  >
                    <Volume2 aria-hidden />
                    {plays === 0 ? "Play" : plays === 1 ? "Play once more" : "Played twice"}
                  </button>
                ) : (
                  <p className="ws-note">This browser cannot play the sentence. Skip this part.</p>
                )}
                <label htmlFor="heard" className="mt-5 block font-semibold">
                  What you heard
                </label>
                <textarea
                  id="heard"
                  rows={3}
                  value={heard}
                  onChange={(e) => setHeard(e.target.value)}
                  autoComplete="off"
                  className="mt-2 w-full rounded-[16px] border border-[var(--color-ink)] bg-[var(--color-paper-3)] p-4 text-base"
                />
                <div className="ws-acts">
                  <button type="button" className="ws-btn primary" onClick={next}>
                    {heard.trim() ? "Next" : "Skip this part"}
                  </button>
                </div>
              </section>
            )}

            {step === 2 && (
              <section aria-labelledby="grammar-title">
                <h2 id="grammar-title" className="ws-h2 mt-5">
                  Choose the right word
                </h2>
                {GRAMMAR.map((g, i) => (
                  <fieldset key={g.q} className="mt-5">
                    <legend className="font-semibold">{g.q}</legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {g.options.map((o, k) => (
                        <label
                          key={o}
                          className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[12px] border border-[var(--color-rule)] px-3"
                        >
                          <input
                            type="radio"
                            name={`grammar-${i}`}
                            checked={picks[i] === k}
                            onChange={() => setPicks((p) => p.map((v, n) => (n === i ? k : v)))}
                          />
                          {o}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
                <div className="ws-acts">
                  <button
                    type="button"
                    className="ws-btn primary"
                    disabled={picks.some((p) => p === null)}
                    onClick={finish}
                  >
                    See my result
                  </button>
                </div>
              </section>
            )}

            {step === 3 && (
              <>
                <dl className="ws-faq mt-5" role="status">
                  <div>
                    <dt>Reading aloud: {reading ? `${percent(reading)}% of words` : "skipped"}</dt>
                    {reading && <dd>{missed(reading)}</dd>}
                  </div>
                  <div>
                    <dt>Listening: {listening ? `${percent(listening)}% of words` : "skipped"}</dt>
                    {listening && <dd>{missed(listening)}</dd>}
                  </div>
                  <div>
                    <dt>
                      Grammar: {grammar} of {GRAMMAR.length}
                    </dt>
                    {GRAMMAR.map((g, i) =>
                      picks[i] === g.answer ? null : (
                        <dd key={g.q}>
                          {g.q.replace("___", g.options[g.answer])} {g.why}
                        </dd>
                      ),
                    )}
                  </div>
                </dl>
                <div className="ws-acts">
                  <Link
                    to={round}
                    className="ws-btn primary"
                    onClick={() => track("sample_upgrade_click", { sample: "communication" })}
                  >
                    See the full round (Premium)
                  </Link>
                  <button type="button" className="ws-btn" onClick={restart}>
                    Try again
                  </button>
                </div>
                <p className="ws-note">
                  This short sample compares words. It does not judge accent or fluency, and it does
                  not predict a real test score. Speech to text can also mishear you.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
};

export default TryCommunication;
