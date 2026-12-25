// One registry for every company the site prepares you for. A company is data, not a page type:
// /companies and /companies/:id are built from this file, and so is the placement plan.
//
// Wording rule: everything here describes the *reported* shape of a hiring process in our own
// words. Processes change every year, so each company page tells people to check the official
// notice for their drive. No logos, no "official", no "actual questions".

export type SkillId = "aptitude" | "reasoning" | "english" | "coding" | "cognitive" | "interview";

export interface Skill {
  id: SkillId;
  label: string;
  /** Shown beside the 1 to 5 self-rating on the plan page. */
  prompt: string;
  /** Where to practise it on this site. */
  practice: { label: string; to: string };
  /** One 20-minute task, used by the daily plan. */
  task: string;
}

export const SKILLS: Record<SkillId, Skill> = {
  aptitude: {
    id: "aptitude",
    label: "Quantitative aptitude",
    prompt: "Percentages, ratios, time and work, probability, number systems",
    practice: {
      label: "Infosys SE Playbook: formula cards and solved questions",
      to: "/infosys-se",
    },
    task: "Do the aptitude set, then redo every question you missed.",
  },
  reasoning: {
    id: "reasoning",
    label: "Logical reasoning",
    prompt: "Series, seating, blood relations, data sufficiency, puzzles",
    practice: { label: "Free reasoning practice", to: "/game/statement-reasoning" },
    task: "Do the reasoning set. Review every miss before you move on.",
  },
  english: {
    id: "english",
    label: "English and communication",
    prompt: "Reading, grammar, writing, speaking clearly on a recording",
    practice: { label: "Communication rounds", to: "/game/communication-patterns" },
    task: "Do one communication practice and fix one habit.",
  },
  coding: {
    id: "coding",
    label: "Coding",
    prompt: "Arrays, strings, hashing, recursion, basic DP, writing code that runs first time",
    practice: { label: "Coding questions by topic", to: "/coding-questions" },
    task: "Set a 20-minute timer and solve 1 coding question.",
  },
  cognitive: {
    id: "cognitive",
    label: "Cognitive games",
    prompt: "Memory, pattern and speed games played on a clock",
    practice: { label: "Cognitive games", to: "/games" },
    task: "Play one game and try to beat your last score.",
  },
  interview: {
    id: "interview",
    label: "Interviews (technical and HR)",
    prompt: "Explaining projects, OOPs, DBMS, OS, and the HR basics",
    practice: { label: "AI mock interview", to: "/ai-interview" },
    task: "Do the interview set, then say one answer out loud.",
  },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

/**
 * Where to practise a skill for one company. Reasoning is the free game: the Infosys mock is a paid
 * full test, so only practiceLink (nextAction.ts) offers it, to members. The SE Playbook is
 * Infosys material, so students preparing for another company get a general check instead. Coding opens
 * the question bank with that company's practice picks on top.
 */
export function practiceFor(skill: SkillId, companyId?: string | null): Skill["practice"] {
  const company = getCompany(companyId ?? undefined);
  if (company && skill === "coding")
    return {
      label: `Coding questions for ${company.name}`,
      to: `/coding-questions?company=${company.id}`,
    };
  if (companyId && companyId !== "infosys" && skill === "aptitude")
    return { label: "Free readiness check", to: `/plan?company=${companyId}&diagnostic=1` };
  return SKILLS[skill].practice;
}

export interface Round {
  name: string;
  /** What this stage is reported to test, in plain words. */
  what: string;
  skills: SkillId[];
  /** Applying and shortlisting: nothing to practise, so it is left out where only tests count. */
  application?: boolean;
}

export interface Company {
  id: string;
  name: string;
  /** One line under the name. */
  line: string;
  /** Typical fresher role families, as reported. Names only, no pay figures. */
  roles: string[];
  rounds: Round[];
  /** How much each skill matters for this company, 1 (light) to 5 (heavy). Missing means 1. */
  weight: Partial<Record<SkillId, number>>;
  tips: string[];
  faq: Array<{ q: string; a: string }>;
  /** Public practice page: open to visitors and search engines without signing in. */
  freePractice?: { label: string; to: string };
  /** Company-specific tools that already exist on the site. */
  hub?: { label: string; to: string; note: string };
  /** "deep" means we have dedicated material. "overview" means the shared practice tools apply. */
  depth: "deep" | "overview";
}

const WHAT_CHANGES = {
  q: "Is this exactly what the company will ask?",
  a: "No. Hiring processes change from year to year and between campuses. This page describes the commonly reported shape of the process in our own words. Treat it as a guide and check the official notice for your drive.",
} as const;

const NOT_AFFILIATED = {
  q: "Is this affiliated with the company?",
  a: "No. This is an independent practice platform. Company names are used only to say what the practice is for.",
} as const;

export const COMPANIES: Company[] = [
  {
    id: "infosys",
    name: "Infosys",
    line: "Coding-heavy for the specialist routes, aptitude and pseudocode for the system engineer route.",
    roles: ["System Engineer", "Digital Specialist Engineer", "Specialist Programmer"],
    rounds: [
      {
        name: "Online test",
        what: "Reasoning, quantitative and verbal sections for the system engineer route. Timed coding questions for the specialist routes.",
        skills: ["aptitude", "reasoning", "english", "coding"],
      },
      {
        name: "Technical interview",
        what: "Your projects, core CS subjects and a problem or two explained out loud.",
        skills: ["interview", "coding"],
      },
      {
        name: "HR interview",
        what: "Background, relocation and shift flexibility, and why this company.",
        skills: ["interview", "english"],
      },
    ],
    weight: { aptitude: 3, reasoning: 3, english: 3, coding: 5, interview: 4, cognitive: 1 },
    tips: [
      "Decide your route early. The system engineer test rewards speed on aptitude. The specialist routes reward clean coding under time.",
      "In a three-question coding round, bank the easy question first and leave the hard one for last.",
      "Practise explaining a solution aloud. The interview is mostly you talking through your own work.",
    ],
    faq: [WHAT_CHANGES, NOT_AFFILIATED],
    hub: {
      label: "Infosys prep hub",
      to: "/hackwithinfy",
      note: "Syllabus, tips and previous problems for the coding routes.",
    },
    depth: "deep",
  },
  {
    id: "accenture",
    name: "Accenture",
    line: "Cognitive games, a technical MCQ section, coding and a communication round.",
    roles: ["Associate Software Engineer", "Advanced Associate Software Engineer"],
    rounds: [
      {
        name: "Cognitive assessment",
        what: "Short timed games that test memory, pattern spotting and decision speed.",
        skills: ["cognitive", "reasoning"],
      },
      {
        name: "Technical assessment",
        what: "Multiple-choice questions on pseudocode, networking, cloud and security basics, plus coding.",
        skills: ["coding", "aptitude"],
      },
      {
        name: "Communication assessment",
        what: "A spoken and written English check, usually recorded.",
        skills: ["english"],
      },
      {
        name: "Interview",
        what: "Projects, fundamentals and a short HR conversation.",
        skills: ["interview"],
      },
    ],
    weight: { cognitive: 5, english: 4, coding: 3, reasoning: 3, aptitude: 2, interview: 3 },
    tips: [
      "The games are about rhythm. Play them until the rules feel automatic, so the clock does not rattle you.",
      "Do the communication round in a quiet room with your headphones on. Poor audio costs marks you did not earn.",
      "Do not skip the technical MCQs. They are quick marks if you have seen the pseudocode patterns.",
    ],
    faq: [WHAT_CHANGES, NOT_AFFILIATED],
    freePractice: { label: "Free game samples", to: "/accenture-cognitive-games" },
    hub: {
      label: "Accenture games",
      to: "/games?company=accenture",
      note: "Matrix Flow, Balloon Math, Hidden Maze and a communication round.",
    },
    depth: "deep",
  },
  {
    id: "cognizant",
    name: "Cognizant",
    line: "A set of cognitive games, aptitude, and a communication round, with coding for some roles.",
    roles: ["GenC", "GenC Next", "GenC Pro"],
    rounds: [
      {
        name: "Cognitive and aptitude",
        what: "Timed games and aptitude questions that test speed, memory and pattern recognition.",
        skills: ["cognitive", "aptitude", "reasoning"],
      },
      { name: "Communication", what: "A spoken and written English check.", skills: ["english"] },
      {
        name: "Coding",
        what: "Reported for the higher-tier roles. Basic problems on arrays, strings and logic.",
        skills: ["coding"],
      },
      {
        name: "Interview",
        what: "Technical and HR conversation, usually on your resume and fundamentals.",
        skills: ["interview"],
      },
    ],
    weight: { cognitive: 5, aptitude: 3, reasoning: 3, english: 4, coding: 3, interview: 3 },
    tips: [
      "Play every game type at least twice before the drive. The second attempt is where the timing clicks.",
      "Know which role tier your campus is hiring for. The coding round may not apply to every tier.",
      "Keep your resume honest and short. Interviewers go straight to what you list.",
    ],
    faq: [WHAT_CHANGES, NOT_AFFILIATED],
    hub: {
      label: "Cognizant games",
      to: "/games?company=cognizant",
      note: "Nine cognitive games and a communication set.",
    },
    depth: "deep",
  },
  {
    id: "tcs",
    name: "TCS",
    line: "A national qualifier test with a foundation section and an optional advanced section.",
    roles: ["Ninja", "Digital", "Prime"],
    rounds: [
      {
        name: "National qualifier test",
        what: "A foundation section with numerical, verbal and reasoning questions. An advanced section adds harder aptitude and coding for the higher roles.",
        skills: ["aptitude", "reasoning", "english", "coding"],
      },
      {
        name: "Technical interview",
        what: "Projects, core subjects and a coding question or two.",
        skills: ["interview", "coding"],
      },
      {
        name: "Managerial and HR rounds",
        what: "Situational questions, your goals and basic HR checks.",
        skills: ["interview", "english"],
      },
    ],
    weight: { aptitude: 5, reasoning: 4, english: 4, coding: 3, interview: 3, cognitive: 1 },
    tips: [
      "The foundation section is a speed test. Accuracy matters, but unanswered questions cost you more than a wrong guess you could have avoided.",
      "If you want the higher roles, the advanced section is where you separate yourself. Prepare coding for it.",
      "Prepare one project you can explain end to end, including what you would change.",
    ],
    faq: [WHAT_CHANGES, NOT_AFFILIATED],
    depth: "overview",
  },
  {
    id: "wipro",
    name: "Wipro",
    line: "An online assessment with aptitude, written English and coding, then interviews.",
    roles: ["Project Engineer", "Turbo", "Elite"],
    rounds: [
      {
        name: "Online assessment",
        what: "Aptitude, a written communication task and a coding section.",
        skills: ["aptitude", "reasoning", "english", "coding"],
      },
      {
        name: "Technical interview",
        what: "Projects, fundamentals and a problem explained out loud.",
        skills: ["interview", "coding"],
      },
      {
        name: "HR interview",
        what: "Background, flexibility and motivation.",
        skills: ["interview", "english"],
      },
    ],
    weight: { aptitude: 4, reasoning: 4, english: 5, coding: 4, interview: 3, cognitive: 1 },
    tips: [
      "The written English task is easy to underrate. Practise writing a clear 150-word response in ten minutes.",
      "Write code that handles the edge cases. Hidden test cases decide your coding score.",
      "Keep answers short in the HR round. Clear and calm beats long and rehearsed.",
    ],
    faq: [WHAT_CHANGES, NOT_AFFILIATED],
    depth: "overview",
  },
  {
    id: "capgemini",
    name: "Capgemini",
    line: "Exceller 2026-27 for the 2027 batch: apply on Superset, then an English assessment, a technical assessment with cognitive and behavioural sections, a second technical assessment and a technical interview.",
    roles: ["Software Engineer (Exceller 2026-27)", "dev_<commit> track", "alpha_<stack> track"],
    rounds: [
      {
        application: true,
        name: "Application and resume shortlisting",
        what: "You apply on Superset and your resume is shortlisted. The listing is open to the 2027 passout batch only, with no backlogs, and you need an active DigiLocker account and an Aadhaar-linked mobile number.",
        skills: ["interview"],
      },
      {
        name: "English assessment",
        what: "Usually taken from home. Reading and listening comprehension, sentence correction, situational questions, and two short speaking tasks where you record about a minute on a given topic.",
        skills: ["english"],
      },
      {
        name: "Technical assessment, cognitive and behavioural",
        what: "Usually on campus. Candidates report around 40 MCQs in about 50 minutes on AI literacy and technical fundamentals (an elimination section), a debugging task in C, C++, Java or Python, and an AI-assisted coding problem where you explain your approach and the assistant writes the code within a word budget. Cognitive games (moving obstacles to guide a ball, an attention-pattern task), statement reasoning and an agree-or-disagree questionnaire follow.",
        skills: ["coding", "reasoning", "cognitive"],
      },
      {
        name: "Technical assessment 2",
        what: "A second technical round in the official workflow. Candidates describe a from-scratch coding problem and a web task where you fix a bug and build a small feature in an app, with an AI assistant that can hint but not point to the exact line.",
        skills: ["coding"],
      },
      {
        name: "Technical interview",
        what: "Mostly about your resume and projects, sometimes with simple DSA or SQL questions.",
        skills: ["interview", "coding"],
      },
    ],
    weight: { english: 4, coding: 5, reasoning: 3, cognitive: 3, aptitude: 2, interview: 4 },
    tips: [
      "Treat the MCQ section as the real gate. Learn the basics of how AI assistants work: prompts, context, tokens, hallucination and when to verify output. Revise OOP, DBMS, OS and networking basics too.",
      "For the debugging task, read the code before you run it. Most bugs are off-by-one errors, wrong conditions or wrong return values. Practise array problems such as counting pairs where a[j] − a[i] equals j − i.",
      "Practise AI-assisted coding as a writing skill. Describe the input, output, edge cases and your algorithm in a few clear lines, then check and fix the code the assistant writes. Do not spend your budget on 'write the code'.",
      "Choose the language you debug fastest in. Python is reported to be allowed, so use it if it is your strongest.",
      "Play the cognitive games a few times before the drive. Answer the behavioural questionnaire honestly and consistently. Do not try to game it.",
      "Prepare to explain every project on your resume end to end. Interviewers tend to go straight to it.",
    ],
    faq: [
      {
        q: "Is the technical assessment online from home?",
        a: "Candidates report that only the communication round is taken from home. The technical, coding and cognitive sections are usually held on campus and supervised.",
      },
      {
        q: "Do I need trees, graphs or DP for the coding rounds?",
        a: "Most reports for the standard track describe array, string and hashing problems at easy to medium level. Higher-tier tracks add harder from-scratch coding, so prepare more widely if you are aiming for those.",
      },
      {
        q: "Does clearing the coding rounds guarantee an interview?",
        a: "No. Candidates report a sectional cutoff on the MCQs and shortlisting that can feel unpredictable. Give every section your full effort, not just the coding.",
      },
      {
        q: "Which track or package will I get?",
        a: "The listing names two tracks: dev_<commit> at ₹5.75 or ₹7.5 LPA, and alpha_<stack> at ₹11 LPA (₹10 LPA + ₹1 lakh one-time bonus) or ₹13 LPA (₹12 LPA + ₹1 lakh one-time bonus). Your track is decided by the company, and some candidates report offers that differ from the listing, so go by your official letter.",
      },
      WHAT_CHANGES,
      NOT_AFFILIATED,
    ],
    freePractice: { label: "Try a free communication sample", to: "/try/communication" },
    hub: {
      label: "Capgemini communication round",
      to: "/game/communication-capgemini",
      note: "Practise the reading, listening, grammar and speaking tasks.",
    },
    depth: "deep",
  },
  {
    id: "hcltech",
    name: "HCLTech",
    line: "An online test of aptitude, verbal and technical questions, followed by interviews.",
    roles: ["Graduate Engineer Trainee"],
    rounds: [
      {
        name: "Online test",
        what: "Aptitude, verbal and technical multiple-choice sections.",
        skills: ["aptitude", "reasoning", "english", "coding"],
      },
      {
        name: "Technical interview",
        what: "Fundamentals, projects and basic coding logic.",
        skills: ["interview", "coding"],
      },
      {
        name: "HR interview",
        what: "Background, goals and relocation.",
        skills: ["interview", "english"],
      },
    ],
    weight: { aptitude: 4, reasoning: 3, english: 4, coding: 3, interview: 3, cognitive: 1 },
    tips: [
      "Sectional timing matters. Practise moving on from a question you are stuck on after about a minute.",
      "Revise your branch fundamentals. The technical round stays close to your syllabus.",
      "Keep a short, true story ready for 'tell me about a challenge you faced'.",
    ],
    faq: [WHAT_CHANGES, NOT_AFFILIATED],
    depth: "overview",
  },
];

/**
 * For a student with no company yet. It behaves like one everywhere a plan needs a company, but it is not
 * in COMPANIES, so it never shows up in lists of companies or on public pages.
 */
export const GENERAL: Company = {
  id: "general",
  name: "Campus placements",
  line: "All six skills, for students who have not picked a company yet.",
  roles: [],
  rounds: [
    {
      name: "Online test",
      what: "Most drives start with timed aptitude, reasoning, English and coding questions.",
      skills: ["aptitude", "reasoning", "english", "coding"],
    },
    {
      name: "Games and speaking",
      what: "Some companies add short timed games and a recorded English round.",
      skills: ["cognitive", "english"],
    },
    {
      name: "Interviews",
      what: "Your projects, core subjects and a short HR conversation.",
      skills: ["interview", "coding"],
    },
  ],
  weight: { aptitude: 4, reasoning: 4, english: 4, coding: 4, interview: 3, cognitive: 2 },
  tips: [],
  faq: [],
  depth: "overview",
};

/** A company a student added by name, with the rounds their college told them about. */
export interface OwnCompany {
  id: string;
  name: string;
  /** Ids from OWN_ROUNDS. */
  rounds: string[];
}
/** The rounds a student can tick. We never guess these for a company we do not know. */
export const OWN_ROUNDS: Array<Round & { id: string; label: string }> = [
  {
    id: "aptitude",
    label: "Aptitude and reasoning",
    name: "Aptitude test",
    what: "Timed aptitude and reasoning questions.",
    skills: ["aptitude", "reasoning"],
  },
  {
    id: "coding",
    label: "Coding",
    name: "Coding round",
    what: "Coding questions, on paper or in an editor.",
    skills: ["coding"],
  },
  {
    id: "games",
    label: "Games",
    name: "Cognitive games",
    what: "Short timed games for memory, patterns and speed.",
    skills: ["cognitive"],
  },
  {
    id: "english",
    label: "English or speaking",
    name: "Communication round",
    what: "Reading, writing and speaking in English.",
    skills: ["english"],
  },
  {
    id: "interview",
    label: "Interview",
    name: "Interview",
    what: "Your projects, core subjects and HR questions.",
    skills: ["interview"],
  },
];
const own = new Map<string, Company>();
/** Replaces the companies this student added. The study store calls it whenever their plan is read. */
export function setOwnCompanies(list: OwnCompany[]) {
  own.clear();
  for (const c of list) {
    const rounds = OWN_ROUNDS.filter((r) => c.rounds.includes(r.id));
    if (!c.name || !rounds.length) continue;
    own.set(c.id, {
      id: c.id,
      name: c.name,
      line: "Rounds added by you.",
      roles: [],
      rounds,
      weight: Object.fromEntries(rounds.flatMap((r) => r.skills).map((s) => [s, 3])),
      tips: [],
      faq: [],
      depth: "overview",
    });
  }
}
export const isOwnCompany = (id: string) => own.has(id);

export const getCompany = (id: string | undefined): Company | undefined =>
  id === GENERAL.id ? GENERAL : (COMPANIES.find((c) => c.id === id) ?? own.get(id ?? ""));

/** The rounds a student can prepare for, without the application itself. */
export const testRounds = (company: Company) => company.rounds.filter((r) => !r.application);

/** The skills a company's rounds test, in our usual order. */
export const roundSkills = (company: Company): SkillId[] => {
  const tested = new Set(company.rounds.flatMap((r) => r.skills));
  return SKILL_IDS.filter((s) => tested.has(s));
};

// ─── Placement plan ───────────────────────────────────────────────────────────

export type Ratings = Record<SkillId, number>;

export interface PlanDay {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  kind: "skill" | "revision" | "rest";
  skill?: SkillId;
  title: string;
}

const MS_DAY = 86_400_000;

/** Whole days between two ISO dates (local calendar days), b minus a. */
export const daysBetween = (a: string, b: string) => {
  const [ya, ma, da] = a.split("-").map(Number);
  const [yb, mb, db] = b.split("-").map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / MS_DAY);
};

export const addDays = (iso: string, n: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d) + n * MS_DAY);
  return t.toISOString().slice(0, 10);
};

export const todayISO = () => {
  const n = new Date();
  const p = (x: number) => String(x).padStart(2, "0");
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
};

const weightOf = (c: Company, s: SkillId) => c.weight[s] ?? 1;

/**
 * Readiness estimate, 0 to 100: your self-ratings weighted by how much each skill matters for
 * this company. It is an estimate of how prepared you *feel*, not a measured score.
 */
export function readiness(company: Company, ratings: Ratings): number {
  let got = 0;
  let max = 0;
  for (const s of SKILL_IDS) {
    const w = weightOf(company, s);
    const r = Math.min(5, Math.max(1, ratings[s] ?? 1));
    got += w * (r - 1);
    max += w * 4;
  }
  return max === 0 ? 0 : Math.round((got / max) * 100);
}

/**
 * The skills this company tests, from the biggest gap to the smallest. Gap = importance x room to improve.
 * A skill none of its rounds test is left out, so a plan never spends a day on it.
 */
export function gaps(company: Company, ratings: Ratings): Array<{ skill: SkillId; gap: number }> {
  return roundSkills(company)
    .map((skill) => ({
      skill,
      gap: weightOf(company, skill) * (5 - Math.min(5, Math.max(1, ratings[skill] ?? 1))),
    }))
    .filter((g) => g.gap > 0)
    .sort((a, b) => b.gap - a.gap || a.skill.localeCompare(b.skill));
}

/**
 * Build the day-by-day plan from `start` up to and including the day before `drive`.
 * Practice days are shared out in proportion to the gaps, no skill repeats back to back when
 * another is available, and the last two days before the drive are revision and rest.
 * Capped at `maxDays` so a drive months away still gets a plan you can look at.
 */
export function buildPlan(
  company: Company,
  ratings: Ratings,
  start: string,
  drive: string,
  maxDays = 21,
): PlanDay[] {
  const total = Math.max(0, daysBetween(start, drive));
  const n = Math.min(total, maxDays);
  if (n === 0) return [];

  const g = gaps(company, ratings);
  const days: PlanDay[] = [];

  const tail = n >= 4 ? 2 : n >= 2 ? 1 : 0;
  const practiceDays = n - tail;

  // Largest-remainder share of practice days per skill.
  const sum = g.reduce((s, x) => s + x.gap, 0);
  const counts = new Map<SkillId, number>();
  if (sum > 0 && practiceDays > 0) {
    let used = 0;
    const rem: Array<{ skill: SkillId; r: number }> = [];
    for (const x of g) {
      const exact = (x.gap / sum) * practiceDays;
      const whole = Math.floor(exact);
      counts.set(x.skill, whole);
      used += whole;
      rem.push({ skill: x.skill, r: exact - whole });
    }
    rem.sort((a, b) => b.r - a.r || a.skill.localeCompare(b.skill));
    for (let i = 0; used < practiceDays; i++, used++) {
      const k = rem[i % rem.length].skill;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
  }

  // Deal the skills out round-robin by remaining count so the same one does not repeat.
  const order: SkillId[] = [];
  let last: SkillId | undefined;
  for (let i = 0; i < practiceDays; i++) {
    const pick = [...counts.entries()]
      .filter(([, c]) => c > 0)
      .sort(
        (a, b) =>
          (a[0] === last ? 1 : 0) - (b[0] === last ? 1 : 0) ||
          b[1] - a[1] ||
          a[0].localeCompare(b[0]),
      )[0];
    if (!pick) break;
    counts.set(pick[0], pick[1] - 1);
    order.push(pick[0]);
    last = pick[0];
  }

  order.forEach((skill, i) => {
    days.push({ date: addDays(start, i), kind: "skill", skill, title: SKILLS[skill].task });
  });
  // If there is nothing to improve (every skill rated 5), fill with revision.
  for (let i = days.length; i < practiceDays; i++) {
    days.push({
      date: addDays(start, i),
      kind: "revision",
      title: "Revise your notes and redo one set you got wrong.",
    });
  }

  if (tail === 2) {
    days.push({
      date: addDays(start, n - 2),
      kind: "revision",
      title: "Light revision: redo your two weakest sets and read your notes. No new topics.",
    });
    days.push({
      date: addDays(start, n - 1),
      kind: "rest",
      title: "Rest. Check your ID, login and internet. Sleep early.",
    });
  } else if (tail === 1) {
    days.push({
      date: addDays(start, n - 1),
      kind: "rest",
      title: "Rest. Check your ID, login and internet. Sleep early.",
    });
  }
  return days;
}

/** Consecutive done days ending today (or yesterday, so the streak survives until you open the page). */
export function streak(done: string[], today: string): number {
  const set = new Set(done);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (set.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}
