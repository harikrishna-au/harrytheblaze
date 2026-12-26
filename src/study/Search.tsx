import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import {
  BookOpen,
  Building2,
  CalendarDays,
  Code2,
  Home,
  ListChecks,
  LogIn,
  NotebookPen,
  Search as SearchIcon,
  Target,
  Ticket,
  TrendingUp,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { ALL } from "@/app/nav";
import { COMPANIES, SKILL_IDS, SKILLS } from "@/lib/companies";
import { readTarget } from "@/lib/targetCompany";
import { CODING_TOPICS, FREE_IDS, type Difficulty } from "@/pages/coding-questions/data";
import { SHORT_LABEL } from "./data";
import { opensCoding, useStudy } from "./store";
import { CompanyTile, SkillTile } from "./ui";
import "./shell.css";

export interface SearchDialogHandle {
  open: () => void;
}

interface PageEntry {
  to: string;
  label: string;
  sub: string;
  keywords: string[];
  icon: LucideIcon;
}

interface CodingEntry {
  id: string;
  title: string;
  topicTitle: string;
  difficulty: Difficulty;
  isFree: boolean;
}

/** Listed by hand below, or replaced by the study flow. */
const OWN_PAGES = new Set([
  "/today",
  "/dashboard",
  "/companies",
  "/plan",
  "/coding-questions",
  "/profile",
]);
const MAX_CODING_RESULTS = 8;

const ALL_CODING: CodingEntry[] = CODING_TOPICS.flatMap((topic) =>
  topic.problems.map((problem) => ({
    id: problem.id,
    title: problem.title,
    topicTitle: topic.title,
    difficulty: problem.difficulty,
    isFree: FREE_IDS.has(problem.id),
  })),
);

/** Every typed word must start a word in the title or keywords. Title matches rank first. */
function matchScore(title: string, search: string, keywords: string[] = []): number {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const t = ` ${title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")}`;
  const all = `${t} ${keywords
    .join(" ")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")}`;
  const has = (text: string) =>
    words.every((w) => text.includes(` ${w.replace(/[^\p{L}\p{N}]+/gu, " ").trim()}`));
  if (has(t)) return t.startsWith(` ${words[0]}`) ? 1 : 0.8;
  return has(all) ? 0.4 : 0;
}

/** cmdk values carry a unique "kind:id::" prefix, dropped before matching. */
const searchFilter = (value: string, search: string, keywords?: string[]) =>
  matchScore(value.slice(value.indexOf("::") + 2), search, keywords);

/** Global search modal on nav screens: native <dialog> holding cmdk Command parts. */
export const SearchDialog = forwardRef<SearchDialogHandle>(function SearchDialog(_, ref) {
  const navigate = useNavigate();
  const location = useLocation();
  const state = useStudy();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const signedIn = Boolean(state.user);
  const hasPass = Boolean(state.pass);
  const allCoding = opensCoding(state);
  const activeCompanyId = state.company ?? readTarget()?.id ?? null;

  const openDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    if (document.querySelector("dialog:modal")) return;
    setQuery("");
    setOpen(true);
    dialog.showModal();
  }, []);

  const closeDialog = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  useImperativeHandle(ref, () => ({ open: openDialog }), [openDialog]);

  // Ctrl+K / Cmd+K opens search on nav screens only, and ignores the shortcut when another dialog is open.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        const activeDialog = document.querySelector("dialog:modal");
        if (activeDialog) {
          if (activeDialog === dialogRef.current) e.preventDefault();
          return;
        }
        e.preventDefault();
        openDialog();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openDialog]);

  // Focus the search field before first paint when opened.
  useLayoutEffect(() => {
    if (open) {
      inputRef.current?.focus();
    }
  }, [open]);

  // Close if the user navigates with browser Back/Forward while open.
  useEffect(() => {
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
  }, [location.key]);

  const select = (to: string) => {
    dialogRef.current?.close();
    navigate(to);
  };

  const pages = useMemo<PageEntry[]>(() => {
    const playbook: PageEntry = {
      to: "/playbook",
      label: "Infosys SE Playbook",
      sub: "PDF guide and timed mock for System Engineer",
      keywords: ["infosys", "guide", "pdf", "material", "materials", "mock", "system", "engineer"],
      icon: BookOpen,
    };
    const tools: PageEntry[] = ALL.filter((d) => !OWN_PAGES.has(d.to)).map((d) => ({
      to: d.to,
      label: d.label,
      sub: d.hint,
      keywords: (d.words ?? "").split(" "),
      icon: d.icon,
    }));
    if (signedIn) {
      const list: PageEntry[] = [
        {
          to: "/today",
          label: "Home",
          sub: "Drive countdown and today’s task",
          keywords: ["today", "countdown", "dashboard"],
          icon: Home,
        },
        {
          to: "/practice",
          label: "Practice",
          sub: "All six placement skills",
          keywords: ["skills", "sets", "questions"],
          icon: ListChecks,
        },
        {
          to: "/plan",
          label: "Plan",
          sub: "Day-by-day study schedule",
          keywords: ["schedule", "timeline", "calendar", "daily"],
          icon: CalendarDays,
        },
        {
          to: "/progress",
          label: "Progress",
          sub: "Scores, streak and milestones",
          keywords: ["stats", "readiness", "streak", "scores", "milestones"],
          icon: TrendingUp,
        },
        {
          to: "/mistakes",
          label: "Mistakes notebook",
          sub: "Redo the questions you got wrong",
          keywords: ["wrong", "revise", "review", "notebook"],
          icon: NotebookPen,
        },
        {
          to: "/companies",
          label: "Companies",
          sub: "Reported rounds and tips by company",
          keywords: ["drives", "rounds", "hiring"],
          icon: Building2,
        },
        {
          to: "/coding-questions",
          label: "Coding questions",
          sub: "Topic-wise coding practice sheet",
          keywords: ["coding", "sheet", "dsa", "problems", "topics"],
          icon: Code2,
        },
        {
          to: "/check",
          label: "Readiness check",
          sub: "5-minute check across rounds",
          keywords: ["diagnostic", "assessment", "5-minute", "test"],
          icon: Target,
        },
      ];
      if (!hasPass) {
        list.push({
          to: "/pass",
          label: "Get a pass",
          sub: "Drive Pass and Season Pass",
          keywords: ["upgrade", "pricing", "drive pass", "season pass"],
          icon: Ticket,
        });
      }
      list.push({
        to: "/profile",
        label: "Profile",
        sub: "Company, test date, pass and account",
        keywords: ["account", "settings"],
        icon: User,
      });
      return [...list, playbook, ...tools];
    }

    return [
      {
        to: "/",
        label: "Home",
        sub: "Overview and getting started",
        keywords: ["landing", "start"],
        icon: Home,
      },
      {
        to: "/check",
        label: "Readiness check",
        sub: "Free 5-minute check, no sign-in needed",
        keywords: ["plan", "practice", "diagnostic", "5-minute", "test"],
        icon: Target,
      },
      {
        to: "/companies",
        label: "Companies",
        sub: "Reported rounds and tips by company",
        keywords: ["drives", "rounds", "hiring"],
        icon: Building2,
      },
      {
        to: "/coding-questions",
        label: "Coding questions",
        sub: "Topic-wise coding practice sheet",
        keywords: ["coding", "sheet", "dsa", "problems", "topics"],
        icon: Code2,
      },
      {
        to: "/pass",
        label: "Get a pass",
        sub: "Drive Pass and Season Pass",
        keywords: ["upgrade", "pricing", "drive pass", "season pass"],
        icon: Ticket,
      },
      {
        to: "/login",
        label: "Sign in",
        sub: "Continue with your account",
        keywords: ["login", "account", "sign up"],
        icon: LogIn,
      },
      playbook,
      ...tools,
    ];
  }, [signedIn, hasPass]);

  const companies = useMemo(
    () =>
      [...COMPANIES].sort(
        (a, b) => Number(b.id === activeCompanyId) - Number(a.id === activeCompanyId),
      ),
    [activeCompanyId],
  );

  const trimmedQuery = query.trim();

  const matchingCoding = useMemo(() => {
    if (trimmedQuery.length < 2) return [];
    const scored: Array<{ entry: CodingEntry; score: number; order: number }> = [];
    for (let i = 0; i < ALL_CODING.length; i++) {
      const entry = ALL_CODING[i];
      const score = matchScore(entry.title, trimmedQuery, [entry.topicTitle, entry.difficulty]);
      if (score > 0) {
        scored.push({ entry, score, order: i });
      }
    }
    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aOpen = allCoding || a.entry.isFree ? 1 : 0;
      const bOpen = allCoding || b.entry.isFree ? 1 : 0;
      if (bOpen !== aOpen) return bOpen - aOpen;
      return a.order - b.order;
    });
    return scored.slice(0, MAX_CODING_RESULTS).map((x) => x.entry);
  }, [trimmedQuery, allCoding]);

  return (
    <dialog
      ref={dialogRef}
      className="st-dialog st-search-dialog"
      aria-labelledby="st-search-title"
      onClose={() => {
        setOpen(false);
        setQuery("");
      }}
    >
      <div className="st-search-head">
        <h1 id="st-search-title">Search</h1>
        <button type="button" className="st-search-close" onClick={closeDialog}>
          <X aria-hidden="true" />
          <span>Close</span>
        </button>
      </div>

      {open && (
        <Command
          className="st-search-root"
          label="Search pages, skills, companies and coding questions"
          filter={searchFilter}
          loop
        >
          <div className="st-search-field">
            <SearchIcon aria-hidden="true" />
            <Command.Input
              ref={inputRef}
              className="st-search-input"
              value={query}
              onValueChange={setQuery}
              placeholder="Search pages, skills, companies, coding…"
              autoFocus
            />
          </div>

          <Command.List className="st-search-list" label="Search results">
            <Command.Empty className="st-search-empty">
              <p>Nothing matched “{trimmedQuery}”.</p>
              <p className="st-small">
                Try a company like Accenture or Infosys, or a topic like Arrays or Binary Search.
              </p>
            </Command.Empty>

            <Command.Group heading="Pages" className="st-search-group">
              {pages.map((page) => {
                const Icon = page.icon;
                return (
                  <Command.Item
                    key={page.to}
                    value={`page:${page.to}::${page.label}`}
                    keywords={page.keywords}
                    className="st-search-item"
                    onSelect={() => select(page.to)}
                  >
                    <span className="st-search-icon" aria-hidden="true">
                      <Icon />
                    </span>
                    <span className="st-search-item-main">
                      <span className="st-search-item-title">{page.label}</span>
                      <span className="st-search-item-sub">{page.sub}</span>
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group heading="Skills" className="st-search-group">
              {SKILL_IDS.map((id) => {
                const skill = SKILLS[id];
                const score = state.scores[id];
                const to = signedIn ? `/practice/${id}` : "/check";
                return (
                  <Command.Item
                    key={id}
                    value={`skill:${id}::${skill.label}`}
                    keywords={[SHORT_LABEL[id], skill.prompt]}
                    className="st-search-item"
                    onSelect={() => select(to)}
                  >
                    <SkillTile skill={id} size="sm" />
                    <span className="st-search-item-main">
                      <span className="st-search-item-title">{skill.label}</span>
                      <span className="st-search-item-sub">{skill.prompt}</span>
                    </span>
                    <span className="st-search-item-end">
                      {signedIn
                        ? score
                          ? `${score.right} / ${score.total}`
                          : "Practice"
                        : "5-min check"}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Group heading="Companies" className="st-search-group">
              {companies.map((company) => {
                const isTarget = company.id === activeCompanyId;
                return (
                  <Command.Item
                    key={company.id}
                    value={`company:${company.id}::${company.name}`}
                    keywords={[...company.roles, ...company.rounds.map((r) => r.name)]}
                    className="st-search-item"
                    onSelect={() => select(`/companies/${company.id}`)}
                  >
                    <CompanyTile name={company.name} id={company.id} size="sm" active={isTarget} />
                    <span className="st-search-item-main">
                      <span className="st-search-item-title">{company.name}</span>
                      <span className="st-search-item-sub">
                        {company.rounds.length} reported rounds
                      </span>
                    </span>
                    {isTarget && <span className="st-search-item-end">Your target</span>}
                  </Command.Item>
                );
              })}
            </Command.Group>

            {matchingCoding.length > 0 && (
              <Command.Group heading="Coding questions" className="st-search-group">
                {matchingCoding.map((item) => {
                  const needsPass = !allCoding && !item.isFree;
                  return (
                    <Command.Item
                      key={item.id}
                      value={`coding:${item.id}::${item.title}`}
                      keywords={[item.topicTitle, item.difficulty]}
                      className="st-search-item"
                      onSelect={() =>
                        select(`/coding-questions?q=${encodeURIComponent(item.title)}`)
                      }
                    >
                      <SkillTile skill="coding" size="sm" />
                      <span className="st-search-item-main">
                        <span className="st-search-item-title">{item.title}</span>
                        <span className="st-search-item-sub">
                          {item.topicTitle} · {item.difficulty}
                        </span>
                      </span>
                      {needsPass && (
                        <span className="st-search-item-end st-search-pass">With a pass</span>
                      )}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}
          </Command.List>

          <div className="st-search-foot" aria-hidden="true">
            <span>↑↓ to move · Enter to open · Esc to close</span>
            {trimmedQuery.length < 2 && <span>Type 2+ letters for coding questions</span>}
          </div>
        </Command>
      )}
    </dialog>
  );
});
