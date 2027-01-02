import { search } from "@/app/nav";
import { COMPANIES, SKILLS, type SkillId } from "@/lib/companies";
import { SE_PRICE } from "@/lib/sePremium";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SHORT_LABEL } from "../data";
import { FREE_SET_COUNT, HABITS, SET_COUNT } from "../sets";

/**
 * What Guruji can answer by himself, from the student's own plan and what is on this site. Plain code, so it
 * is instant, free and right. Only a question none of these rules fit goes to the AI (see agent-guru).
 */
export interface GuruFacts {
  name: string | null;
  signedIn: boolean;
  /** The two setup questions are answered. */
  ready: boolean;
  company: { id: string; name: string } | null;
  /** Null without a drive date. */
  daysLeft: number | null;
  readiness: number | null;
  weakest: SkillId | null;
  today: { text: string; to: string; label: string; done: boolean } | null;
  streak: number;
  missed: number;
  pass: { name: string; daysLeft: number | null } | null;
  /** An Infy Pass opens Infosys preparation only. */
  infy?: { daysLeft: number } | null;
  prices: { drive: number; driveDays: number; season: number; seasonDays: number };
}

/** A button under an answer: a page, or something Guruji does himself. */
export type GuruAction =
  { label: string; to: string } | { label: string; run: "tour" | "page" | "support" };

export interface GuruAnswer {
  text: string;
  actions: GuruAction[];
  /** False when no rule fitted and this is only the closest guess. */
  sure: boolean;
}

/** Pages the AI may point to. The ids are repeated in supabase/functions/_shared/agent-guru.ts. */
export const GURU_PAGES: Record<string, { label: string; to: string }> = {
  home: { label: "Open Home", to: "/today" },
  practice: { label: "Open Practice", to: "/practice" },
  aptitude: { label: "Practise aptitude", to: "/practice/aptitude" },
  reasoning: { label: "Practise reasoning", to: "/practice/reasoning" },
  english: { label: "Practise communication", to: "/practice/english" },
  coding_quiz: { label: "Coding practice sets", to: "/practice/coding" },
  coding: { label: "Coding questions", to: "/coding-questions" },
  editor: { label: "Open the code editor", to: "/everyday-india-coding" },
  games: { label: "Cognitive games", to: "/games" },
  interview: { label: "AI mock interview", to: "/ai-interview" },
  speaking: { label: "Speaking rounds", to: "/game/communication-patterns" },
  plan: { label: "Open your plan", to: "/plan" },
  companies: { label: "See companies", to: "/companies" },
  progress: { label: "See your progress", to: "/progress" },
  mistakes: { label: "Mistakes notebook", to: "/mistakes" },
  jobs: { label: "Open jobs", to: "/hiring" },
  resume: { label: "Resume builder", to: "/forge" },
  job_match: { label: "Match jobs to me", to: "/hiring" },
  senior: { label: "Talk to a senior", to: "/connect" },
  pass: { label: "See passes", to: "/pass" },
};
const go = (...ids: string[]): GuruAction[] => ids.map((id) => GURU_PAGES[id]);
/** Mid-sentence, but "HR interview" and "English" keep their capitals. */
export const lower = (s: string) =>
  /^([A-Z]{2}|English)/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1);
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const list = (xs: string[]) =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

const SKILL_WORDS: Array<[SkillId, RegExp]> = [
  ["aptitude", /\b(aptitude|quant|maths?|percentages?|time and work|probability)\b/],
  ["reasoning", /\b(reasoning|logical|puzzles?|series|blood relations?|syllogisms?)\b/],
  ["english", /\b(english|communication|speaking|grammar|fluency|vocabulary|email writing)\b/],
  ["cognitive", /\b(cognitive|games?|memory game)\b/],
  ["interview", /\b(interviews?|hr round|self intro(duction)?|introduce myself)\b/],
  ["coding", /\b(coding|dsa|programming|leetcode|sql|code)\b/],
];

type Rule = (q: string, f: GuruFacts) => Omit<GuruAnswer, "sure"> | null;
const when =
  (re: RegExp, make: (f: GuruFacts) => Omit<GuruAnswer, "sure">): Rule =>
  (q, f) =>
    re.test(q) ? make(f) : null;

const setup: GuruAction = { label: "Set up my plan", to: "/setup" };
const signUp: GuruAction = { label: "Create a free account", to: "/signup" };
const support: GuruAction = { label: "Message support", run: "support" };

const passLine = (f: GuruFacts) =>
  `The Drive Pass is ₹${f.prices.drive} for ${f.prices.driveDays} days and the Season Pass is ₹${f.prices.season} for ${f.prices.seasonDays} days. You pay once and it does not renew by itself.`;

const RULES: Rule[] = [
  when(
    /^(hi|hii+|hello|hey|namaste|namaskaram|good (morning|evening|afternoon))\b[\s!.]*(guru(ji)?)?[\s!.]*$/,
    (f) => ({
      text: `Namaste${f.name ? `, ${f.name}` : ""}. Ask me what to do today, how a company tests, or where something is.`,
      actions: f.today && !f.today.done ? [{ label: f.today.label, to: f.today.to }] : [],
    }),
  ),
  when(/^(thanks?|thank you|ok(ay)?|super|great|nice)\b.{0,12}$/, () => ({
    text: "Any time. Small and steady wins this.",
    actions: [],
  })),
  when(/\brefunds?\b|money back/, () => ({
    text: "The refund policy says what can be refunded and how to ask. For your own payment, message support from the account you paid with and add the payment ID.",
    actions: [{ label: "Read the refund policy", to: "/refund" }, support],
  })),
  when(
    /\b(paid|payment|pay|money|charged|deducted|transaction|upi)\b.*\b(not|fail(ed|s)?|problem|issue|stuck|pending|error|twice|wrong|didn.?t|isn.?t|but)\b|\b(failed|stuck|pending) (payment|transaction)/,
    () => ({
      text: "Sorry about that. If money left your account but the pass is not open, wait two minutes and refresh, because banks can be slow. If it is still closed, message support with the payment ID from your receipt.",
      actions: [support, { label: "Check my pass", to: "/profile" }],
    }),
  ),
  when(/\b(coupon|promo|discount|offer code)\b/, () => ({
    text: "If you have a coupon code, there is a place for it on the pass page. The new total shows before you pay.",
    actions: go("pass"),
  })),
  when(/\b(playbook|se guide|system engineer)\b/, (f) => ({
    text:
      f.pass || f.infy
        ? "The Infosys SE Playbook is part of your pass: the PDF guide, the full timed mock and the interview answers."
        : `The Infosys SE Playbook is ₹${SE_PRICE}, paid once and yours to keep: a PDF guide, a full 54-question timed mock and 24 interview answers. It is also part of every pass.`,
    actions: [{ label: "Open the Playbook", to: "/playbook" }],
  })),
  when(
    /\b(pass|passes|price|prices|pricing|cost|costs|how much|premium|subscription|upgrade|unlock|locked|free|paid)\b/,
    (f) => ({
      text: f.pass
        ? `You have the ${f.pass.name}${f.pass.daysLeft !== null ? `, with ${days(f.pass.daysLeft)} left` : ""}. Every set, round, game level and AI interview is open to you.`
        : f.infy
          ? `You have the Infy Pass, with ${days(f.infy.daysLeft)} left. It opens the SE Playbook and mock, all ${TOTAL_PROBLEMS} coding questions and the HackWithInfy guides. Other rounds and AI interviews need a Drive or Season Pass.`
          : `Free: ${FREE_SET_COUNT} practice sets, ${FREE_COUNT} coding questions, your plan, the first game levels and one interview question. A pass opens the other ${SET_COUNT - FREE_SET_COUNT} sets, all ${TOTAL_PROBLEMS} coding questions, the full speaking rounds and AI interviews. ${passLine(f)}`,
      actions: f.pass || f.infy ? [{ label: "See my pass", to: "/profile" }] : go("pass"),
    }),
  ),
  when(
    /\b(tour|show me around|walk me|guide me|how (does|do) (this|the) (site|website|app)|how to use|what can (i|you) do|features?|new here)\b/,
    () => ({
      text: "I will take you through the real pages, one at a time. It takes about two minutes and you can stop whenever you like.",
      actions: [{ label: "Start the tour", run: "tour" }],
    }),
  ),
  when(
    /\b(this page|this screen|what is this|explain (this|the page)|what do i do here)\b/,
    () => ({
      text: "Let me point at the parts of this page and say what each one is for.",
      actions: [{ label: "Explain this page", run: "page" }],
    }),
  ),
  when(
    /\b(change|edit|update|switch|set)\b.*\b(company|date|drive)\b|\b(company|drive date)\b.*\b(change|edit|update)\b/,
    () => ({
      text: "You can change your company or test date any time. Your scores stay, and the plan is worked out again.",
      actions: [{ label: "Change company or date", to: "/setup" }],
    }),
  ),
  when(/\b(delete|remove|close)\b.*\b(account|data)\b/, () => ({
    text: "To delete your account or data, message support from the email you signed up with. The privacy policy says what is kept and why.",
    actions: [support, { label: "Privacy policy", to: "/privacy" }],
  })),
  when(/\b(password|sign ?out|log ?out|change (my )?(name|email))\b/, () => ({
    text: "That is on your profile, under “Account”.",
    actions: [{ label: "Open my profile", to: "/profile" }],
  })),
  when(/\b(support|human|complaint|bug|not working|broken|contact|help desk)\b/, () => ({
    text: "Tell the team what happened and they will reply by email, usually within a day.",
    actions: [support],
  })),
  when(
    /\b(today|next step|what (should|do|can) i (do|practi[sc]e|study|start)|where (should|do) i (start|begin)|start(ing)? (preparing|preparation)|what now|em cheyy?ali)\b/,
    (f) => {
      if (!f.signedIn)
        return {
          text: "Start with the free readiness check: 10 questions, about 5 minutes. Then I can build you a daily plan.",
          actions: [{ label: "Take the 5-minute check", to: "/check" }, signUp],
        };
      if (!f.ready || !f.today)
        return {
          text: "Tell me your company and test date first. Then you get one clear task a day.",
          actions: [setup],
        };
      return f.today.done
        ? {
            text: `Today’s task is done. ${f.missed ? `If you have ten more minutes, put your ${f.missed} saved ${f.missed === 1 ? "mistake" : "mistakes"} right.` : `If you want more, try your weakest skill${f.weakest ? `, ${lower(SHORT_LABEL[f.weakest])}` : ""}.`}`,
            actions: f.missed
              ? go("mistakes")
              : f.weakest
                ? [
                    {
                      label: `Practise ${lower(SHORT_LABEL[f.weakest])}`,
                      to: `/practice/${f.weakest}`,
                    },
                  ]
                : go("practice"),
          }
        : {
            text: f.today.text,
            actions: [{ label: f.today.label, to: f.today.to }, ...go("plan")],
          };
    },
  ),
  when(/\b(weak(est|ness(es)?)?|focus on|improve most|worst|lacking)\b/, (f) =>
    f.weakest
      ? {
          text: `Your best place to gain is ${lower(SKILLS[f.weakest].label)}${f.company ? `, going by your scores and what ${f.company.name} tests` : ""}. ${HABITS[f.weakest][0]}`,
          actions: [
            { label: `Practise ${lower(SHORT_LABEL[f.weakest])}`, to: `/practice/${f.weakest}` },
            ...go("progress"),
          ],
        }
      : {
          text: "I need a few answers from you first. The readiness check shows your weak spots in 5 minutes.",
          actions: [{ label: "Take the check", to: "/check" }],
        },
  ),
  when(/\b(ready|readiness|will i (clear|pass|get)|my (score|chances?))\b/, (f) =>
    f.readiness !== null
      ? {
          text: `Your readiness${f.company ? ` for ${f.company.name}` : ""} is about ${f.readiness} out of 100. It is an estimate from your check, not a promise. The Progress page shows which round is holding you back.`,
          actions: go("progress"),
        }
      : {
          text: "I cannot tell yet. Take the 5-minute check and I will show you where you stand for each round.",
          actions: [{ label: "Take the check", to: "/check" }],
        },
  ),
  when(/\b(mistakes?|wrong answers?|notebook|revise|revision)\b/, (f) => ({
    text: f.missed
      ? `You have ${f.missed} ${f.missed === 1 ? "question" : "questions"} to put right. Get one right and it leaves the notebook.`
      : "Every question you get wrong is kept in your notebook until you get it right. It is empty just now.",
    actions: go("mistakes"),
  })),
  when(/\b(streak|progress|how am i doing|milestones?|badges?)\b/, (f) => ({
    text:
      f.streak > 1
        ? `You have practised ${f.streak} days in a row. Keep today going too.`
        : "Your scores, streak and milestones are all on one page.",
    actions: go("progress"),
  })),
  when(
    /\b(days? left|how (many days|long)|when is my|drive date|my plan|schedule|timetable|study plan)\b/,
    (f) => ({
      text:
        f.daysLeft !== null && f.daysLeft > 0 && f.company
          ? `${days(f.daysLeft)} to your ${f.company.name} drive. Your plan gives each one a single task.`
          : "Your plan gives every day one task, with your weakest skills more often. Add your test date and it counts down to it.",
      actions: f.ready ? go("plan") : [setup],
    }),
  ),
  // A company by name: what its rounds are.
  (q) => {
    const c = COMPANIES.find(
      (x) =>
        new RegExp(`\\b(${x.id}|${x.name.toLowerCase()})\\b`).test(q) ||
        (x.id === "hcltech" && /\bhcl\b/.test(q)),
    );
    if (!c) return null;
    const top = Object.entries(c.weight).sort((a, b) => b[1] - a[1])[0]?.[0] as SkillId | undefined;
    return {
      text: `${c.name} has ${c.rounds.length} commonly reported rounds: ${list(c.rounds.map((r) => lower(r.name)))}.${top ? ` Start with ${lower(SKILLS[top].label)}, it counts most.` : ""} Rounds change by campus, so check your drive notice too.`,
      actions: [
        { label: `See the ${c.name} rounds`, to: `/companies/${c.id}` },
        ...(top ? [{ label: `Practise ${lower(SHORT_LABEL[top])}`, to: `/practice/${top}` }] : []),
      ],
    };
  },
  when(/\b(jobs?|hiring|openings?|vacanc(y|ies)|off.?campus|apply)\b/, () => ({
    text: "Every open role is on the Jobs page, with filters for city, pay and type. Add your skills there and each role gets a match score. A pass shows it for all of them.",
    actions: go("jobs"),
  })),
  when(/\b(resume|cv)\b/, () => ({
    text: "Upload the resume you have and the builder fills the form for you. Then improve it one line at a time.",
    actions: go("resume"),
  })),
  when(/\b(mentor|senior|someone placed|1.?(on|:).?1|book a call)\b/, () => ({
    text: "You can book a 1:1 call with someone who has already been placed.",
    actions: go("senior"),
  })),
  when(/\b(friends?|compete|battle|arena|duel)\b/, () => ({
    text: "In the arena you solve a problem live with a friend, or race someone you do not know.",
    actions: [{ label: "Open the arena", to: "/arena" }],
  })),
  when(/\b(mock tests?|full test|timed test|exam)\b/, (f) => ({
    text: "The timed mock covers every written section your company tests and scores each one. Infosys also has a full 54-question SE mock. For speaking and interviews, the AI rounds score you at the end.",
    actions: [
      { label: "Timed mock", to: `/mock/${f.company?.id ?? "general"}` },
      ...(f.company?.id === "infosys" ? [{ label: "Infosys SE mock", to: "/playbook" }] : []),
      ...go("speaking", "interview"),
    ],
  })),
  when(/\b(editor|compiler|run (my )?code|ide|write code)\b/, () => ({
    text: "The coding lab has 50 original problems with an editor right on the page. Write your code, run the examples, then submit.",
    actions: go("editor", "coding"),
  })),
  // A skill by name, when they ask how to get better at it or where it is.
  (q) => {
    const hit = SKILL_WORDS.find(([, re]) => re.test(q));
    // "Explain time complexity in coding" is a real question about the subject. That one is for the AI.
    if (!hit || /\b(explain|difference|define|meaning|why (is|does|do)|solve this)\b/.test(q))
      return null;
    const [id] = hit;
    const more: Partial<Record<SkillId, string>> = {
      coding: "coding",
      cognitive: "games",
      interview: "interview",
      english: "speaking",
    };
    return {
      text: `For ${lower(SKILLS[id].label)}: ${HABITS[id].join(" ")}`,
      actions: [
        { label: `${SHORT_LABEL[id]} sets`, to: `/practice/${id}` },
        ...(more[id] ? go(more[id]) : []),
      ],
    };
  },
];

const STOP =
  /\b(where|is|are|the|a|an|how|do|does|i|can|to|my|me|you|what|find|open|show|go|take|want|need|please|about|for|of|in|on|it|and|there|have)\b/g;

export function answer(question: string, f: GuruFacts): GuruAnswer {
  const q = question.toLowerCase().replace(/[’']/g, "").replace(/\s+/g, " ").trim();
  for (const rule of RULES) {
    const a = rule(q, f);
    if (a) return { ...a, sure: true };
  }
  const hits = search(q.replace(/[?!.,]/g, " ").replace(STOP, " "), 3);
  return hits.length
    ? {
        text: "This looks closest to what you asked.",
        actions: hits.map((h) => ({ label: h.label, to: h.to })),
        sure: hits.length === 1,
      }
    : {
        text: "I do not have a good answer for that one. I am best at what to practise, how a company tests, and where things are here.",
        actions: [{ label: "Show me around", run: "tour" }, support],
        sure: false,
      };
}

/** Questions worth offering on this page, most useful first. */
export function suggestions(f: GuruFacts, path: string): string[] {
  const company = path.startsWith("/companies/")
    ? COMPANIES.find((c) => path === `/companies/${c.id}`)
    : null;
  const name = company?.name ?? f.company?.name;
  return [
    f.signedIn ? "What should I do today?" : "Where do I start?",
    ...(name ? [`How does ${name} test?`] : ["How does Infosys test?"]),
    ...(f.signedIn ? ["What is my weakest skill?"] : []),
    f.pass ? "How do I get better at interviews?" : "What is free and what needs a pass?",
  ];
}
