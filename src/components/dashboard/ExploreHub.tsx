import { Link } from "react-router-dom";
import { useRef } from "react";
import { ArrowUpRight, Lock, ArrowRight, CalendarDays, Flame, CheckCircle2, Gamepad2, Code2, Mic, Users } from "lucide-react";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { useSeAccess } from "@/hooks/useSeAccess";
import { SE_LIST_PRICE, SE_PRICE } from "@/lib/sePremium";
import { SHOW_LIST_PRICES } from "@/lib/promo";
import { COMPANIES } from "@/lib/companies";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SECTIONS } from "@/app/nav";
import { usePractice } from "@/app/practice";
import { ConnectFeature } from "./ConnectFeature";

const PREMIUM_RESOURCES_URL =
  "https://drive.google.com/drive/folders/1wepyyapyvzyUR9T26CZJjQE-fGesd3A3?usp=sharing";

interface Item {
  to?: string;
  onClick?: () => void;
  label: string;
  hint: string;
  tag?: string;
  locked?: boolean;
}

// The product tour spotlights these ids, so keep them on the same tools.
const TOUR_ID: Record<string, string> = {
  "/games": "onboarding-tr-group",
  "/game/communication-patterns": "onboarding-comm-card",
  "/ai-interview": "onboarding-ai-card",
  "/coding-questions": "onboarding-infosys-card",
  "/forge": "onboarding-premium-card",
  "/radar": "onboarding-radar-card",
};

const Tile = ({ item }: { item: Item }) => {
  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className="font-['Inter'] text-[17px] font-bold leading-tight tracking-[-0.01em]">{item.label}</span>
        <ArrowUpRight className="h-5 w-5 flex-none transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
      </span>
      <span className="mt-1.5 block text-[14px] leading-relaxed text-[var(--color-muted)]">{item.hint}</span>
      {item.tag && (
        <span className="mt-auto inline-flex w-fit items-center gap-1 pt-3 text-[12px] font-bold uppercase tracking-[0.1em] text-[var(--color-agni-text)]">
          {item.locked && <Lock className="h-3 w-3" aria-hidden />}
          {item.tag}
        </span>
      )}
    </>
  );
  const cls =
    "group flex h-full min-w-0 flex-col border border-[var(--color-rule)] bg-[var(--color-paper-3)] p-4 sm:p-5 text-left transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]";
  const id = item.to ? TOUR_ID[item.to] : undefined;
  return item.to ? (
    <Link id={id} to={item.to} className={cls}>{body}</Link>
  ) : (
    <button id={id} type="button" onClick={item.onClick} className={cls}>{body}</button>
  );
};

const Group = ({ title, blurb, children }: { title: string; blurb: string; children: React.ReactNode }) => (
  <section data-reveal className="grid gap-4 border-t border-[var(--color-rule)] pt-6">
    <div>
      <h2 className="font-display text-[1.75rem] font-normal uppercase leading-none">{title}</h2>
      <p className="mt-2 max-w-[65ch] text-[14px] leading-relaxed text-[var(--color-muted)]">{blurb}</p>
    </div>
    <div className="min-w-0">{children}</div>
  </section>
);

const Grid = ({ items }: { items: Item[] }) => (
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {items.map((it) => <Tile key={it.label} item={it} />)}
  </div>
);

interface Props {
  isPremium: boolean;
  onSubscribe: () => void;
}

/**
 * Everything on one page, grouped the way the sidebar is. The core groups are built from the same list as the sidebar and
 * search (app/nav.ts), so a tool added there shows up here too. The extras below are pages the sidebar does not list.
 */
export const ExploreHub = ({ isPremium, onSubscribe }: Props) => {
  const page = useRef<HTMLDivElement>(null);
  const { streak, dates, practisedToday } = usePractice();
  useGsapReveal(page);
  const { access: hasSe, loading: seLoading } = useSeAccess();

  const tags: Record<string, string> = {
    "/coding-questions": isPremium ? `All ${TOTAL_PROBLEMS} unlocked` : `${FREE_COUNT} free`,
    "/games": "12 games",
    "/companies": `${COMPANIES.length} companies`,
    "/forge": "Free",
  };
  const fromNav = (id: string): Item[] =>
    (SECTIONS.find((s) => s.id === id)?.items ?? [])
      .filter((d) => d.to !== "/dashboard")
      .map((d) => ({ to: d.to, label: d.label, hint: d.hint, tag: tags[d.to] }));

  const prepare = fromNav("prepare");
  prepare.push({
    label: "Study resources",
    hint: "Prep material and guides for MNC hiring rounds.",
    tag: "Premium",
    locked: !isPremium,
    onClick: () => (isPremium ? window.open(PREMIUM_RESOURCES_URL, "_blank", "noopener,noreferrer") : onSubscribe()),
  });

  const interview = fromNav("interview").filter((i) => i.to !== "/connect"); // ConnectFeature below covers it
  interview.push({ to: "/placed-guru", label: "Share your experience", hint: "Recently placed? Tell others what you were asked.", tag: "For seniors" });

  const learn = fromNav("learn");
  learn.push(
    { to: "/blog/write", label: "Write a blog", hint: "Share an interview experience or a prep strategy." },
    { to: "/blog/my", label: "My blogs", hint: "Posts you have submitted and their status." },
  );

  return (
    <div ref={page} className="mx-auto w-full max-w-[1240px] px-1 py-6 sm:px-6 sm:py-8">
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]">Student dashboard</p>
        <h1 className="mt-2 font-display text-[clamp(2rem,4vw,3.25rem)] leading-none">Your next <em>move</em></h1>
        <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--color-muted)]">Build a daily practice habit, prepare for your next assessment and get help from a recently placed senior.</p>
      </header>
      <div className="mb-8 grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col justify-between gap-5 border border-[var(--color-ink)] bg-[var(--color-ink)] p-5 text-[var(--color-paper)] sm:p-7" aria-labelledby="dashboard-next">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"><CalendarDays size={16} aria-hidden /> Daily practice</p>
            <h2 id="dashboard-next" className="mt-4 text-3xl leading-tight">{practisedToday ? "Keep the momentum" : "Make today count"}</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed opacity-90">Open your daily problem, practice plan and activity register.</p>
          </div>
          <Link to="/today" className="inline-flex min-h-11 w-fit items-center gap-2 bg-[var(--color-paper)] px-4 py-3 text-sm font-bold text-[var(--color-ink)]">Open Today <ArrowRight size={16} aria-hidden /></Link>
        </section>
        <section className="min-w-0 border border-[var(--color-rule)] bg-[var(--color-paper-3)] p-5" aria-label="Practice activity on this device">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-muted)]">Your activity · this device</p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div><Flame size={20} aria-hidden /><p className="mt-2 text-3xl font-bold tabular-nums">{streak}</p><p className="text-sm text-[var(--color-muted)]">Day streak</p></div>
            <div><CheckCircle2 size={20} aria-hidden /><p className="mt-2 text-3xl font-bold tabular-nums">{dates.length}</p><p className="text-sm text-[var(--color-muted)]">Active days</p></div>
          </div>
          <p className="mt-4 border-t border-[var(--color-rule)] pt-3 text-sm">{practisedToday ? "Practice recorded today." : "No practice recorded today yet."}</p>
          <Link to="/path" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold underline underline-offset-4">View your path <ArrowRight size={14} aria-hidden /></Link>
        </section>
      </div>
      <section className="mb-10" aria-labelledby="quick-practice">
        <h2 id="quick-practice" className="mb-3 text-xl">Quick access</h2>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {[
            { to: "/games", label: "Cognitive games", icon: Gamepad2 },
            { to: "/coding-questions", label: "Coding problems", icon: Code2 },
            { to: "/game/communication-patterns", label: "Communication", icon: Mic },
            { to: "/connect", label: "Connect 1:1", icon: Users },
          ].map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} className="group flex min-w-0 flex-col gap-3 border border-[var(--color-rule)] bg-[var(--color-paper-3)] p-4 hover:border-[var(--color-ink)]">
              <span className="flex items-center justify-between"><Icon size={22} aria-hidden /><ArrowUpRight size={16} aria-hidden /></span>
              <span className="break-words text-sm font-semibold">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-9">
        <Group title="Start here" blurb="Your daily problem and a route for where you are right now.">
          <Grid items={fromNav("start")} />
        </Group>

        <Group title="Practice" blurb="Coding problems, timed games, speaking rounds and full mocks.">
          <Grid items={fromNav("practice")} />
        </Group>

        <Group title="Company playbooks" blurb="Deep material for the companies we cover most.">
          <Link
            id="se-playbook-card"
            to="/infosys-se"
            className="group mb-4 grid items-center gap-4 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] p-5 text-[var(--color-ink)] transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] sm:grid-cols-[1fr_auto]"
          >
            <span className="min-w-0">
              <span className="inline-block bg-[var(--color-ink)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-paper)]">
                {!seLoading && hasSe ? "You have this" : "Infosys"}
              </span>
              <span className="mt-2 block font-['Inter'] text-[22px] font-extrabold leading-tight tracking-[-0.02em]">Infosys System Engineer playbook</span>
              <span className="mt-1.5 block max-w-[60ch] text-[15px] leading-snug">
                Eligibility, hiring stages, test topics and interview questions, 30 formula cards, 86 solved questions and a 54-question online mock.
              </span>
            </span>
            <span className="flex flex-col items-start gap-2 sm:items-end">
              {!(!seLoading && hasSe) && (
                <span className="font-['Inter'] text-[26px] font-extrabold leading-none">
                  ₹{SE_PRICE}
                  {SHOW_LIST_PRICES && <span className="ml-2 text-sm font-medium line-through opacity-70">₹{SE_LIST_PRICE}</span>}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-[var(--color-paper)]">
                {!seLoading && hasSe ? "Open playbook" : "See what's inside"}
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </span>
            </span>
          </Link>
          <Grid
            items={[
              { to: "/infosys-sp-dse", label: "Infosys SP and DSE", hint: "Eligibility, stages and prep for the specialist programmer routes.", tag: "Infosys" },
              { to: "/hackwithinfy", label: "HackWithInfy hub", hint: "Syllabus by role, previous-year questions, tips and resources.", tag: "Infosys" },
            ]}
          />
        </Group>

        <Group title="Prepare for a company" blurb="Know the process, plan the days, get your resume and openings ready.">
          <Grid items={prepare} />
        </Group>

        <Group title="Interview" blurb="Practise out loud, then talk to someone who has done it.">
          <Grid items={interview} />
          <div className="mt-6"><ConnectFeature /></div>
        </Group>

        <Group title="Learn and community" blurb="Read how others prepared, and add your own story.">
          <Grid items={learn} />
        </Group>

        <Group title="More" blurb="Spread the word, and who we are.">
          <Grid
            items={[
              { to: "/share", label: "Share with friends", hint: "Invite a friend and see what you both get." },
              { to: "/about", label: "About us", hint: "Who runs you’re selected and why." },
            ]}
          />
        </Group>
      </div>
    </div>
  );
};
