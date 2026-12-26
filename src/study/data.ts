import type { SkillId } from "@/lib/companies";
import type { QuestionType } from "./questionTypes";
import { DIAGNOSTIC_QUESTIONS } from "@/pages/plan/diagnostic";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";

export interface Question {
  id: string;
  prompt: string;
  code?: string;
  options: readonly string[];
  correctIndex: number;
  explanation: string;
  /** How it is shown, for questions in sets.ts. The older ones are in questionTypes.ts. */
  view?: QuestionType;
}

const q = (
  id: string,
  prompt: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  code?: string,
): Question => ({ id, prompt, options, correctIndex, explanation, code });

const EXTRA: Record<SkillId, Question[]> = {
  aptitude: [
    q(
      "a3",
      "A 150 m long train passes a pole in 10 seconds. What is its speed?",
      ["45 km/h", "54 km/h", "60 km/h", "72 km/h"],
      1,
      "150 ÷ 10 = 15 m/s, and 15 × 3.6 = 54 km/h.",
    ),
    q(
      "a4",
      "The average of five numbers is 24. One of them, 32, is removed. What is the average of the rest?",
      ["20", "22", "23", "26"],
      1,
      "The total is 120. 120 − 32 = 88, and 88 ÷ 4 = 22.",
    ),
    q(
      "a5",
      "An item bought for ₹400 is sold for ₹460. What is the profit percentage?",
      ["12%", "13%", "15%", "16%"],
      2,
      "The profit is ₹60, and 60 ÷ 400 = 15%.",
    ),
  ],
  reasoning: [
    q(
      "r3",
      "If CODE is written as DPEF, how is TEST written?",
      ["UFTU", "UFSU", "SDRS", "VGUV"],
      0,
      "Each letter moves forward by one: T→U, E→F, S→T, T→U.",
    ),
    q(
      "r4",
      "All engineers are graduates. Some graduates are singers. Which statement must be true?",
      [
        "Some engineers are singers",
        "All graduates are engineers",
        "Some singers are graduates",
        "No engineer is a singer",
      ],
      2,
      "“Some graduates are singers” also means some singers are graduates. The others may or may not be true.",
    ),
    q(
      "r5",
      "A is taller than B. C is shorter than B. D is taller than A. Who is second tallest?",
      ["A", "B", "C", "D"],
      0,
      "The order is D, A, B, C.",
    ),
  ],
  cognitive: [
    q(
      "c3",
      "Read this once, then answer without looking back: 7, 2, 9, 4. What is it in reverse?",
      ["4, 9, 2, 7", "4, 2, 9, 7", "7, 4, 9, 2", "4, 9, 7, 2"],
      0,
      "Reversed, 7, 2, 9, 4 becomes 4, 9, 2, 7.",
    ),
    q(
      "c4",
      "Which one is the largest?",
      ["3 × 7", "40 ÷ 2", "9 + 13", "30 − 9"],
      2,
      "They are 21, 20, 22 and 21.",
    ),
    q(
      "c5",
      "An arrow points up. It turns 90° clockwise, then 180°, then 90° anticlockwise. Where does it point?",
      ["Up", "Right", "Down", "Left"],
      2,
      "Up → right → left → down.",
    ),
  ],
  coding: [
    q(
      "d3",
      "What is the time complexity of binary search on n sorted items?",
      ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      1,
      "Each step halves the part left to search.",
    ),
    q(
      "d4",
      "Which structure removes the most recently added item first?",
      ["Queue", "Stack", "Linked list", "Heap"],
      1,
      "A stack is last in, first out.",
    ),
    q(
      "d5",
      "What does this pseudocode print?",
      ["8", "10", "16", "32"],
      2,
      "x doubles four times: 2, 4, 8, 16.",
      "x = 1\nrepeat 4 times:\n  x = x * 2\nprint x",
    ),
  ],
  english: [
    q(
      "e2",
      "Choose the correct sentence.",
      [
        "She is working here since 2022.",
        "She has been working here since 2022.",
        "She works here from since 2022.",
        "She was been working here since 2022.",
      ],
      1,
      "Use “has been working” for something that began in the past and is still going on.",
    ),
    q(
      "e3",
      "Fill the gap: She is responsible ___ testing the release.",
      ["of", "for", "to", "with"],
      1,
      "The phrase is “responsible for”.",
    ),
    q(
      "e4",
      "Which is closest in meaning to “concise”?",
      ["Long and detailed", "Short and clear", "Polite and formal", "Hard to follow"],
      1,
      "Concise means saying a lot in few words.",
    ),
    q(
      "e5",
      "Choose the correct reply: “Could you send the report by 5 pm?”",
      [
        "Yes, I will send it by 5 pm.",
        "Yes, I will sent it by 5 pm.",
        "Yes, I am send it till 5 pm.",
        "Yes, I would sending it by 5 pm.",
      ],
      0,
      "“Will” is followed by the base form of the verb, “send”.",
    ),
  ],
  interview: [
    q(
      "i2",
      "You are asked, “Tell me about yourself.” What works best?",
      [
        "Read your resume aloud",
        "Your course, one relevant project, and why this role",
        "Your family background and hobbies",
        "Ask them to read your resume",
      ],
      1,
      "A short answer linked to the role gives the interviewer something to ask about next.",
    ),
    q(
      "i3",
      "You do not know the answer to a technical question. What should you do?",
      [
        "Guess with confidence",
        "Stay silent",
        "Say what you do know and how you would work it out",
        "Change the topic",
      ],
      2,
      "Interviewers want to see how you think, and honesty builds trust.",
    ),
    q(
      "i4",
      "Which order suits “Tell me about a challenge you faced”?",
      [
        "Result, then blame, then excuse",
        "Situation, task, action, result",
        "Action only",
        "A list of your strengths",
      ],
      1,
      "The situation gives context, and the result shows what your action changed.",
    ),
    q(
      "i5",
      "What is a good question to ask at the end?",
      [
        "Did I pass?",
        "What does the first month look like for a new joiner?",
        "How many holidays are there?",
        "No questions",
      ],
      1,
      "It shows interest in the work itself.",
    ),
  ],
};

/** Five free questions for each skill. */
export const questionsFor = (skill: SkillId): Question[] => [
  ...DIAGNOSTIC_QUESTIONS.filter((x) => x.skill === skill),
  ...EXTRA[skill],
];

export const SHORT_LABEL: Record<SkillId, string> = {
  aptitude: "Aptitude",
  reasoning: "Reasoning",
  english: "Communication",
  coding: "Coding",
  cognitive: "Cognitive games",
  interview: "Interview",
};

export type PassId = "drive" | "season" | "infy";
/** Mirrors supabase/functions/_shared/plans.ts. Screens read prices with usePasses, which asks the server. */
export const PASSES: Record<PassId, { name: string; price: number; days: number; note: string }> = {
  drive: { name: "Drive Pass", price: 299, days: 60, note: "For one drive coming up" },
  season: { name: "Season Pass", price: 699, days: 180, note: "For several drives this season" },
  infy: { name: "Infy Pass", price: 199, days: 60, note: "Infosys only" },
};

/** Paid practice. Sections are the ones the live rounds have. */
export interface FullItem {
  id: string;
  skill: SkillId;
  /** Only for students preparing for this company, when set. */
  company?: string;
  name: string;
  what: string;
  sections: string[];
  /** What the student gets back at the end. */
  result: string;
  /** Where the practice itself opens. */
  to: string;
}

export const FULL_ITEMS: FullItem[] = [
  {
    id: "communication-accenture",
    to: "/game/communication",
    skill: "english",
    company: "accenture",
    name: "Accenture-style communication round",
    what: "The full spoken and written round, in one sitting.",
    sections: [
      "Conversation",
      "Listening comprehension",
      "Reading aloud",
      "Repeat sentences",
      "Fill in the blank",
      "Error correction",
      "Speaking on a topic",
      "Written email",
    ],
    result: "An AI score for each section, with what to fix.",
  },
  {
    id: "communication-cognizant",
    to: "/game/communication-p2",
    skill: "english",
    company: "cognizant",
    name: "Cognizant-style communication round",
    what: "Five spoken sections, in one sitting.",
    sections: [
      "Read the sentence",
      "Listen and repeat",
      "Spoken questions and answers",
      "Sentence rearrangement",
      "Story retelling",
    ],
    result: "An AI score for each section, with what to fix.",
  },
  {
    id: "communication-capgemini",
    to: "/game/communication-capgemini",
    skill: "english",
    company: "capgemini",
    name: "Capgemini-style communication round",
    what: "Spoken tasks and a business email, in one sitting.",
    sections: [
      "Read aloud",
      "Listen and repeat",
      "Sentence completion",
      "Error correction",
      "Speak on a topic",
      "Business email",
    ],
    result: "An AI score for each section, with what to fix.",
  },
  {
    id: "games",
    to: "/games",
    skill: "cognitive",
    name: "All cognitive game levels",
    what: "The harder levels, after the free ones.",
    sections: [
      "Matrix Flow, levels 3 to 6",
      "Hidden Maze, levels 3 to 6",
      "Balloon Math, every round",
    ],
    result: "Your score for each game.",
  },
  {
    id: "coding",
    to: "/coding-questions",
    skill: "coding",
    name: `All ${TOTAL_PROBLEMS} coding questions`,
    what: `The full list, sorted by topic. ${FREE_COUNT} are free.`,
    sections: [
      "Every topic from arrays to dynamic programming",
      "Easy, medium and hard",
      "Links to public problem pages",
      "Progress saved to your account",
    ],
    result: "Your solved count for each topic.",
  },
  {
    id: "interview",
    to: "/ai-interview",
    skill: "interview",
    name: "AI mock interview",
    what: "A spoken interview with questions based on your resume.",
    sections: ["HR interview", "Technical interview", "Follow-up questions on your answers"],
    result: "Written feedback at the end.",
  },
];

/** Free practice beyond the question set: the real games, samples and the code editor. */
export const FREE_EXTRAS: Partial<
  Record<SkillId, Array<{ to: string; name: string; what: string }>>
> = {
  cognitive: [
    {
      to: "/games",
      name: "Play the cognitive games",
      what: "Matrix Flow, Hidden Maze, Balloon Math and more, on the clock.",
    },
  ],
  english: [
    {
      to: "/try/communication",
      name: "Try a short speaking sample",
      what: "Listen, repeat and fix a sentence. No pass needed.",
    },
  ],
  interview: [
    {
      to: "/try/interview",
      name: "Answer one question out loud",
      what: "See what your introduction covers and what it misses.",
    },
  ],
  coding: [
    {
      to: "/everyday-india-coding",
      name: "Write and run code here",
      what: "50 original problems in a built-in editor.",
    },
  ],
};

/** The paid practice for a skill that fits this student's company. */
export const fullItemsFor = (skill: SkillId, company: string | null) => {
  const all = FULL_ITEMS.filter((x) => x.skill === skill);
  const mine = all.filter((x) => !x.company || x.company === company);
  return mine.length ? mine : all;
};

/** The one paid item worth showing a student on Home. */
export const mainFullItem = (company: string | null) =>
  FULL_ITEMS.find((x) => x.company && x.company === company) ??
  FULL_ITEMS.find((x) => x.id === (company === "infosys" ? "coding" : "interview"))!;
