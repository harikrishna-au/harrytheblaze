import { Link } from "react-router-dom";
import { useRef } from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { useSeAccess } from "@/hooks/useSeAccess";
import { SE_LIST_PRICE, SE_PRICE } from "@/lib/sePremium";
import { SHOW_LIST_PRICES } from "@/lib/promo";
import { COMPANIES } from "@/lib/companies";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SECTIONS } from "@/app/nav";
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
        <span className="font-['Inter'] text-[17px] font-bold leading-tight tracking-[-0.01em]">
          {item.label}
        </span>
        <ArrowUpRight
          className="h-5 w-5 flex-none transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
      <span className="mt-1.5 block text-[14px] leading-relaxed text-[var(--color-muted)]">
        {item.hint}
      </span>
      {item.tag && (
        <span className="mt-auto inline-flex w-fit items-center gap-1 pt-3 text-[12px] font-bold uppercase tracking-[0.1em] text-[var(--color-agni-text)]">
          {item.locked && <Lock className="h-3 w-3" aria-hidden />}
          {item.tag}
        </span>
      )}
    </>
  );
  const cls =
    "group flex h-full flex-col border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-5 text-left transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]";
  const id = item.to ? TOUR_ID[item.to] : undefined;
  return item.to ? (
    <Link id={id} to={item.to} className={cls}>
      {body}
    </Link>
  ) : (
    <button id={id} type="button" onClick={item.onClick} className={cls}>
      {body}
    </button>
  );
};

const Group = ({
  title,
  blurb,
  children,
}: {
  title: string;
  blurb: string;
  children: React.ReactNode;
}) => (
  <section
    data-reveal
    className="grid gap-5 border-t-2 border-[var(--color-ink)] pt-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10"
  >
    <div>
      <h2 className="font-display text-[1.75rem] font-normal uppercase leading-none">{title}</h2>
      <p className="mt-2 max-w-[28ch] text-[14px] leading-relaxed text-[var(--color-muted)]">
        {blurb}
      </p>
    </div>
    <div className="min-w-0">{children}</div>
  </section>
);

const Grid = ({ items }: { items: Item[] }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {items.map((it) => (
      <Tile key={it.label} item={it} />
    ))}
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
  useGsapReveal(page);
  const { access: hasSe, loading: seLoading } = useSeAccess();

  const tags: Record<string, string> = {
    "/everyday-india-coding": "50 problems · In-site IDE",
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
    onClick: () =>
      isPremium
        ? window.open(PREMIUM_RESOURCES_URL, "_blank", "noopener,noreferrer")
        : onSubscribe(),
  });

  const interview = fromNav("interview").filter((i) => i.to !== "/connect"); // ConnectFeature below covers it
  interview.push({
    to: "/placed-guru",
    label: "Share your experience",
    hint: "Recently placed? Tell others what you were asked.",
    tag: "For seniors",
  });

  const learn = fromNav("learn");
  learn.push(
    {
      to: "/blog/write",
      label: "Write a blog",
      hint: "Share an interview experience or a prep strategy.",
    },
    { to: "/blog/my", label: "My blogs", hint: "Posts you have submitted and their status." },
  );

  return (
    <div ref={page} className="mx-auto w-full max-w-[1240px] px-1 py-6 sm:px-6 sm:py-8">
      <header className="mb-10">
        <p
          data-intro
          className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]"
        >
          All tools
        </p>
        <h1
          data-intro
          className="mt-2 font-display text-[clamp(2.25rem,4.6vw,3.5rem)] font-normal uppercase leading-none"
        >
          Everything in <em>one place</em>
        </h1>
        <p
          data-intro
          className="mt-3 max-w-[56ch] text-[17px] leading-snug text-[var(--color-muted)]"
        >
          Practice, company playbooks, interviews and reading, grouped by what you are trying to do.
          Start with Today, or pick a tool.
        </p>
      </header>

      <div className="flex flex-col gap-12">
        <Group
          title="Start here"
          blurb="Your daily problem and a route for where you are right now."
        >
          <Grid items={fromNav("start")} />
        </Group>

        <Group
          title="Practice"
          blurb="Coding problems, timed games, speaking rounds and full mocks."
        >
          <Link
            to="/everyday-india-coding"
            className="group mb-4 grid items-center gap-4 border-2 border-[var(--color-ink)] bg-[var(--color-accent)] p-5 text-[var(--color-ink)] transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] sm:grid-cols-[1fr_auto]"
          >
            <span className="min-w-0">
              <span className="inline-block bg-[var(--color-ink)] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--color-paper)]">
                Featured · Built-in IDE
              </span>
              <span className="mt-2 block font-['Inter'] text-[22px] font-extrabold leading-tight tracking-[-0.02em]">
                Everyday India Coding 50
              </span>
              <span className="mt-1.5 block max-w-[60ch] text-[15px] leading-snug">
                50 relatable Indian real-world challenges. Write code, run visible examples, and
                submit all test cases directly inside our editor — no external tab needed.
              </span>
            </span>
            <span className="inline-flex w-fit items-center gap-1.5 bg-[var(--color-ink)] px-4 py-2 text-sm font-semibold text-[var(--color-paper)]">
              Open 50 challenges <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
          </Link>
          <Grid
            items={fromNav("practice").filter((item) => item.to !== "/everyday-india-coding")}
          />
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
              <span className="mt-2 block font-['Inter'] text-[22px] font-extrabold leading-tight tracking-[-0.02em]">
                Infosys System Engineer playbook
              </span>
              <span className="mt-1.5 block max-w-[60ch] text-[15px] leading-snug">
                Eligibility, hiring stages, test topics and interview questions, 30 formula cards,
                86 solved questions and a 54-question online mock.
              </span>
            </span>
            <span className="flex flex-col items-start gap-2 sm:items-end">
              {!(!seLoading && hasSe) && (
                <span className="font-['Inter'] text-[26px] font-extrabold leading-none">
                  ₹{SE_PRICE}
                  {SHOW_LIST_PRICES && (
                    <span className="ml-2 text-sm font-medium line-through opacity-70">
                      ₹{SE_LIST_PRICE}
                    </span>
                  )}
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
              {
                to: "/infosys-sp-dse",
                label: "Infosys SP and DSE",
                hint: "Eligibility, stages and prep for the specialist programmer routes.",
                tag: "Infosys",
              },
              {
                to: "/hackwithinfy",
                label: "HackWithInfy hub",
                hint: "Syllabus by role, previous-year questions, tips and resources.",
                tag: "Infosys",
              },
            ]}
          />
        </Group>

        <Group
          title="Prepare for a company"
          blurb="Know the process, plan the days, get your resume and openings ready."
        >
          <Grid items={prepare} />
        </Group>

        <Group title="Interview" blurb="Practise out loud, then talk to someone who has done it.">
          <Grid items={interview} />
          <div className="mt-6">
            <ConnectFeature />
          </div>
        </Group>

        <Group
          title="Learn and community"
          blurb="Read how others prepared, and add your own story."
        >
          <Grid items={learn} />
        </Group>

        <Group title="More" blurb="Spread the word, and who we are.">
          <Grid
            items={[
              {
                to: "/share",
                label: "Share with friends",
                hint: "Invite a friend and see what you both get.",
              },
              { to: "/about", label: "About us", hint: "Who runs you’re selected and why." },
            ]}
          />
        </Group>
      </div>
    </div>
  );
};
