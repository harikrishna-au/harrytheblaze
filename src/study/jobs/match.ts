/**
 * How well an open role fits a student. Plain rules on real data, so the score can always be explained:
 * the share of the role's skills the student has, then small parts for the job type and city they want.
 * No skill in common means zero, and a role asking for years of experience is never called a good fit.
 */
export interface Job {
  id: string;
  code: string | null;
  title: string;
  company: string | null;
  type: string | null;
  location: string | null;
  skills_required: string[] | null;
  description: string | null;
  apply_url: string | null;
  package_lpa: number | string | null;
  created_at: string | null;
  details: Record<string, string> | null;
}
export interface JobProfile {
  skills: string[];
  /** Job types and cities they would take. Empty means any. */
  types: string[];
  cities: string[];
}
export interface MatchPart {
  name: string;
  got: number;
  of: number;
  note: string;
}
export interface Match {
  /** 0 to 100. Null when the role lists no skills, so there is nothing to compare. */
  score: number | null;
  label: string;
  have: string[];
  missing: string[];
  parts: MatchPart[];
  /** Something that matters more than the score. */
  caution: string | null;
}

const ALIAS: Record<string, string> = {
  js: "javascript",
  "java script": "javascript",
  es6: "javascript",
  ts: "typescript",
  "react js": "react",
  reactjs: "react",
  "node js": "node",
  nodejs: "node",
  "next js": "next",
  nextjs: "next",
  "vue js": "vue",
  vuejs: "vue",
  "angular js": "angular",
  angularjs: "angular",
  "express js": "express",
  expressjs: "express",
  py: "python",
  "python 3": "python",
  python3: "python",
  "core java": "java",
  cpp: "c++",
  "c plus plus": "c++",
  "c sharp": "c#",
  "asp net": ".net",
  "dot net": ".net",
  dotnet: ".net",
  "html 5": "html",
  html5: "html",
  "css 3": "css",
  css3: "css",
  postgres: "postgresql",
  mongo: "mongodb",
  "amazon web services": "aws",
  "google cloud": "gcp",
  "google cloud platform": "gcp",
  "microsoft azure": "azure",
  k8s: "kubernetes",
  ml: "machine learning",
  ai: "artificial intelligence",
  dsa: "data structures",
  "data structures and algorithms": "data structures",
  "data structures & algorithms": "data structures",
  "data structure": "data structures",
  algorithms: "data structures",
  oop: "object oriented programming",
  oops: "object oriented programming",
  "object oriented": "object oriented programming",
  "object oriented programming oop": "object oriented programming",
  "rest api": "rest",
  "rest apis": "rest",
  "restful apis": "rest",
  "restful api": "rest",
  "ms excel": "excel",
  "microsoft excel": "excel",
  "advanced excel": "excel",
  powerbi: "power bi",
  github: "git",
  "version control": "git",
  "communication skills": "communication",
  "good communication": "communication",
  "good communication skills": "communication",
  "strong communication skills": "communication",
  "verbal communication": "communication",
  "problem solving skills": "problem solving",
  "sql queries": "sql",
  rdbms: "sql",
};
/** Having one of these means having the others too. */
const IMPLIES: Record<string, string[]> = {
  mysql: ["sql"],
  postgresql: ["sql"],
  "sql server": ["sql"],
  "oracle sql": ["sql"],
  sqlite: ["sql"],
  typescript: ["javascript"],
  react: ["javascript"],
  next: ["react", "javascript"],
  angular: ["javascript"],
  vue: ["javascript"],
  node: ["javascript"],
  express: ["node", "javascript"],
  "spring boot": ["spring", "java"],
  spring: ["java"],
  django: ["python"],
  flask: ["python"],
  fastapi: ["python"],
  ".net": ["c#"],
};

/** One spelling for each skill. "Java" and "JavaScript" stay different. */
export function canon(skill: string): string {
  const s = skill
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[-_]/g, " ")
    .replace(/(\w)\.js\b/g, "$1 js")
    .replace(/[^\p{L}\p{N}+#.& ]/gu, " ")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/, "")
    .trim();
  return ALIAS[s] ?? s;
}

const known = (skills: string[]) => {
  const set = new Set(skills.map(canon).filter(Boolean));
  for (const s of [...set]) for (const more of IMPLIES[s] ?? []) set.add(more);
  return set;
};
/** "Java / Python" or "C++ or Java" asks for either one. "CI/CD" is a single skill. */
const choices = (skill: string) =>
  /^(ci\/cd|ui\/ux|tcp\/ip|pl\/sql)$/i.test(skill.trim())
    ? [skill]
    : skill.split(/\s*\/\s*|\s+or\s+/i).filter(Boolean);

const CITY: Record<string, string> = {
  bangalore: "Bengaluru",
  bengaluru: "Bengaluru",
  gurgaon: "Gurugram",
  gurugram: "Gurugram",
  bombay: "Mumbai",
  madras: "Chennai",
  calcutta: "Kolkata",
  "new delhi": "Delhi",
  "delhi ncr": "Delhi",
  trivandrum: "Thiruvananthapuram",
  cochin: "Kochi",
  vizag: "Visakhapatnam",
};
const NOT_CITY =
  /^(india|remote|hybrid|on.?site|office|wfh|work from home|multiple|various|pan|across|any|other)\b|locations?\b|^(telangana|karnataka|tamil nadu|maharashtra|kerala|haryana|uttar pradesh|andhra pradesh|west bengal|gujarat|punjab|rajasthan)$/i;
const anywhere = (job: Job) =>
  /\b(pan.?india|across india|anywhere|multiple locations|all over india)\b/i.test(
    job.location ?? "",
  );

export function citiesOf(job: Job): string[] {
  const names = (job.location ?? "")
    .replace(/\([^)]*\)/g, "")
    .split(/[,/;|•·]|\band\b|\bor\b/i)
    .map((x) => x.trim())
    .filter((x) => x && !NOT_CITY.test(x));
  return [...new Set(names.map((x) => CITY[x.toLowerCase()] ?? x))];
}

export type WorkMode = "Remote" | "Hybrid" | "On-site";
export function modeOf(job: Job): WorkMode | null {
  const text = `${job.details?.work_mode ?? ""} ${job.location ?? ""}`;
  if (/hybrid/i.test(text)) return "Hybrid";
  if (/remote|work from home|wfh/i.test(text)) return "Remote";
  if (/on.?site|in.?office|work from office|wfo/i.test(text)) return "On-site";
  return null;
}

export function payOf(job: Job): number | null {
  const n = parseFloat(String(job.package_lpa ?? ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

const lines = (v?: string | null) =>
  (v ?? "")
    .split(/\n+/)
    .map((x) =>
      x
        .trim()
        .replace(/^[-•*]\s*/, "")
        .replace(/\s*::\s*/, ": "),
    )
    .filter(Boolean);

/** Years of experience the role asks for at least. Null when it does not say. */
export function yearsAsked(job: Job): number | null {
  const all = [
    job.title,
    ...lines(job.details?.eligibility),
    ...lines(job.details?.min_qualifications),
    ...lines(job.description),
  ];
  if (all.some((l) => /\bfreshers?\b/i.test(l) && !/\bnot\b/i.test(l))) return 0;
  for (const l of all) {
    if (!/experience|\bexp\b/i.test(l)) continue;
    const m = /(\d+)\s*(?:\+|(?:-|–|to)\s*\d+)?\s*\+?\s*(?:years?|yrs?)/i.exec(l);
    if (m) return Number(m[1]);
  }
  return null;
}

/** The line about the last day to apply, in the poster's own words. */
export function deadlineOf(job: Job): string | null {
  const l = lines(job.details?.important_dates).find((x) =>
    /last date|deadline|apply by|apply before|closes?|closing/i.test(x),
  );
  if (!l || l.length <= 60) return l ?? null;
  // The first sentence usually says it all; the rest is advice.
  const [first] = l.split(/(?<=[.!)])\s+(?=[A-Z])/);
  const short = first.replace(/\.$/, "");
  return short.length <= 70 ? short : `${short.slice(0, 58).trimEnd()}…`;
}

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
/** The last day to apply as YYYY-MM-DD, only when the line names a full date. Never guessed. */
export function closesOn(job: Job): string | null {
  const l = lines(job.details?.important_dates).find((x) =>
    /last date|deadline|apply by|apply before|closes?|closing/i.test(x),
  );
  const m =
    /(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i.exec(l ?? "") ??
    /()([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i.exec(l ?? "");
  if (!m) return null;
  const [day, month, year] = m[1] ? [m[1], m[2], m[3]] : [m[3], m[2], m[4]];
  const n = MONTHS.indexOf(month.toLowerCase()) + 1;
  if (!n || Number(day) < 1 || Number(day) > 31) return null;
  return `${year}-${String(n).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** The hour on the last day, as 24-hour HH:MM, only when the same line names one. */
export function closingTime(job: Job): string | null {
  const l = lines(job.details?.important_dates).find((x) =>
    /last date|deadline|apply by|apply before|closes?|closing/i.test(x),
  );
  const m = /\b(\d{1,2})[:.](\d{2})\s*([ap])\.?m\b/i.exec(l ?? "");
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12 || Number(m[2]) > 59) return null;
  const hour = (Number(m[1]) % 12) + (m[3].toLowerCase() === "p" ? 12 : 0);
  return `${String(hour).padStart(2, "0")}:${m[2]}`;
}

export const STRONG = 75;
export const GOOD = 50;
const labelFor = (score: number) =>
  score >= STRONG
    ? "Strong match"
    : score >= GOOD
      ? "Good match"
      : score >= 25
        ? "Part match"
        : "Not a match yet";

const SKILLS_WORTH = 80;
const WISH_WORTH = 10;
/** The most a role can score when it asks for experience a fresher does not have. */
const EXPERIENCE_CAP = 40;

export function matchJob(job: Job, me: JobProfile): Match {
  const asked = [...new Set((job.skills_required ?? []).map((s) => s.trim()).filter(Boolean))];
  const mine = known(me.skills);
  const has = (skill: string) => choices(skill).some((c) => mine.has(canon(c)));
  const have = asked.filter(has);
  const missing = asked.filter((s) => !has(s));
  const years = yearsAsked(job);
  const caution =
    years !== null && years >= 1
      ? `Asks for ${years}+ ${years === 1 ? "year" : "years"} of experience`
      : null;
  if (!asked.length)
    return { score: null, label: "No skills listed", have, missing, parts: [], caution };

  const parts: MatchPart[] = [
    {
      name: "Skills",
      got: (have.length / asked.length) * SKILLS_WORTH,
      of: SKILLS_WORTH,
      note: `${have.length} of ${asked.length} they ask for`,
    },
  ];
  if (me.types.length) {
    const ok = !!job.type && me.types.includes(job.type);
    parts.push({
      name: "Job type",
      got: ok ? WISH_WORTH : 0,
      of: WISH_WORTH,
      note: job.type ?? "Not stated",
    });
  }
  if (me.cities.length) {
    const ok =
      modeOf(job) === "Remote" || anywhere(job) || citiesOf(job).some((c) => me.cities.includes(c));
    parts.push({
      name: "Place",
      got: ok ? WISH_WORTH : 0,
      of: WISH_WORTH,
      note: job.location ?? "Not stated",
    });
  }
  const sum = (k: "got" | "of") => parts.reduce((n, p) => n + p[k], 0);
  let score = have.length ? Math.round((100 * sum("got")) / sum("of")) : 0;
  if (caution) score = Math.min(score, EXPERIENCE_CAP);
  return { score, label: labelFor(score), have, missing, parts, caution };
}

// ─── Filters ─────────────────────────────────────────────────────────────────

export interface JobFilters {
  q: string;
  type: string[];
  mode: string[];
  city: string[];
  /** Least pay in LPA. Roles that do not state pay are left out once this is set. */
  pay: number;
  /** Least match score. */
  match: number;
  /** Posted within this many days. */
  days: number;
  fresher: boolean;
}
export const NO_FILTERS: JobFilters = {
  q: "",
  type: [],
  mode: [],
  city: [],
  pay: 0,
  match: 0,
  days: 0,
  fresher: false,
};

export const daysAgo = (iso: string | null, now = Date.now()) =>
  iso ? Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000)) : null;

/** `score` is null for a role the student cannot see a score for, so it never passes a match filter. */
export function passes(job: Job, f: JobFilters, score: number | null, now = Date.now()): boolean {
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length) {
    const text = [job.title, job.company, job.location, job.type, ...(job.skills_required ?? [])]
      .join(" ")
      .toLowerCase();
    // Old and new city names find the same roles.
    const all = `${text} ${citiesOf(job).join(" ").toLowerCase()}`;
    if (!words.every((w) => all.includes((CITY[w] ?? w).toLowerCase()) || all.includes(w)))
      return false;
  }
  if (f.type.length && !f.type.includes(job.type ?? "")) return false;
  if (f.mode.length && !f.mode.includes(modeOf(job) ?? "")) return false;
  if (f.city.length && !anywhere(job) && !citiesOf(job).some((c) => f.city.includes(c)))
    return false;
  if (f.pay && (payOf(job) ?? 0) < f.pay) return false;
  if (f.match && (score ?? -1) < f.match) return false;
  if (f.days && (daysAgo(job.created_at, now) ?? Infinity) > f.days) return false;
  if (f.fresher && (yearsAsked(job) ?? 0) > 0) return false;
  return true;
}

/** Values of one kind with how many roles have each, most common first. */
export function tally(jobs: Job[], of: (j: Job) => Array<string | null>): [string, number][] {
  const n = new Map<string, number>();
  for (const j of jobs) for (const v of new Set(of(j))) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export interface ScoredJob {
  job: Job;
  score: number | null;
}
/** Counts the roles a choice would show while every other filter stays as it is. `off` clears the choice's own filter. */
export function counter(rows: ScoredJob[], f: JobFilters, off: Partial<JobFilters>) {
  const now = Date.now();
  const rest = rows.filter((r) => passes(r.job, { ...f, ...off }, r.score, now));
  return (choice: Partial<JobFilters>) =>
    rest.filter((r) => passes(r.job, { ...NO_FILTERS, ...choice }, r.score, now)).length;
}

/** Cities by name, old or new: "banga" finds Bengaluru. */
export function findCities(names: string[], text: string): string[] {
  const t = text.trim().toLowerCase();
  const old = Object.entries(CITY).filter(([was]) => was.includes(t));
  return names.filter((c) => c.toLowerCase().includes(t) || old.some(([, now]) => now === c));
}
