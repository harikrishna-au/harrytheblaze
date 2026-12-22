/**
 * Scoring for the two free samples (/try/interview and /try/communication).
 * Plain rules that run in the browser: no AI and nothing is uploaded by us. The pages say so.
 */
export interface Check {
  id: string;
  label: string;
  ok: boolean;
  tip: string;
}

const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’']/g, "")
    .split(/[^a-z0-9+#]+/)
    .filter(Boolean);

const FILLERS = /\b(um+|uh+|basically|actually|you know|i mean|sort of|kind of)\b/gi;

/** Checks an answer to "Tell me about yourself" for the parts interviewers listen for. */
export function checkIntroduction(answer: string): {
  words: number;
  fillers: number;
  checks: Check[];
} {
  const count = words(answer).length;
  const fillers = (answer.match(FILLERS) ?? []).length;
  const has = (re: RegExp) => re.test(answer);
  return {
    words: count,
    fillers,
    checks: [
      {
        id: "length",
        label: "A good length, 60 to 170 words",
        ok: count >= 60 && count <= 170,
        tip:
          count > 170
            ? "Cut it to about a minute. Keep one project, not all of them."
            : "Add detail until it takes 30 to 60 seconds to say.",
      },
      {
        id: "study",
        label: "What you study",
        ok: has(
          /\b(b\.? ?tech|b\.?e\b|bachelor|m\.? ?tech|mca|bca|b\.? ?sc|m\.? ?sc|degree|engineering|college|university|final[- ]year|graduat\w*)/i,
        ),
        tip: "Say your degree, branch and year in one sentence.",
      },
      {
        id: "skill",
        label: "A named skill",
        ok: has(
          /\b(java|javascript|python|c\+\+|c programming|sql|html|css|react|node|spring|django|machine learning|data structures|dbms|cloud|aws|testing|git|excel|networking|embedded|matlab|autocad)\b/i,
        ),
        tip: "Name one or two technical skills you can answer questions on.",
      },
      {
        id: "project",
        label: "A project or internship",
        ok: has(/\b(project|internship|intern|hackathon|built|developed|designed|created)\b/i),
        tip: "Describe one project: the problem, then what it does.",
      },
      {
        id: "own-work",
        label: "What you did yourself",
        ok: has(
          /\bI(?:'ve| have)? (?:also |then |mainly |personally )?(built|wrote|developed|designed|created|led|implemented|tested|worked on|handled|improved|made|was responsible)\b/i,
        ),
        tip: "Use “I built” or “I tested”, so your own part is clear.",
      },
      {
        id: "goal",
        label: "Why this role",
        ok: has(
          /\b(looking for|want to|would like|excited|interested in|my goal|this role|opportunity|join|contribute|start my career)\b/i,
        ),
        tip: "End with one line on why you want this role.",
      },
    ],
  };
}

/** How much of `target` was said or typed, in order. Returns the words that were missed. */
export function matchWords(
  target: string,
  said: string,
): { matched: number; total: number; missed: string[] } {
  const a = words(target);
  const b = words(said);
  // Longest common subsequence, so one skipped word does not fail the rest of the sentence.
  const t = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const missed: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length) {
    if (j < b.length && a[i] === b[j]) {
      i++;
      j++;
    } else if (j < b.length && t[i][j + 1] >= t[i + 1][j]) j++;
    else missed.push(a[i++]);
  }
  return { matched: t[0][0], total: a.length, missed };
}

export const READ_SENTENCE =
  "The team finished the project early because everyone shared their progress each morning.";
export const LISTEN_SENTENCE = "Please send me the updated report before the meeting starts.";
export const GRAMMAR = [
  {
    q: "Each of the students ___ submitted the form.",
    options: ["have", "has", "are", "were"],
    answer: 1,
    why: "“Each” is singular, so it takes “has”.",
  },
  {
    q: "She has been working here ___ 2023.",
    options: ["for", "from", "since", "by"],
    answer: 2,
    why: "Use “since” with a starting point and “for” with a length of time.",
  },
  {
    q: "If I ___ earlier, I would have caught the bus.",
    options: ["left", "leave", "have left", "had left"],
    answer: 3,
    why: "An imagined past uses “had” with the past participle.",
  },
] as const;
