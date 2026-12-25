import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, Check, MessageSquareText, Sparkles, TrendingUp } from "lucide-react";
import { SceneArt } from "../Art";
import { GuruBanner } from "../guru/Guru";
import { useStudy } from "../store";
import { useStages, type Stage, type Tool } from "../tools";
import { Page, PageHeader } from "../ui";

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
