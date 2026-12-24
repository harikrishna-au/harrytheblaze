/** How a question is shown next to its text. The question, options and answers stay in data.ts and diagnostic.ts. */
export type Figure =
  /** Values worked through in order. "?" is the unknown. */
  | { kind: "flow"; steps: string[] }
  | { kind: "facts"; items: [label: string, value: string][] }
  /** Text with one ___ that shows the chosen option. */
  | { kind: "blank"; text: string }
  | { kind: "series"; items: string[] }
  | { kind: "cipher"; from: string; to: string; word: string }
  /** Statements or clues that belong to the question. */
  | { kind: "clues"; items: string[] }
  | { kind: "quote"; text: string }
  /** Shown first, then hidden before the options appear. */
  | { kind: "memory"; items: string[] }
  | { kind: "turns"; items: string[] };

export interface QuestionType {
  type: string;
  /** The question on its own, when the figure already carries the rest of the prompt. */
  ask?: string;
  figure?: Figure;
}

export const QUESTION_TYPES: Record<string, QuestionType> = {
  "apt-1": {
    type: "Percentages",
    figure: { kind: "flow", steps: ["Original price", "+25%", "−20%", "?"] },
  },
  "apt-2": {
    type: "Time and work",
    figure: {
      kind: "facts",
      items: [
        ["Rohan alone", "6 h"],
        ["Priya alone", "4 h"],
        ["Together", "?"],
      ],
    },
  },
  a3: {
    type: "Speed and distance",
    figure: {
      kind: "facts",
      items: [
        ["Length", "150 m"],
        ["Time", "10 s"],
        ["Speed", "?"],
      ],
    },
  },
  a4: {
    type: "Averages",
    figure: {
      kind: "facts",
      items: [
        ["Average of 5", "24"],
        ["Removed", "32"],
        ["Average of 4", "?"],
      ],
    },
  },
  a5: {
    type: "Profit and loss",
    figure: {
      kind: "facts",
      items: [
        ["Bought for", "₹400"],
        ["Sold for", "₹460"],
        ["Profit", "?"],
      ],
    },
  },

  "rsn-1": {
    type: "Number series",
    ask: "Find the next number in the sequence.",
    figure: { kind: "series", items: ["3", "7", "15", "31", "63", "?"] },
  },
  "rsn-3": {
    type: "Data sufficiency",
    ask: "Is positive integer X divisible by 6?",
    figure: {
      kind: "clues",
      items: ["Statement I: X is divisible by 3.", "Statement II: X ends with an even digit."],
    },
  },
  r3: {
    type: "Coding and decoding",
    figure: { kind: "cipher", from: "CODE", to: "DPEF", word: "TEST" },
  },
  r4: {
    type: "Syllogism",
    ask: "Which statement must be true?",
    figure: {
      kind: "clues",
      items: ["All engineers are graduates.", "Some graduates are singers."],
    },
  },
  r5: {
    type: "Ordering",
    ask: "Who is second tallest?",
    figure: {
      kind: "clues",
      items: ["A is taller than B.", "C is shorter than B.", "D is taller than A."],
    },
  },

  "cog-1": {
    type: "Rule check",
    ask: "A token doubles on step 1, drops by 3 on step 2, and reverses sign on step 3. Starting with 5, what is the final value?",
    figure: { kind: "flow", steps: ["5", "Double", "−3", "Reverse sign", "?"] },
  },
  "cog-2": {
    type: "Missing number",
    ask: "Which number keeps the expression true?",
    figure: { kind: "blank", text: "( ___ × 4 ) − 6 = 18" },
  },
  c3: {
    type: "Memory",
    ask: "What is it in reverse?",
    figure: { kind: "memory", items: ["7", "2", "9", "4"] },
  },
  c4: { type: "Quick compare" },
  c5: {
    type: "Direction",
    figure: { kind: "turns", items: ["90° clockwise", "180°", "90° anticlockwise"] },
  },

  "cod-1": { type: "Read the code" },
  "cod-2": { type: "Best approach" },
  d3: { type: "Complexity" },
  d4: { type: "Data structures" },
  d5: { type: "Read the code" },

  "eng-1": { type: "Error-free sentence" },
  e2: { type: "Error-free sentence" },
  e3: {
    type: "Fill the gap",
    ask: "Fill the gap.",
    figure: { kind: "blank", text: "She is responsible ___ testing the release." },
  },
  e4: { type: "Word meaning" },
  e5: {
    type: "Choose the reply",
    ask: "Choose the correct reply.",
    figure: { kind: "quote", text: "Could you send the report by 5 pm?" },
  },

  "int-1": { type: "Technical interview" },
  i2: {
    type: "HR interview",
    ask: "You are asked this. What works best?",
    figure: { kind: "quote", text: "Tell me about yourself." },
  },
  i3: { type: "Technical interview" },
  i4: {
    type: "HR interview",
    ask: "Which order suits this question?",
    figure: { kind: "quote", text: "Tell me about a challenge you faced." },
  },
  i5: { type: "HR interview" },
};

export const typeOf = (q: { id: string; view?: QuestionType }): QuestionType =>
  q.view ?? QUESTION_TYPES[q.id] ?? { type: "" };
