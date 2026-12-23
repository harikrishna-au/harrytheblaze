import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import SEO from "@/components/SEO";
import AppShell from "@/app/AppShell";
import SampleNotice from "@/components/SampleNotice";
import BalloonSample from "@/components/samples/BalloonSample";
import MatrixSample from "@/components/samples/MatrixSample";
import MazeSample from "@/components/samples/MazeSample";
import content from "@/data/accentureGames.json";
import { track } from "@/lib/analytics";
import { suggestTarget } from "@/lib/intent";

// The text is in JSON because scripts/prerender-routes.mjs writes the same words into the static HTML.
interface GamePage {
  id: string;
  path: string;
  name: string;
  summary?: string;
  full?: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: Array<{ title: string; paragraphs?: string[]; list?: string[] }>;
  faq: Array<{ q: string; a: string }>;
}
const PAGES: GamePage[] = content.pages;
const HUB = PAGES[0];
const GAMES = PAGES.slice(1);
const SAMPLES: Record<string, () => JSX.Element> = {
  matrix: MatrixSample,
  balloon: BalloonSample,
  maze: MazeSample,
};

const AccentureGamesPage = ({ id }: { id: "hub" | "matrix" | "balloon" | "maze" }) => {
  const page = PAGES.find((p) => p.id === id) ?? HUB;
  const isHub = page === HUB;
  // The overview opens with the quickest game to understand.
  const game = isHub ? GAMES.find((g) => g.id === "balloon")! : page;
  const Sample = SAMPLES[game.id];
  const others = GAMES.filter((g) => g !== page);

  useEffect(() => suggestTarget("accenture"), []);

  return (
    <AppShell>
      <SEO title={`${page.title} | you’re selected`} description={page.description} />
      <div className="ws-page">
        <p className="ws-kicker">
          <Link to={isHub ? "/companies/accenture" : HUB.path} className="ws-link">
            {isHub ? "Accenture preparation" : HUB.name}
          </Link>
        </p>
        <h1 className="ws-h1">{page.h1}</h1>
        <p className="ws-sub">{page.intro}</p>

        <section className="ws-sec" aria-labelledby="play-title">
          <h2 id="play-title" className="ws-h2">
            {isHub ? `Try one now: ${game.name}` : "Play a free sample"}
          </h2>
          <div className="sn-grid mt-3">
            <SampleNotice kind="games" />
            <Sample key={game.id} />
          </div>
        </section>

        {isHub && <GameLinks title="The three games" games={GAMES} />}

        {page.sections.map((s) => (
          <section key={s.title} className="ws-sec">
            <h2 className="ws-h2">{s.title}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="ws-sub">
                {p}
              </p>
            ))}
            {s.list && (
              <ol className="ws-tips">
                {s.list.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
            )}
          </section>
        ))}

        <section className="ws-sec" aria-labelledby="more-title">
          <h2 id="more-title" className="ws-h2">
            Practise more levels
          </h2>
          <p className="ws-sub">
            Create a free account to play more levels with the timer on. Premium unlocks the rest.
          </p>
          <div className="ws-acts">
            <Link
              to={page.full ?? "/games?company=accenture"}
              className="ws-btn primary"
              onClick={() => track("sample_upgrade_click", { sample: `accenture_${page.id}` })}
            >
              {isHub ? "Open the full games" : `Open full ${page.name}`}{" "}
              <ArrowUpRight aria-hidden />
            </Link>
          </div>
        </section>

        <section className="ws-sec" aria-labelledby="faq-title">
          <h2 id="faq-title" className="ws-h2">
            Questions
          </h2>
          <dl className="ws-faq">
            {page.faq.map((f) => (
              <div key={f.q}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {!isHub && <GameLinks title="Other games to practise" games={others} />}
        <p className="ws-note">
          Independent practice, not affiliated with Accenture. Check the official notice for your
          drive.
        </p>
      </div>
    </AppShell>
  );
};

const GameLinks = ({ title, games }: { title: string; games: typeof GAMES }) => (
  <section className="ws-sec">
    <h2 className="ws-h2">{title}</h2>
    <ul className="ws-cards three">
      {games.map((g) => (
        <li key={g.id}>
          <Link to={g.path} className="ws-card">
            <h3>
              {g.name} <ArrowUpRight aria-hidden />
            </h3>
            <p className="ws-muted">{g.summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  </section>
);

export default AccentureGamesPage;
