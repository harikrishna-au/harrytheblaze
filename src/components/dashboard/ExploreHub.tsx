import { Link } from "react-router-dom";
import { useRef } from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import { useUser } from "@clerk/clerk-react";
import { useGsapReveal } from "@/hooks/useGsapReveal";
import { useSeAccess } from "@/hooks/useSeAccess";
import { SE_LIST_PRICE, SE_PRICE } from "@/lib/sePremium";
import { SHOW_LIST_PRICES } from "@/lib/promo";
import { COMPANIES } from "@/lib/companies";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { ALL } from "@/app/nav";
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
        <span className="font-['Inter'] text-[15px] font-bold leading-tight tracking-[-0.01em] sm:text-[17px]">
          {item.label}
        </span>
        <ArrowUpRight
          className="h-4 w-4 flex-none transition-transform sm:h-5 sm:w-5 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
      <span className="mt-1.5 hidden text-[14px] leading-snug text-[var(--color-muted)] sm:line-clamp-2">
        {item.hint}
      </span>
      {item.tag && (
        <span className="mt-auto inline-flex w-fit items-center gap-1 pt-2 text-[11px] font-bold uppercase tracking-[0.1em] sm:pt-3 sm:text-[12px] text-[var(--color-agni-text)]">
          {item.locked && <Lock className="h-3 w-3" aria-hidden />}
          {item.tag}
        </span>
      )}
    </>
  );
  const cls =
    "group flex h-full min-h-[76px] flex-col border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] p-3 text-left sm:p-4 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--color-ink)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]";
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
    className="grid gap-3 border-t-2 border-[var(--color-ink)] pt-4 sm:gap-4 sm:pt-5"
  >
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <h2 className="font-display text-[1.375rem] font-normal sm:text-[1.625rem] uppercase leading-none">
        {title}
      </h2>
      <p className="hidden text-[14px] leading-snug text-[var(--color-muted)] sm:block">{blurb}</p>
    </div>
    <div className="min-w-0">{children}</div>
  </section>
);

const Grid = ({ items }: { items: Item[] }) => (
  <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-4">
    {items.map((it) => (
      <Tile key={it.label} item={it} />
    ))}
  </div>
);

interface Props {
  isPremium: boolean;
  /** Still checking the account: hold access badges back rather than flash "50 free" at paying users. */
  accessLoading?: boolean;
  onSubscribe: () => void;
}

/**
 * Everything on one page, grouped the way the sidebar is. The core groups are built from the same list as the sidebar and
 * search (app/nav.ts), so a tool added there shows up here too. The extras below are pages the sidebar does not list.
 */
export const ExploreHub = ({ isPremium, accessLoading = false, onSubscribe }: Props) => {
  const page = useRef<HTMLDivElement>(null);
  useGsapReveal(page);
  const { access: hasSe, loading: seLoading } = useSeAccess();
  const { user } = useUser();
  const firstName = user?.firstName?.trim();

  const tags: Record<string, string> = {
    "/everyday-india-coding": "50 problems · In-site IDE",
    "/coding-questions": accessLoading
      ? `${TOTAL_PROBLEMS} problems`
      : isPremium
        ? `All ${TOTAL_PROBLEMS} unlocked`
        : `${FREE_COUNT} free`,
    "/games": "15 games",
    "/companies": `${COMPANIES.length} companies`,
    "/forge": accessLoading || isPremium ? "PDF · LaTeX" : "Premium",
  };
  const fromNav = (...paths: string[]): Item[] =>
    ALL.filter((d) => paths.includes(d.to)).map((d) => ({
      to: d.to,
      label: d.label,
      hint: d.hint,
      tag: tags[d.to],
    }));

  const prepare = fromNav("/companies", "/plan", "/coaches", "/forge", "/hiring", "/radar");
  prepare.push({
    label: "Study resources",
    hint: "Prep material and guides for MNC hiring rounds.",
    tag: "Premium",
    locked: !accessLoading && !isPremium,
    onClick: () =>
      isPremium
        ? window.open(PREMIUM_RESOURCES_URL, "_blank", "noopener,noreferrer")
        : onSubscribe(),
  });

  const interview = fromNav("/ai-interview"); // ConnectFeature below covers /connect
  interview.push({
    to: "/placed-guru",
    label: "Share your experience",
    hint: "Recently placed? Tell others what you were asked.",
    tag: "For seniors",
  });

  const learn = fromNav("/blog");
  learn.push(
    {
      to: "/blog/write",
      label: "Write a blog",
      hint: "Share an interview experience or a prep strategy.",
    },
    { to: "/blog/my", label: "My blogs", hint: "Posts you have submitted and their status." },
  );

  return (
    <div ref={page} className="mx-auto w-full max-w-[1240px] px-1 py-4 sm:px-6 sm:py-6">
      <header className="mb-6 sm:mb-8">
        <p
          data-intro
          className="text-[13px] font-bold uppercase tracking-[0.14em] text-[var(--color-agni-text)]"
        >
          {firstName ? `Hi ${firstName}` : "All tools"}
        </p>
        <h1
          data-intro
          className="mt-1 font-display text-[clamp(1.875rem,4vw,2.75rem)] sm:mt-2 font-normal uppercase leading-none"
        >
          Everything in <em>one place</em>
        </h1>
        <p
          data-intro
          className="mt-3 hidden max-w-[56ch] text-[17px] leading-snug text-[var(--color-muted)] sm:block"
        >
          Not sure where to start? Open{" "}
          <Link
            to="/today"
            className="font-semibold text-[var(--color-ink)] underline underline-offset-4"
          >
            Today
          </Link>{" "}
          for your plan, or pick a tool below.
        </p>
      </header>

      <div className="flex flex-col gap-7 sm:gap-9">
        <Group
          title="Start here"
          blurb="Your daily problem and a route for where you are right now."
        >
          <Grid items={fromNav("/today", "/path", "/profile")} />
        </Group>

        <Group
          title="Practice"
          blurb="Coding problems, timed games, speaking rounds and full mocks."
        >
          <Grid
            items={fromNav(
              "/everyday-india-coding",
              "/coding-questions",
              "/arena",
              "/games",
              "/game/communication-patterns",
              "/infosys-se/mock",
            )}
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
