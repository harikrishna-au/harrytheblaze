import { getDb, setDb } from "./db";

/** Stands in for the Supabase client in test mode: the member's pass, sample jobs, and coupons. */
const ago = (d: number) => new Date(Date.now() - d * 86_400_000 - 60_000).toISOString();
const job = (
  n: number,
  title: string,
  company: string,
  type: string,
  location: string,
  package_lpa: number | null,
  days: number,
  skills_required: string[],
  details: Record<string, string> = {},
) => ({
  id: `job-${n}`,
  code: n === 1 ? "acn-ase" : `sample-${n}`,
  title: `${title} (sample)`,
  company,
  type,
  location,
  package_lpa,
  skills_required,
  description: "A made-up role for testing. You would build and test features with a small team.",
  apply_url: "https://example.com/apply",
  active: true,
  created_at: ago(days),
  details,
});
/** Made-up roles in the shapes real ones come in: no pay, no skills, several cities, years asked. */
const soon = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const JOBS = [
  // The shape of the role most reels lead to: no skills listed, a last date, several tracks.
  {
    ...job(
      30,
      "Software Engineer, campus drive",
      "Capgemini",
      "Full-time",
      "PAN India",
      null,
      1,
      [],
      {
        important_dates: `Last date to apply: ${soon(2)}`,
        eligibility:
          "Allowed batch::2027 passout batch only\nBacklogs::No backlogs\nDocuments::DigiLocker account and Aadhaar-linked mobile",
        pay_tracks: "Track one::₹5 LPA\nTrack two::₹9 LPA",
        hiring_workflow:
          "Application\nResume shortlisting\nEnglish assessment\nTechnical assessment\nInterview\nOffer",
        salary: "₹5,00,000 to ₹9,00,000 per year, depending on your track",
      },
    ),
    code: "sample-capgemini",
  },
  {
    ...job(31, "Programmer Trainee", "Cognizant", "Full-time", "Chennai", 4, 20, ["Java", "SQL"], {
      important_dates: `Last date to apply: ${soon(-4)}`,
    }),
    code: "sample-closed",
  },
  job(
    1,
    "Associate Software Engineer",
    "Accenture",
    "Full-time",
    "Bengaluru, Hyderabad",
    4.5,
    0,
    ["Java", "SQL", "Data Structures", "Communication Skills"],
    {
      eligibility: "Batch::2026 and 2027\nExperience::Freshers can apply",
      important_dates: "Last date to apply: 10 Jan 2027",
      pay_tracks: "Associate::₹4.5 LPA\nAdvanced::₹6.5 LPA",
      hiring_workflow: "Apply online\nCognitive assessment\nTechnical assessment\nInterview\nOffer",
      responsibilities: "Build and test features\nFix bugs with your team",
      about_company: "A made-up company note for testing.",
      faqs: "Can I apply with backlogs?::Check the official notice.",
    },
  ),
  job(
    2,
    "Frontend Intern",
    "Brightleaf Labs",
    "Internship",
    "Remote",
    null,
    1,
    ["React.js", "JavaScript", "HTML5", "CSS3", "Git"],
    { work_mode: "Remote" },
  ),
  job(
    3,
    "Backend Engineer",
    "Northwind Systems",
    "Full-time",
    "Pune",
    12,
    2,
    ["Python / Java", "Django", "PostgreSQL", "AWS"],
    { min_qualifications: "3+ years of experience building APIs" },
  ),
  job(
    4,
    "Systems Engineer",
    "Infosys",
    "Full-time",
    "Pan India",
    3.6,
    4,
    ["Java", "Python", "SQL", "OOPs"],
    { eligibility: "Freshers" },
  ),
  job(
    5,
    "Data Analyst",
    "Corewise",
    "Full-time",
    "Bangalore",
    6,
    5,
    ["SQL", "Excel", "Power BI", "Python"],
    { work_mode: "Hybrid" },
  ),
  job(6, "Graduate Trainee", "Wipro", "Full-time", "Chennai, Kochi", 3.5, 6, [], {}),
  job(
    7,
    "Machine Learning Intern",
    "Tensorleaf",
    "Internship",
    "Hyderabad",
    null,
    9,
    ["Python", "Machine Learning", "NumPy", "Pandas"],
    { work_mode: "On-site" },
  ),
  job(
    8,
    "QA Engineer",
    "Cognizant",
    "Full-time",
    "Kolkata / Pune",
    4,
    11,
    ["Manual Testing", "Selenium", "Java", "SQL"],
    { eligibility: "Experience::0-1 years of experience" },
  ),
  job(
    9,
    "Technical Support Engineer",
    "HCLTech",
    "Full-time",
    "Noida",
    3.2,
    14,
    ["Networking", "Linux", "Communication"],
    { work_mode: "On-site" },
  ),
  job(
    10,
    "Full Stack Developer",
    "Kitebridge",
    "Full-time",
    "Gurgaon (Hybrid)",
    9,
    18,
    ["React", "Node.js", "MongoDB", "TypeScript"],
    {},
  ),
  job(
    11,
    "Digital Engineer",
    "TCS",
    "Full-time",
    "Multiple locations",
    7,
    20,
    ["Data Structures", "Java", "SQL", "Cloud"],
    { eligibility: "Freshers from 2026 and 2027" },
  ),
  ...Array.from({ length: 8 }, (_, i) =>
    job(
      12 + i,
      `Software Trainee, batch ${i + 1}`,
      "Capgemini",
      i % 3 ? "Full-time" : "Part-time",
      ["Mumbai", "Mumbai, Ahmedabad", "Mumbai, Jaipur", "Coimbatore, Indore"][i % 4],
      4 + (i % 3),
      25 + i * 3,
      ["C++", "SQL", "Git"],
      {},
    ),
  ),
];

JOBS.push(
  job(32, "Internship", "Infosys", "Internship", "Bengaluru", null, 1, ["Java", "SQL"]),
  job(33, "Specialist Programmer", "Infosys Limited", "Full-time", "Pune", 9.5, 9, ["Java"], {
    important_dates: `Last date to apply: ${soon(5)}`,
  }),
  // Closed, so Home must leave it out.
  job(34, "Operations Executive", "Infosys", "Full-time", "Pune", 3, 30, [], {
    important_dates: `Last date to apply: ${soon(-3)}`,
  }),
);

/** Made-up seniors, so the call cards can be seen in test mode. */
const SENIORS = [
  ["Meera (sample)", "Associate Engineer", "Accenture", 199],
  ["Arjun (sample)", "Systems Engineer", "Infosys", 149],
].map(([name, title, company, price_inr], i) => ({
  id: `senior-${i}`,
  name,
  title,
  company,
  price_inr,
  photo_url: null,
  proof_url: i ? null : "sample",
  approved: true,
  created_at: ago(i),
}));

const rows = (table: string): unknown[] => {
  const { profile } = getDb();
  if (table === "profiles") return profile ? [profile] : [];
  return table === "jobs" ? JOBS : table === "experts" ? SENIORS : [];
};

function query(table: string, one = false, only: [string, unknown][] = []): object {
  return new Proxy(() => {}, {
    get: (_t, key) => {
      if (key === "then") {
        // Only the jobs table is looked up by a value in test mode.
        const list = rows(table).filter(
          (r) =>
            table !== "jobs" || only.every(([k, v]) => (r as Record<string, unknown>)[k] === v),
        );
        const result = { data: one ? (list[0] ?? null) : list, error: null, count: list.length };
        return (done: (v: unknown) => unknown, fail?: (e: unknown) => unknown) =>
          Promise.resolve(result).then(done, fail);
      }
      if (key === "insert")
        return (row: Record<string, unknown>) => {
          if (table === "feedback") setDb({ feedback: [...getDb().feedback, row] });
          return query(table);
        };
      if (key === "eq" || key === "ilike")
        return (column: string, value: unknown) => query(table, one, [...only, [column, value]]);
      return () => query(table, one || key === "maybeSingle" || key === "single", only);
    },
  });
}

const invoke = async (name: string, options?: { body?: Record<string, unknown> }) => {
  if (name === "validate-coupon") {
    const { coupon_code, plan } = options?.body ?? {};
    if (coupon_code === "INFYTEST")
      return {
        data: plan === "infy" ? { valid: true, amount: 149 } : { valid: false },
        error: null,
      };
    const ok = coupon_code === "NANDHU_INSIGHTS" && plan === "season";
    return { data: ok ? { valid: true, amount: 499 } : { valid: false }, error: null };
  }
  return { data: null, error: null };
};

const channel = { on: () => channel, subscribe: () => channel, unsubscribe: () => {} };
export const supabase = {
  from: (table: string) => query(table),
  rpc: () => query("rpc"),
  functions: { invoke },
  channel: () => channel,
  removeChannel: () => {},
  auth: { getSession: async () => ({ data: { session: null } }) },
  storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
};
