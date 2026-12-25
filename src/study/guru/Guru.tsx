import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import {
  ArrowRight,
  ArrowUp,
  Footprints,
  LocateFixed,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { ALL } from "@/app/nav";
import { fetchGuru } from "@/lib/agents";
import { track } from "@/lib/analytics";
import { openSupport } from "@/lib/support";
import { usePasses } from "../pricing";
import { useStudy } from "../store";
import { GURU_PAGES, answer, suggestions, type GuruAction, type GuruFacts } from "./brain";
import { Face } from "./Face";
import { guruFacts } from "./facts";
import { getGuru, say, setGuru, setTour, useGuru } from "./store";
import { Tour } from "./Tour";
import { hushTips, useLively, useOnPhone, useTipTimer } from "./useLively";
import { pageTour, siteTour } from "./tours";
import "./guru.css";
import "../icon3d.css";

const useFacts = () => guruFacts(useStudy(), usePasses());
const onPhone = () => window.matchMedia("(max-width: 719px)").matches;

function startTour(f: GuruFacts) {
  track("guru_tour", { step: "start" });
  setGuru({ open: false });
  setTour({ kind: "site", stops: siteTour(f), at: 0 });
}

/** Points at the parts of the page the student is on, or says what it is for when he has no walk for it. */
function explainPage(f: GuruFacts, path: string) {
  track("guru_explain", { path });
  const stops = pageTour(path, f);
  if (stops) {
    setGuru({ open: false });
    setTour({ kind: "page", stops, at: 0 });
    return;
  }
  const page = ALL.filter((d) => path === d.to || path.startsWith(`${d.to}/`)).sort(
    (a, b) => b.to.length - a.to.length,
  )[0];
  setGuru({ open: true });
  say({
    who: "guru",
    text: page
      ? `This is ${page.label}. ${page.hint}.`
      : "I do not have a walk for this page. Ask me about it and I will do my best.",
    actions: page ? undefined : [{ label: "Show me around the site", run: "tour" }],
  });
}

/** Mounted once by Frame, on every page with the menu. He never opens by himself. */
export function Guru({ quiet }: { quiet: boolean }) {
  const { open, tour, act, tip } = useGuru();
  const facts = useFacts();
  const { pathname } = useLocation();
  const { phone, awake, onEnd } = useLively(pathname, facts, quiet);
  if (quiet) return null;
  return (
    <>
      {/* On Home and his own page he is already in the page. */}
      {!phone && !/^\/(today|guruji)$/.test(pathname) && (
        <button
          type="button"
          className="gu-launch"
          aria-expanded={open}
          onClick={() => setGuru({ open: !open, tip: null })}
        >
          <Face
            bare
            size={92}
            mood={act.mood}
            loop={act.loop}
            nonce={act.n}
            play={awake && !open}
            onEnd={onEnd}
          />
          <span className="gu-launch-t">Ask Guruji</span>
        </button>
      )}
      {tip && !open && !tour && <TipBubble tip={tip} />}
      {open && <Panel facts={facts} path={pathname} />}
      {tour && <Tour />}
    </>
  );
}

/** His line. It leaves by itself; the × keeps him quiet for a few days. */
function TipBubble({ tip }: { tip: string }) {
  const hold = useTipTimer(tip);
  return (
    <div className="gu-tip" {...hold}>
      <p role="status">
        <span className="sr">Guruji says: </span>
        {tip}
      </p>
      <button type="button" aria-label="Hide Guruji’s tips for now" onClick={hushTips}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}

/** On a phone he sits in the top bar, so he never covers anything on the page. */
export function GuruTop() {
  const { open, act } = useGuru();
  const phone = useOnPhone();
  return (
    <button
      type="button"
      className="gu-top"
      aria-label="Ask Guruji"
      aria-expanded={open}
      onClick={() => setGuru({ open: !open, tip: null })}
    >
      <Face
        size={36}
        mood={act.mood}
        nonce={act.n}
        play={phone && !open && act.mood !== "idle"}
        onEnd={() => setGuru({ act: { mood: "idle", loop: false, n: act.n + 1 } })}
      />
    </button>
  );
}

function Panel({ facts, path }: { facts: GuruFacts; path: string }) {
  const { messages, thinking, pending } = useGuru();
  const { getToken } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const close = () => setGuru({ open: false });
  const heading = useRef<HTMLHeadingElement>(null);
  const chatting = messages.length > 0 || thinking;
  // Questions they have not asked yet, offered under the answer.
  const more = suggestions(facts, path)
    .filter((q) => !messages.some((m) => m.text === q))
    .slice(0, 2);

  // On a phone he takes the screen. On a laptop he sits beside the page, which stays usable.
  useEffect(() => {
    const d = dialog.current;
    if (!d || d.open) return;
    if (onPhone()) d.showModal();
    else {
      d.show();
      input.current?.focus({ preventScroll: true });
    }
  }, []);

  useEffect(() => {
    // Show the last question at the top, so a long answer is read from its first line.
    const el = log.current;
    const asked = el?.querySelectorAll<HTMLElement>(".gu-msg.me");
    const last = asked?.[asked.length - 1];
    if (el) el.scrollTop = last ? last.offsetTop - el.offsetTop - 12 : el.scrollHeight;
  }, [messages.length, thinking]);

  const ask = async (question: string) => {
    const q = question.trim().slice(0, 300);
    if (!q || getGuru().thinking) return;
    setText("");
    say({ who: "me", text: q });
    const own = answer(q, facts);
    track("guru_ask", { sure: own.sure });
    if (own.sure || !facts.signedIn) return say({ who: "guru", ...own });

    // No rule fits, so the AI gets the question and a few fixed facts. If it cannot help, his own guess stands.
    setGuru({ thinking: true });
    const r = await fetchGuru(
      {
        question: q,
        company: facts.company?.id ?? null,
        daysLeft: facts.daysLeft,
        weakest: facts.weakest,
        hasPass: !!facts.pass,
      },
      () => getToken(),
    );
    setGuru({ thinking: false });
    if (!r) return say({ who: "guru", ...own });
    say({
      who: "guru",
      text: r.answer,
      ai: true,
      actions: r.go.flatMap((id) => (GURU_PAGES[id] ? [GURU_PAGES[id]] : [])),
    });
  };

  // Asked on the page before the chat was open.
  const asked = useRef(ask);
  asked.current = ask;
  useEffect(() => {
    if (!pending) return;
    setGuru({ pending: null });
    void asked.current(pending);
  }, [pending]);

  const act = (a: GuruAction) => {
    if ("to" in a) return onPhone() && close();
    if (a.run === "tour") return startTour(facts);
    if (a.run === "page") return explainPage(facts, path);
    close();
    openSupport();
  };

  return (
    <dialog
      ref={dialog}
      className="gu-panel"
      aria-labelledby="gu-h"
      onClose={close}
      onKeyDown={(e) => e.key === "Escape" && close()}
    >
      <header className={`gu-head${chatting ? "" : " big"}`}>
        <Face
          key={chatting ? "chat" : "hello"}
          size={chatting ? 44 : 80}
          play
          loop={chatting}
          mood={thinking ? "think" : chatting ? "idle" : "namaste"}
        />
        <div className="gu-head-t">
          <h2 id="gu-h" ref={heading} tabIndex={-1}>
            {chatting ? "Guruji" : `Namaste${facts.name ? `, ${facts.name}` : ""}`}
          </h2>
          <p>
            {thinking ? "Thinking" : chatting ? "Your study guide" : "Guruji here. How can I help?"}
          </p>
        </div>
        {chatting && (
          <button
            type="button"
            className="gu-new"
            disabled={thinking}
            onClick={() => {
              setGuru({ messages: [] });
              heading.current?.focus();
            }}
          >
            <RotateCcw aria-hidden="true" /> New chat
          </button>
        )}
        <button type="button" className="gu-x" aria-label="Close Guruji" onClick={close}>
          <X aria-hidden="true" />
        </button>
      </header>

      {chatting ? (
        <>
          <div className="gu-log" ref={log} role="log" aria-label="Chat with Guruji" tabIndex={0}>
            {messages.map((m) => (
              <div key={m.id} className={`gu-msg ${m.who}`}>
                {m.who === "guru" && <Face size={32} />}
                <div className="gu-say">
                  <p>
                    <span className="sr">{m.who === "me" ? "You: " : "Guruji: "}</span>
                    {m.text}
                  </p>
                  {m.ai && (
                    <span className="gu-ai">
                      <Sparkles aria-hidden="true" /> Written by AI, so it can be wrong
                    </span>
                  )}
                  {!!m.actions?.length && (
                    <div className="gu-acts">
                      {m.actions.map((a) =>
                        "to" in a ? (
                          <Link key={a.label} to={a.to} onClick={() => act(a)}>
                            {a.label} <ArrowRight aria-hidden="true" />
                          </Link>
                        ) : (
                          <button key={a.label} type="button" onClick={() => act(a)}>
                            {a.label} <ArrowRight aria-hidden="true" />
                          </button>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="gu-msg guru gu-dots" role="status">
                <Face size={32} mood="think" />
                <span className="gu-dot-box">
                  <span className="sr">Guruji is thinking</span>
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}
          </div>
          <div className="gu-strip">
            {more.map((q) => (
              <button key={q} type="button" onClick={() => void ask(q)}>
                {q}
              </button>
            ))}
            <div className="gu-tools">
              <button type="button" onClick={() => explainPage(facts, path)}>
                <LocateFixed aria-hidden="true" /> Explain this page
              </button>
              <button type="button" onClick={() => startTour(facts)}>
                <Footprints aria-hidden="true" /> Show me around
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="gu-home">
          {facts.today && (
            <section className={`gu-today${facts.today.done ? " done" : ""}`}>
              <div>
                <h3>{facts.today.done ? "Today’s task is done" : "Today’s task"}</h3>
                <p>
                  {facts.today.done
                    ? facts.missed
                      ? `Ten more minutes? You have ${facts.missed} ${facts.missed === 1 ? "mistake" : "mistakes"} to put right.`
                      : "Well played. Come back tomorrow, or ask me something."
                    : facts.today.text
                        .replace(/^Today is /, "")
                        .replace(/^./, (c) => c.toUpperCase())}
                </p>
              </div>
              {(!facts.today.done || facts.missed > 0) && (
                <Link
                  to={facts.today.done ? "/mistakes" : facts.today.to}
                  className="st-btn"
                  onClick={() => onPhone() && close()}
                >
                  {facts.today.done ? "Open mistakes" : facts.today.label}
                </Link>
              )}
            </section>
          )}
          <div className="gu-tools gu-tiles">
            <button type="button" onClick={() => explainPage(facts, path)}>
              <LocateFixed aria-hidden="true" />
              <span>
                <strong>Explain this page</strong>
                <span>What each part is for</span>
              </span>
            </button>
            <button type="button" onClick={() => startTour(facts)}>
              <Footprints aria-hidden="true" />
              <span>
                <strong>Show me around</strong>
                <span>The site in 2 minutes</span>
              </span>
            </button>
          </div>
          <section aria-labelledby="gu-try">
            <h3 id="gu-try">Or ask me</h3>
            <ul className="gu-chips">
              {suggestions(facts, path)
                // The task card above already answers this one.
                .filter((q) => !facts.today || !/today/.test(q))
                .map((q) => (
                  <li key={q}>
                    <button type="button" onClick={() => void ask(q)}>
                      {q} <ArrowRight aria-hidden="true" />
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        </div>
      )}

      <form
        className="gu-form"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          void ask(text);
        }}
      >
        <label htmlFor="gu-q" className="sr">
          Ask Guruji
        </label>
        <input
          id="gu-q"
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask anything about your prep"
          maxLength={300}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" aria-label="Send" disabled={!text.trim() || thinking}>
          <Send aria-hidden="true" />
        </button>
      </form>
    </dialog>
  );
}

/** Ask from the page itself: type, or tap a question that fits this student. The chat opens with the answer. */
export function AskGuru({ chips = 4 }: { chips?: number }) {
  const facts = useFacts();
  const { pathname } = useLocation();
  const ask = (q: string) => q.trim() && setGuru({ open: true, tip: null, pending: q });
  return (
    <div className="ask" data-guru="ask">
      <form
        className="ask-row"
        onSubmit={(e) => {
          e.preventDefault();
          const field = e.currentTarget.elements.namedItem("q") as HTMLInputElement;
          ask(field.value);
          field.value = "";
        }}
      >
        <Face size={38} />
        <input
          name="q"
          aria-label="Ask Guruji"
          placeholder="Ask Guruji anything"
          maxLength={300}
          autoComplete="off"
          enterKeyHint="send"
        />
        <button type="submit" className="ask-go" aria-label="Ask">
          <ArrowUp aria-hidden="true" />
        </button>
      </form>
      <div className="ask-chips">
        {suggestions(facts, pathname)
          .slice(0, chips)
          .map((q) => (
            <button key={q} type="button" onClick={() => ask(q)}>
              {q}
            </button>
          ))}
      </div>
    </div>
  );
}

/** The same card on other pages, with its own words. */
export function GuruBanner({ title, body, ask }: { title: string; body: string; ask?: boolean }) {
  const facts = useFacts();
  return (
    <aside className="gu-banner" aria-label="Guruji">
      <Face size={72} />
      <div className="st-tight">
        <h2>{title}</h2>
        <p className="st-small">{body}</p>
      </div>
      <div className="st-actions">
        <button
          type="button"
          className="st-btn"
          onClick={() => (ask ? setGuru({ open: true }) : startTour(facts))}
        >
          {ask ? "Ask a question" : "Show me around"}
        </button>
        {!ask && (
          <button type="button" className="st-link" onClick={() => setGuru({ open: true })}>
            Ask a question
          </button>
        )}
      </div>
    </aside>
  );
}
