import {
  SKILL_IDS,
  SKILLS,
  practiceFor,
  readiness,
  streak as calcStreak,
  type Company,
  type Ratings,
  type SkillId,
} from "@/lib/companies";

export interface DiagnosticQuestion {
  id: string;
  skill: SkillId;
  sectionLabel: string;
  prompt: string;
  code?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface DiagnosticRecord {
  takenAt: string;
  elapsedSeconds: number;
  overallAccuracy: number;
  baselineReadiness: number;
  perSkillPercent: Record<SkillId, number>;
  perSkillCorrect: Record<SkillId, { right: number; total: number }>;
}

export interface SavedPlan {
  company: string;
  drive: string;
  /** True while `drive` is our two-week assumption, not a date the student gave. */
  provisional?: boolean;
  start: string;
  ratings: Ratings;
  done: string[];
  diagnostic?: DiagnosticRecord;
}

export interface ReadinessSummary {
  baseline: number | null;
  current: number;
  delta: number;
  tier: "Foundation" | "Service-Ready" | "Product-Ready" | "Marquee-Ready";
  earnedBonus: number;
}

/**
 * Fifteen original, fast-paced questions covering all six placement skills in under 10 minutes.
 * Intentionally practical and rule-scored without AI or external calls.
 */
export const DIAGNOSTIC_QUESTIONS: DiagnosticQuestion[] = [
  // Quantitative aptitude (3)
  {
    id: "apt-1",
    skill: "aptitude",
    sectionLabel: "Aptitude",
    prompt:
      "A canteen raises tea prices by 25%, then offers a 20% student discount on the new price. Compared to the original price, the final price is:",
    options: ["4% higher", "Exact same (0% change)", "5% higher", "5% lower"],
    correctIndex: 1,
    explanation: "1.25 × 0.80 = 1.00, so the increases cancel out completely.",
  },
  {
    id: "apt-2",
    skill: "aptitude",
    sectionLabel: "Aptitude",
    prompt:
      "Rohan finishes formatting a report in 6 hours; Priya finishes the same report in 4 hours. Working together on separate sections, how long will they take?",
    options: ["2 hours 24 mins", "2 hours 30 mins", "3 hours", "5 hours"],
    correctIndex: 0,
    explanation: "Combined rate = 1/6 + 1/4 = 5/12 per hour -> 12/5 = 2.4 hours (2h 24m).",
  },
  {
    id: "apt-3",
    skill: "aptitude",
    sectionLabel: "Aptitude",
    prompt:
      "Two fair 6-sided dice are rolled together. What is the probability that the sum of the two numbers is at least 10?",
    options: ["1 / 12", "1 / 6", "1 / 9", "5 / 36"],
    correctIndex: 1,
    explanation: "Pairs >= 10: (4,6),(5,5),(6,4),(5,6),(6,5),(6,6) = 6/36 = 1/6.",
  },

  // Logical reasoning (3)
  {
    id: "rsn-1",
    skill: "reasoning",
    sectionLabel: "Reasoning",
    prompt: "Find the next number in the sequence: 3, 7, 15, 31, 63, ?",
    options: ["95", "115", "127", "129"],
    correctIndex: 2,
    explanation: "Each term follows (previous × 2) + 1: 63 × 2 + 1 = 127.",
  },
  {
    id: "rsn-2",
    skill: "reasoning",
    sectionLabel: "Reasoning",
    prompt:
      "In a row of 5 interns facing north: A is right of B, C sits between A and D, and E sits at the far left. Who sits in the middle?",
    options: ["A", "B", "C", "D"],
    correctIndex: 0,
    explanation:
      "Left to right is E, B, A, C, D (or A stays 3rd only if order is E-B-A-C-D), placing A in the middle.",
  },
  {
    id: "rsn-3",
    skill: "reasoning",
    sectionLabel: "Reasoning",
    prompt:
      "Is positive integer X divisible by 6?\nStatement I: X is divisible by 3.\nStatement II: X ends with an even digit.",
    options: [
      "Statement I alone is sufficient",
      "Statement II alone is sufficient",
      "Both statements together are needed",
      "Even both together are not enough",
    ],
    correctIndex: 2,
    explanation: "Divisible by 6 requires divisible by both 3 (Statement I) and 2 (Statement II).",
  },

  // Cognitive games & speed patterns (3)
  {
    id: "cog-1",
    skill: "cognitive",
    sectionLabel: "Cognitive",
    prompt:
      "Rule check: A token doubles on step 1, drops by 3 on step 2, and reverses sign on step 3. Starting with 5, what is the final value?",
    options: ["-7", "-13", "7", "13"],
    correctIndex: 0,
    explanation: "5 -> 10 (step 1) -> 7 (step 2) -> -7 (step 3).",
  },
  {
    id: "cog-2",
    skill: "cognitive",
    sectionLabel: "Cognitive",
    prompt: "Spot the fastest valid pair that keeps the expression true: ( ? × 4 ) - 6 = 18",
    options: ["4", "5", "6", "7"],
    correctIndex: 2,
    explanation: "6 × 4 = 24, and 24 - 6 = 18.",
  },
  {
    id: "cog-3",
    skill: "cognitive",
    sectionLabel: "Cognitive",
    prompt:
      "In a 3×3 pattern grid, Row 1 rotates 90° clockwise each column, Row 2 rotates 90° counter-clockwise. If Cell(2,1) points UP (↑), where does Cell(2,3) point?",
    options: ["UP (↑)", "DOWN (↓)", "LEFT (←)", "RIGHT (→)"],
    correctIndex: 1,
    explanation: "Two counter-clockwise 90° turns rotate UP -> LEFT -> DOWN.",
  },

  // Coding fundamentals (3)
  {
    id: "cod-1",
    skill: "coding",
    sectionLabel: "Coding",
    prompt: "What does this JavaScript snippet return for [4, 1, 7, 1, 4]?",
    code: `function solve(nums) {
  let ans = 0;
  for (const n of nums) ans ^= n;
  return ans;
}`,
    options: ["0", "4", "7", "17"],
    correctIndex: 2,
    explanation: "XOR cancels every paired number (4^4=0, 1^1=0), leaving the single 7.",
  },
  {
    id: "cod-2",
    skill: "coding",
    sectionLabel: "Coding",
    prompt:
      "You need to find if any two ticket prices in a sorted array of 100,000 items add up to X, using O(1) extra memory. Best approach?",
    options: [
      "Two nested loops — O(n²)",
      "Hash map storing seen values — O(n) space",
      "Two pointers from left and right ends — O(n) time, O(1) space",
      "Sort again and scan linearly",
    ],
    correctIndex: 2,
    explanation:
      "Since the array is already sorted, two pointers solve it in O(n) time and O(1) space.",
  },
  {
    id: "cod-3",
    skill: "coding",
    sectionLabel: "Coding",
    prompt: "Why does `arr.slice(1)` inside a recursive call slow down large inputs?",
    code: `function sum(arr) {
  if (arr.length === 0) return 0;
  return arr[0] + sum(arr.slice(1));
}`,
    options: [
      "slice modifies the original array in place",
      "Each call copies remaining elements, making time O(n²)",
      "JavaScript does not allow recursion on arrays",
      "slice skips index 0 forever and loops infinitely",
    ],
    correctIndex: 1,
    explanation:
      "Copying n-1, n-2, ... elements takes O(n²) total time and memory; passing an index keeps it O(n).",
  },

  // English & communication (2)
  {
    id: "eng-1",
    skill: "english",
    sectionLabel: "Communication",
    prompt: "Choose the clearest, error-free sentence for an interview email or response:",
    options: [
      "Neither the manager nor the developers was aware about the outage.",
      "Neither the manager nor the developers were aware of the outage.",
      "Neither the manager or the developers were aware for the outage.",
      "Neither the manager nor developers was aware of the outage.",
    ],
    correctIndex: 1,
    explanation:
      'With "neither...nor", the verb matches the nearer plural noun ("developers were"), and "aware of" is standard.',
  },
  {
    id: "eng-2",
    skill: "english",
    sectionLabel: "Communication",
    prompt:
      "A recruiter asks during a speaking round: 'Tell me about a mistake you fixed quickly.' Which opener is strongest in 20 seconds?",
    options: [
      "I always work hard and rarely make mistakes because I double check everything.",
      "Sure. In my semester project, a wrong API route broke checkout—I traced logs, fixed it in 15 mins, and added a test so it stayed fixed.",
      "Last year my team had communication problems and nobody updated the spreadsheet until the morning of submission.",
      "Can you repeat the question? Mistakes happen to everyone in coding.",
    ],
    correctIndex: 1,
    explanation:
      "Concise, owns the issue, states the exact action taken, and finishes with the outcome.",
  },

  // Technical & HR interview readiness (1)
  {
    id: "int-1",
    skill: "interview",
    sectionLabel: "Interview",
    prompt:
      "In a technical interview, you realise mid-way that your brute-force approach exceeds the time limit. What should you do?",
    options: [
      "Keep writing it silently and hope tests don't check large inputs",
      "Erase everything without explaining and freeze",
      "State the complexity bottleneck out loud, then walk through how hashing or sorting optimizes it",
      "Say you only know Python syntax for this question",
    ],
    correctIndex: 2,
    explanation:
      "Interviewers value spotting bottlenecks early and collaborating out loud toward the optimal approach.",
  },
];

function scoreToRating(pct: number): number {
  if (pct >= 90) return 5;
  if (pct >= 67) return 4;
  if (pct >= 34) return 3;
  if (pct >= 1) return 2;
  return 1;
}

export function evaluateDiagnostic(
  company: Company,
  answers: Record<string, number>,
  elapsedSeconds: number,
): { ratings: Ratings; diagnostic: DiagnosticRecord } {
  const counts = Object.fromEntries(SKILL_IDS.map((s) => [s, { right: 0, total: 0 }])) as Record<
    SkillId,
    { right: number; total: number }
  >;

  let totalRight = 0;
  for (const q of DIAGNOSTIC_QUESTIONS) {
    counts[q.skill].total += 1;
    if (answers[q.id] === q.correctIndex) {
      counts[q.skill].right += 1;
      totalRight += 1;
    }
  }

  const perSkillPercent = {} as Record<SkillId, number>;
  const ratings = {} as Ratings;
  for (const skill of SKILL_IDS) {
    const { right, total } = counts[skill];
    const pct = total > 0 ? Math.round((right / total) * 100) : 50;
    perSkillPercent[skill] = pct;
    ratings[skill] = scoreToRating(pct);
  }

  const overallAccuracy = Math.round((totalRight / DIAGNOSTIC_QUESTIONS.length) * 100);
  const baselineReadiness = readiness(company, ratings);

  return {
    ratings,
    diagnostic: {
      takenAt: new Date().toISOString().slice(0, 10),
      elapsedSeconds: Math.max(1, Math.round(elapsedSeconds)),
      overallAccuracy,
      baselineReadiness,
      perSkillPercent,
      perSkillCorrect: counts,
    },
  };
}

export function readinessTier(score: number): ReadinessSummary["tier"] {
  if (score >= 85) return "Marquee-Ready";
  if (score >= 70) return "Product-Ready";
  if (score >= 45) return "Service-Ready";
  return "Foundation";
}

export function summarizeReadiness(
  company: Company,
  saved: Pick<SavedPlan, "ratings" | "done" | "diagnostic">,
  today: string,
): ReadinessSummary {
  const base = readiness(company, saved.ratings);
  const planStreak = calcStreak(saved.done, today);
  const earnedBonus = Math.min(15, Math.round(saved.done.length * 1.5) + Math.min(5, planStreak));
  const current = Math.min(100, base + earnedBonus);
  const baseline = saved.diagnostic?.baselineReadiness ?? null;
  const delta = baseline === null ? 0 : current - baseline;

  return {
    baseline,
    current,
    delta,
    tier: readinessTier(current),
    earnedBonus,
  };
}

export function weakestActionSummary(company: Company, ratings: Ratings) {
  return SKILL_IDS.map((skill) => ({
    skill,
    label: SKILLS[skill].label,
    to: practiceFor(skill, company.id).to,
    weight: company.weight[skill] ?? 1,
    rating: ratings[skill] ?? 3,
  }))
    .filter((x) => x.rating < 5)
    .sort((a, b) => b.weight * (5 - b.rating) - a.weight * (5 - a.rating));
}
