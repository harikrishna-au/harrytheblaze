import { SKILL_IDS, daysBetween, type Company, type SkillId } from "@/lib/companies";
import { questionsFor, type Question } from "./data";
import type { QuestionType } from "./questionTypes";

/**
 * One sitting of five questions on one topic. Every skill has a free warm-up, one free topic set and two with
 * a pass. The four written skills have a fifth, exam-style set, also with a pass.
 */
export interface PracticeSet {
  id: string;
  skill: SkillId;
  title: string;
  what: string;
  free: boolean;
  /** Our own questions in the style of the written tests. Never copied from a paper. */
  exam?: boolean;
  questions: Question[];
}

type Row = [
  prompt: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  extra?: { code?: string; view?: Partial<QuestionType> },
];
const memory = (...items: string[]): Partial<QuestionType> => ({
  figure: { kind: "memory", items },
});

const set = (
  id: string,
  skill: SkillId,
  title: string,
  what: string,
  free: boolean,
  rows: Row[],
): PracticeSet => ({
  id,
  skill,
  title,
  what,
  free,
  questions: rows.map(([prompt, options, correctIndex, explanation, extra], i) => ({
    id: `${id}-${i + 1}`,
    prompt,
    options,
    correctIndex,
    explanation,
    code: extra?.code,
    view: { type: title, ...extra?.view },
  })),
});

const exam = (id: string, skill: SkillId, what: string, rows: Row[]): PracticeSet => ({
  ...set(id, skill, "Exam style", what, false, rows),
  exam: true,
});

const TOPICS: PracticeSet[] = [
  // ── Aptitude ──
  set("apt-percent", "aptitude", "Percentages and profit", "Discounts, profit and shares", true, [
    [
      "35% of a number is 84. What is the number?",
      ["220", "240", "260", "280"],
      1,
      "84 ÷ 0.35 = 240.",
    ],
    [
      "A price rises by 20% and then falls by 20%. What is the overall change?",
      ["No change", "2% lower", "4% higher", "4% lower"],
      3,
      "1.2 × 0.8 = 0.96, so the price ends 4% lower.",
    ],
    [
      "A shopkeeper marks goods 40% above cost and gives a 25% discount. What is the profit?",
      ["5%", "10%", "15%", "20%"],
      0,
      "1.4 × 0.75 = 1.05, which is 5% above cost.",
    ],
    [
      "A earns 25% more than B. By what percentage does B earn less than A?",
      ["15%", "25%", "20%", "30%"],
      2,
      "If B earns 100, A earns 125. The gap of 25 is 20% of 125.",
    ],
    [
      "In a two-candidate election, the winner gets 60% of the votes and wins by 240 votes. How many votes were cast?",
      ["1,000", "1,200", "1,400", "1,600"],
      1,
      "The gap is 60% − 40% = 20% of the votes. 240 ÷ 0.2 = 1,200.",
    ],
  ]),
  set("apt-work", "aptitude", "Time, work and speed", "Pipes, trains and teamwork", false, [
    [
      "A finishes a job in 12 days and B in 18 days. How long do they take together?",
      ["6 days", "7.2 days", "7.5 days", "9 days"],
      1,
      "Together they do 1/12 + 1/18 = 5/36 a day, and 36 ÷ 5 = 7.2.",
    ],
    [
      "A car goes to a town at 60 km/h and returns the same way at 40 km/h. What is its average speed?",
      ["48 km/h", "50 km/h", "52 km/h", "45 km/h"],
      0,
      "Average speed = 2 × 60 × 40 ÷ (60 + 40) = 48. The slower leg takes longer, so it is not 50.",
    ],
    [
      "A pipe fills a tank in 6 hours. A leak empties the full tank in 10 hours. With both, how long does filling take?",
      ["10 hours", "12 hours", "15 hours", "20 hours"],
      2,
      "Each hour, 1/6 − 1/10 = 1/15 of the tank fills.",
    ],
    [
      "Two trains, 120 m and 180 m long, move towards each other at 50 km/h and 58 km/h. How long do they take to cross?",
      ["8 seconds", "12 seconds", "15 seconds", "10 seconds"],
      3,
      "The closing speed is 108 km/h = 30 m/s. 300 m ÷ 30 = 10 seconds.",
    ],
    [
      "15 workers finish a wall in 24 days. How many workers are needed to finish it in 18 days?",
      ["18", "20", "22", "24"],
      1,
      "The work is 15 × 24 = 360 worker-days, and 360 ÷ 18 = 20.",
    ],
  ]),
  set("apt-numbers", "aptitude", "Numbers and chance", "Remainders, ratios, probability", false, [
    [
      "What is the remainder when 7⁴ is divided by 5?",
      ["1", "2", "3", "4"],
      0,
      "7 leaves 2, so 7⁴ leaves the same as 2⁴ = 16, which leaves 1.",
    ],
    [
      "Three bells ring every 12, 18 and 30 minutes. They ring together now. After how many minutes do they next ring together?",
      ["90", "120", "180", "360"],
      2,
      "The LCM of 12, 18 and 30 is 180.",
    ],
    [
      "Two fair dice are rolled. What is the probability that the total is 8?",
      ["1/6", "5/36", "7/36", "1/9"],
      1,
      "(2,6), (3,5), (4,4), (5,3) and (6,2) are 5 of the 36 outcomes.",
    ],
    [
      "How many different arrangements can be made from the letters of LEVEL?",
      ["20", "60", "120", "30"],
      3,
      "There are 5! ÷ (2! × 2!) = 30, because L and E each appear twice.",
    ],
    [
      "Boys and girls in a class are in the ratio 3 : 5. After 12 more boys join, the ratio is 3 : 4. How many girls are there?",
      ["60", "72", "80", "96"],
      2,
      "(3x + 12) ÷ 5x = 3/4 gives x = 16, so there are 5 × 16 = 80 girls.",
    ],
  ]),
  // ── Reasoning ──
  set(
    "rsn-series",
    "reasoning",
    "Series and odd one out",
    "Spot the rule, then the next step",
    true,
    [
      [
        "What comes next: 2, 6, 12, 20, 30, ?",
        ["38", "40", "42", "44"],
        2,
        "The gaps grow by 2: 4, 6, 8, 10, then 12.",
      ],
      [
        "What comes next: 5, 11, 23, 47, ?",
        ["94", "95", "96", "97"],
        1,
        "Each number is double the last plus 1: 47 × 2 + 1 = 95.",
      ],
      [
        "What comes next: Z, W, T, Q, ?",
        ["N", "O", "M", "P"],
        0,
        "Each letter moves back three places: Q → P → O → N.",
      ],
      [
        "What comes next: 1, 1, 2, 3, 5, 8, ?",
        ["11", "12", "15", "13"],
        3,
        "Each number is the sum of the two before it: 5 + 8 = 13.",
      ],
      [
        "Which one does not belong: 27, 64, 125, 144?",
        ["27", "64", "125", "144"],
        3,
        "27, 64 and 125 are cubes. 144 is a square, 12 × 12.",
      ],
    ],
  ),
  set("rsn-people", "reasoning", "People and places", "Family, seating and directions", false, [
    [
      "Pointing to a photo, Ravi says, “She is the daughter of my father’s father’s only son.” Who is she to Ravi?",
      ["Sister", "Cousin", "Aunt", "Mother"],
      0,
      "His father’s father’s only son is Ravi’s own father, so she is his sister.",
    ],
    [
      "A is B’s brother. B is C’s mother. D is C’s father. How is A related to D?",
      ["Brother", "Uncle", "Brother-in-law", "Father-in-law"],
      2,
      "B and D are C’s parents, and A is the brother of D’s wife.",
    ],
    [
      "Five friends sit in a row facing you. T is at the left end and R at the right end. P is just left of Q. S sits between Q and R. Who is in the middle?",
      ["P", "Q", "S", "T"],
      1,
      "The only order that fits is T, P, Q, S, R.",
    ],
    [
      "Meera walks 4 km north, turns right and walks 3 km. How far is she from the start in a straight line?",
      ["5 km", "6 km", "7 km", "1 km"],
      0,
      "The two walks make a right angle, so the distance is √(16 + 9) = 5.",
    ],
    [
      "What is the smaller angle between the hands of a clock at 3:30?",
      ["60°", "90°", "105°", "75°"],
      3,
      "The hour hand is at 105° and the minute hand at 180°. The gap is 75°.",
    ],
  ]),
  set(
    "rsn-logic",
    "reasoning",
    "Statements and logic",
    "What must be true, and what is enough",
    false,
    [
      [
        "All roses are flowers. No flower is a stone. What must be true?",
        [
          "Some roses are stones",
          "No rose is a stone",
          "All flowers are roses",
          "Some stones are flowers",
        ],
        1,
        "Every rose is a flower, and flowers are never stones.",
      ],
      [
        "If it rains, the match is cancelled. The match was not cancelled. What follows?",
        ["It rained", "It rained a little", "It did not rain", "The match was delayed"],
        2,
        "Rain would have cancelled the match, so there was no rain.",
      ],
      [
        "Is x greater than y? Statement I: x + y = 10. Statement II: x − y = 2. Which is enough?",
        ["I alone", "II alone", "Both are needed", "Neither is enough"],
        1,
        "II says x is 2 more than y. I allows either to be larger.",
      ],
      [
        "In a code, MANGO is 5 and GRAPES is 6. What is PINEAPPLE?",
        ["7", "8", "9", "10"],
        2,
        "The code is the number of letters. PINEAPPLE has 9.",
      ],
      [
        "“Buses run late on Mondays, so leave early on Mondays.” What does the speaker assume?",
        [
          "Leaving early can make up for the delay",
          "Buses run late every day",
          "Nobody travels on Mondays",
          "Trains are always on time",
        ],
        0,
        "The advice only makes sense if leaving early helps.",
      ],
    ],
  ),
  // ── Communication ──
  set(
    "eng-grammar",
    "english",
    "Grammar that gets tested",
    "Agreement, tense and prepositions",
    true,
    [
      [
        "Each of the students ___ a laptop.",
        ["have", "has", "are having", "were having"],
        1,
        "“Each” is singular, so it takes “has”.",
      ],
      [
        "If I ___ you, I would take the offer.",
        ["am", "was being", "were", "will be"],
        2,
        "An imagined situation uses “were” with every subject.",
      ],
      [
        "Find the mistake: “The manager, along with his team, are visiting the client.”",
        [
          "“along with” should be “along”",
          "“visiting” should be “visit”",
          "No mistake",
          "“are” should be “is”",
        ],
        3,
        "The subject is “the manager”, which is singular. “Along with his team” does not change it.",
      ],
      [
        "She is good ___ solving problems.",
        ["at", "in", "on", "with"],
        0,
        "The phrase is “good at” an activity.",
      ],
      [
        "Choose the passive form of “The team completed the project.”",
        [
          "The project is completed by the team.",
          "The project has completed the team.",
          "The project was completed by the team.",
          "The project completed by the team.",
        ],
        2,
        "The past tense “completed” becomes “was completed”.",
      ],
    ],
  ),
  set("eng-words", "english", "Words in use", "Meanings, opposites and linking words", false, [
    [
      "Which word is closest in meaning to “reluctant”?",
      ["Eager", "Unwilling", "Careless", "Certain"],
      1,
      "Someone reluctant does not really want to do it.",
    ],
    [
      "Which word is the opposite of “transparent”?",
      ["Clear", "Fragile", "Bright", "Opaque"],
      3,
      "You can see through something transparent, but not through something opaque.",
    ],
    [
      "The new rule will ___ every student.",
      ["affect", "effect", "effort", "afford"],
      0,
      "“Affect” is the verb. “Effect” is usually the noun: the effect of the rule.",
    ],
    [
      "“They called off the meeting.” What happened to the meeting?",
      ["It was moved to later", "It was cancelled", "It was held by phone", "It started early"],
      1,
      "“Call off” means cancel. “Put off” means move to later.",
    ],
    [
      "The report was short, ___ it covered every point.",
      ["because", "so", "yet", "unless"],
      2,
      "The second half is a surprise after the first, so a word of contrast fits.",
    ],
  ]),
  set("eng-email", "english", "Emails at work", "Subject lines, tone and order", false, [
    [
      "Which subject line is best for a leave request?",
      ["Hi", "Urgent!!!", "Leave request: 12 and 13 March", "Please read this"],
      2,
      "The reader knows what you want and when before opening it.",
    ],
    [
      "You do not know the reader’s name. Which opening fits a formal email?",
      ["Hey there,", "Dear Hiring Team,", "To you,", "Yo,"],
      1,
      "It is polite and still says who it is for.",
    ],
    [
      "Which request is both clear and polite?",
      [
        "Could you please share the file by Friday?",
        "Send the file.",
        "I need the file now.",
        "File??",
      ],
      0,
      "It asks politely and gives a date.",
    ],
    [
      "Which order works best for a short formal email?",
      [
        "Details, greeting, request, sign-off",
        "Sign-off, purpose, greeting, details",
        "Request, details, sign-off, greeting",
        "Greeting, purpose, details, request, sign-off",
      ],
      3,
      "The reader learns why you are writing first, and what to do last.",
    ],
    [
      "You will miss a deadline. Which line is best?",
      [
        "Sorry, it is not my fault.",
        "I need one more day. I will send it by 5 pm tomorrow.",
        "It will be late.",
        "I will send it when I can.",
      ],
      1,
      "It says what changed and gives a new time the reader can plan around.",
    ],
  ]),
  // ── Coding ──
  set("cod-output", "coding", "Read the output", "Trace short programs by hand", true, [
    [
      "What does this pseudocode print?",
      ["6", "9", "10", "15"],
      1,
      "Only the odd values are added: 1 + 3 + 5 = 9.",
      { code: "total = 0\nfor i = 1 to 5:\n  if i % 2 == 1:\n    total = total + i\nprint total" },
    ],
    [
      "What does this pseudocode print?",
      ["cba", "abc", "c", "bca"],
      0,
      "Each letter goes in front of what is already there, so the word is reversed.",
      { code: 'word = "abc"\nresult = ""\nfor ch in word:\n  result = ch + result\nprint result' },
    ],
    [
      "What does this pseudocode print?",
      ["5 3", "8 3", "8 5", "3 5"],
      3,
      "a becomes 8, b becomes 5 and a becomes 3. The two values are swapped without a third variable.",
      { code: "a = 5\nb = 3\na = a + b\nb = a - b\na = a - b\nprint a, b" },
    ],
    [
      "What does this pseudocode print?",
      ["24", "60", "120", "720"],
      2,
      "The function works out 5 × 4 × 3 × 2 × 1 = 120.",
      { code: "function f(n):\n  if n <= 1: return 1\n  return n * f(n - 1)\nprint f(5)" },
    ],
    [
      "Positions start at 0. What does this pseudocode print?",
      ["8", "12", "10", "14"],
      1,
      "list[1] is 4 and list[3] is 8.",
      { code: "list = [2, 4, 6, 8]\nprint list[1] + list[3]" },
    ],
  ]),
  set(
    "cod-structures",
    "coding",
    "Data structures",
    "Pick the right one and know its cost",
    false,
    [
      [
        "You need to check quickly, again and again, whether a value was seen before. Which structure fits best?",
        ["Sorted array", "Linked list", "Hash set", "Queue"],
        2,
        "A hash set answers “have I seen this?” in constant time on average.",
      ],
      [
        "A loop that runs n times sits inside another loop that runs n times. What is the time complexity?",
        ["O(n²)", "O(n)", "O(n log n)", "O(2ⁿ)"],
        0,
        "The inner work runs n × n times.",
      ],
      [
        "Which structure does breadth-first search use to hold the nodes to visit next?",
        ["Stack", "Queue", "Heap", "Hash map"],
        1,
        "First in, first out keeps the search moving level by level.",
      ],
      [
        "An in-order walk of a binary search tree visits the values in what order?",
        ["Level by level", "Largest first", "Order of insertion", "Smallest to largest"],
        3,
        "Left child, node, right child gives sorted order.",
      ],
      [
        "Which sort takes O(n log n) time even in the worst case?",
        ["Quick sort", "Bubble sort", "Merge sort", "Insertion sort"],
        2,
        "Merge sort always halves the list. A plain quick sort can drop to O(n²).",
      ],
    ],
  ),
  set("cod-sql", "coding", "SQL and OOP", "The theory questions in technical rounds", false, [
    [
      "Which clause filters groups after GROUP BY?",
      ["WHERE", "HAVING", "ORDER BY", "LIMIT"],
      1,
      "WHERE filters rows before grouping. HAVING filters the groups.",
    ],
    [
      "What does a LEFT JOIN return?",
      [
        "Every row from the left table, with matches from the right where they exist",
        "Only rows that match in both tables",
        "Every row from the right table",
        "Only rows with no match",
      ],
      0,
      "Left rows without a match still appear, with NULL for the right table’s columns.",
    ],
    [
      "What is true of a primary key?",
      ["It can repeat", "It can be NULL", "It is always a number", "It is unique and never NULL"],
      3,
      "It has to identify exactly one row.",
    ],
    [
      "A child class writes its own version of a method it got from its parent. What is this called?",
      ["Overloading", "Encapsulation", "Overriding", "Abstraction"],
      2,
      "Overriding replaces an inherited method. Overloading is the same name with different parameters.",
    ],
    [
      "A class keeps its data private and offers methods to change it. Which idea is this?",
      ["Inheritance", "Encapsulation", "Polymorphism", "Recursion"],
      1,
      "The data can only change through code the class controls.",
    ],
  ]),
  // ── Cognitive ──
  set("cog-speed", "cognitive", "Speed maths", "Quick sums without paper", true, [
    [
      "Which one is closest to 50?",
      ["19 + 28", "6 × 8", "104 ÷ 2", "7 × 7"],
      3,
      "They are 47, 48, 52 and 49.",
    ],
    [
      "What is 48 ÷ 6 × 3?",
      ["2.67", "16", "24", "32"],
      2,
      "Work left to right: 48 ÷ 6 = 8, and 8 × 3 = 24.",
    ],
    [
      "Which fraction is the smallest?",
      ["5/8", "2/3", "7/10", "3/4"],
      0,
      "They are 0.625, about 0.667, 0.7 and 0.75.",
    ],
    [
      "What is 15 + 27 − 12 + 5?",
      ["33", "35", "37", "45"],
      1,
      "15 + 27 = 42, 42 − 12 = 30, and 30 + 5 = 35.",
    ],
    [
      "Which number goes in the gap: ___ × 7 + 4 = 60?",
      ["6", "7", "8", "9"],
      2,
      "60 − 4 = 56, and 56 ÷ 7 = 8.",
      {
        view: {
          figure: { kind: "blank", text: "___ × 7 + 4 = 60" },
          ask: "Which number goes in the gap?",
        },
      },
    ],
  ]),
  set("cog-patterns", "cognitive", "Patterns and rules", "Find the rule, then use it", false, [
    [
      "Every row follows one rule: 4, 7, 11. Then 6, 5, 11. Then 9, 8, ?",
      ["15", "16", "18", "17"],
      3,
      "The third number is the sum of the first two.",
    ],
    [
      "What comes next: triangle, square, pentagon, ?",
      ["Circle", "Hexagon", "Octagon", "Star"],
      1,
      "Each shape has one more side: 3, 4, 5, then 6.",
    ],
    [
      "A clock hand points to 12, then 4, then 8. Where does it point next?",
      ["10", "11", "12", "2"],
      2,
      "It moves four places each time, so it comes back to 12.",
    ],
    [
      "If ▲ = 3 and ■ = 5, what is ▲ + ■ × ▲?",
      ["18", "24", "21", "15"],
      0,
      "Multiply first: 5 × 3 = 15, then add 3.",
    ],
    [
      "What comes next: A1, B2, C3, ?",
      ["E4", "D3", "E5", "D4"],
      3,
      "The letter and the number both move forward by one.",
    ],
  ]),
  set("cog-memory", "cognitive", "Memory", "Look once, then answer", false, [
    [
      "Remember the order: Blue, Red, Green, Yellow. Which colour came right after red?",
      ["Blue", "Green", "Yellow", "Red"],
      1,
      "The order was blue, red, green, yellow.",
      {
        view: {
          ask: "Which colour came right after red?",
          ...memory("Blue", "Red", "Green", "Yellow"),
        },
      },
    ],
    [
      "Remember the numbers: 8, 3, 6, 1, 9. What do the first and last add up to?",
      ["14", "15", "16", "17"],
      3,
      "8 + 9 = 17.",
      {
        view: {
          ask: "What do the first and last numbers add up to?",
          ...memory("8", "3", "6", "1", "9"),
        },
      },
    ],
    [
      "Remember the codes: K7, M2, P5. Which number went with M?",
      ["2", "7", "5", "1"],
      0,
      "The codes were K7, M2 and P5.",
      { view: { ask: "Which number went with M?", ...memory("K7", "M2", "P5") } },
    ],
    [
      "How many times does the letter S appear in ASSESSMENTS?",
      ["3", "4", "5", "6"],
      2,
      "A-S-S-E-S-S-M-E-N-T-S has five.",
    ],
    [
      "Remember the numbers: 5, 9, 2, 7. Read backwards, which number is second?",
      ["9", "2", "7", "5"],
      1,
      "Backwards it is 7, 2, 9, 5.",
      { view: { ask: "Read backwards, which number is second?", ...memory("5", "9", "2", "7") } },
    ],
  ]),
  // ── Interview ──
  set("int-hr", "interview", "HR questions", "Weakness, relocation and five years", true, [
    [
      "“What is your weakness?” Which answer works best?",
      [
        "I have none.",
        "I used to start late, so I now plan my work two days ahead.",
        "I work too hard.",
        "I get angry easily.",
      ],
      1,
      "It is honest, and it shows what you changed.",
    ],
    [
      "“Why should we hire you?” What should your answer contain?",
      [
        "That you need a job",
        "Your marks in every semester",
        "Two strengths the role needs, each with an example",
        "What other companies offered",
      ],
      2,
      "A strength with proof is easier to believe than a claim.",
    ],
    [
      "“Are you willing to relocate?” There is one city you cannot move to. What do you say?",
      [
        "Say so honestly, and say where you can go",
        "Say yes and sort it out later",
        "Refuse to answer",
        "Ask why it matters",
      ],
      0,
      "A clear answer now avoids a broken promise after the offer.",
    ],
    [
      "“Where do you see yourself in five years?” Which answer works best?",
      [
        "In your chair.",
        "I have not thought about it.",
        "Running my own company.",
        "Strong in one area of this work, and helping newer people with it.",
      ],
      3,
      "It shows a direction that fits the job.",
    ],
    [
      "A minute ago you said something wrong by mistake. What do you do?",
      [
        "Hope they missed it",
        "Correct it in one sentence and carry on",
        "Apologise several times",
        "Blame the question",
      ],
      1,
      "A short correction shows care and costs you nothing.",
    ],
  ]),
  set("int-core", "interview", "Core subjects", "OS, DBMS and networks", false, [
    [
      "What is the main difference between a process and a thread?",
      [
        "Threads of one process share its memory",
        "A process is always faster",
        "A thread cannot run on its own core",
        "There is no difference",
      ],
      0,
      "Separate processes have separate memory. Threads of the same process share it.",
    ],
    [
      "What is a deadlock?",
      [
        "A program with no output",
        "A process using too much memory",
        "Two or more processes each waiting for something another one holds",
        "A server that is switched off",
      ],
      2,
      "None of them can move, because each waits for another.",
    ],
    [
      "Why do we normalise a database?",
      [
        "To make it larger",
        "To store the same fact in one place only",
        "To remove every key",
        "To avoid using SQL",
      ],
      1,
      "When a fact is stored once, an update cannot leave an old copy behind.",
    ],
    [
      "What does HTTPS add to HTTP?",
      [
        "Faster pages",
        "Bigger files",
        "More colours",
        "Encryption between the browser and the server",
      ],
      3,
      "People in between cannot read or change the data.",
    ],
    [
      "You type a web address. What does DNS do?",
      [
        "Finds the server’s IP address",
        "Draws the page",
        "Checks your password",
        "Stores your files",
      ],
      0,
      "The browser needs an IP address before it can connect.",
    ],
  ]),
  set(
    "int-project",
    "interview",
    "Talking about projects",
    "Your role, your choices, your result",
    false,
    [
      [
        "“What was your part in the project?” It was a team of four. What do you say?",
        [
          "We did everything together.",
          "Name the part you built, one choice you made and what came of it",
          "The others did most of it.",
          "Show the full code",
        ],
        1,
        "They are hiring you, so they need to hear your own part.",
      ],
      [
        "A tool on your resume comes up, and you only used it once. What do you do?",
        [
          "Say how much you used it, and what you did with it",
          "Say you are an expert",
          "Say it is a printing mistake",
          "Change the subject",
        ],
        0,
        "The next question will test the claim, so an honest one is safer.",
      ],
      [
        "“What would you improve in your project?” Which answer works best?",
        [
          "Nothing, it is perfect.",
          "Everything.",
          "Name one real limit and how you would fix it",
          "The design colours.",
        ],
        2,
        "It shows you understand your own work.",
      ],
      [
        "“Tell me about a disagreement in your team.” What should you cover?",
        [
          "Who was wrong",
          "That you never disagree",
          "How annoyed you were",
          "What you disagreed on, how you settled it and what happened",
        ],
        3,
        "They want to see how you work with people, not who won.",
      ],
      [
        "The HR interviewer is not technical. How do you start explaining your project?",
        [
          "With the framework version",
          "With the problem and who it helps",
          "With the database tables",
          "With the folder structure",
        ],
        1,
        "Once they know the problem, the technical part has a reason.",
      ],
    ],
  ),
  // ── Exam style: mixed types, as in the written rounds. Our own questions, never from a real paper. ──
  exam("apt-exam", "aptitude", "Interest, ages, mixtures and averages", [
    [
      "A sum at simple interest becomes ₹6,600 in 2 years and ₹7,500 in 5 years. What is the sum?",
      ["₹5,700", "₹6,000", "₹6,200", "₹5,400"],
      1,
      "Three years add ₹900, so each year adds ₹300. Take away two years: 6,600 − 600 = 6,000.",
    ],
    [
      "The average age of 30 students is 15. With their teacher it becomes 16. How old is the teacher?",
      ["31", "45", "40", "46"],
      3,
      "The total goes from 30 × 15 = 450 to 31 × 16 = 496. The teacher is 496 − 450 = 46.",
    ],
    [
      "The ages of A and B are in the ratio 4 : 5. After 6 years the ratio is 5 : 6. How old is A now?",
      ["24", "30", "20", "36"],
      0,
      "(4x + 6) ÷ (5x + 6) = 5 ÷ 6 gives x = 6, so A is 4 × 6 = 24.",
    ],
    [
      "A 40-litre mixture of milk and water is 10% water. How much water makes it 20% water?",
      ["4 litres", "8 litres", "5 litres", "6 litres"],
      2,
      "The 36 litres of milk must become 80% of the total. 36 ÷ 0.8 = 45, so 5 litres are added.",
    ],
    [
      "A shop sells 240, 300, 180 and 360 units in four months. How far above the average is the last month?",
      ["25%", "33⅓%", "30%", "40%"],
      1,
      "The average is 1,080 ÷ 4 = 270. The last month is 90 above it, and 90 ÷ 270 = 33⅓%.",
    ],
  ]),
  exam("rsn-exam", "reasoning", "Seating, codes, ranks and conclusions", [
    [
      "A to F sit around a round table, facing the centre. A is opposite D, and E is opposite B. C sits between B and D. Which two people does F sit between?",
      ["A and E", "D and E", "A and B", "C and D"],
      0,
      "In order around the table they are A, B, C, D, E, F. F is between E and A.",
    ],
    [
      "In a code, TABLE is written as UBCMF. How is CHAIR written?",
      ["DJBIS", "BGZHQ", "DIBIS", "DIBJS"],
      3,
      "Each letter moves one ahead: C to D, H to I, A to B, I to J, R to S.",
    ],
    [
      "What comes next: 4, 9, 19, 39, 79, ?",
      ["149", "158", "159", "169"],
      2,
      "Each number is doubled and 1 is added. 79 × 2 + 1 = 159.",
    ],
    [
      "In a row of 40 students, Ravi is 12th from the left and Sita is 15th from the right. How many stand between them?",
      ["12", "13", "14", "15"],
      1,
      "Sita is 40 − 15 + 1 = 26th from the left. Between 12 and 26 there are 13 students.",
    ],
    [
      "All pens are tools. Some tools are red. Which must be true? I: Some pens are red. II: Some red things are tools.",
      ["Only I", "Both I and II", "Neither", "Only II"],
      3,
      "II is the second statement turned around. The red tools may not be pens, so I is not certain.",
    ],
  ]),
  exam("eng-exam", "english", "Reading, sentence order and correction", [
    [
      "“A firm moved its help desk to chat. Replies got faster, but customers with complex problems had to explain them to several agents.” What is the problem?",
      [
        "Replies became slower",
        "Complex problems are passed between agents",
        "Customers dislike typing",
        "The firm has too few agents",
      ],
      1,
      "The text says these customers explain the same problem to several agents. The rest is not stated.",
    ],
    [
      "Put these in order. P: As a result, the trial was extended by a month. Q: The team tested the app with fifty students. R: Most of them asked for more time with it.",
      ["P, Q, R", "R, Q, P", "Q, R, P", "Q, P, R"],
      2,
      "“Them” in R needs the students from Q, and “as a result” in P needs the request in R.",
    ],
    [
      "Which sentence is correct?",
      [
        "Neither the manager nor the engineers were informed.",
        "Neither the manager nor the engineers was informed.",
        "Neither the manager or the engineers were informed.",
        "Neither the manager nor the engineers has informed.",
      ],
      0,
      "“Neither” goes with “nor”, and the verb matches the nearer subject, “engineers”.",
    ],
    [
      "The company has been working on this product ___ 2024.",
      ["for", "from", "by", "since"],
      3,
      "“Since” marks the point when something began. “For” needs a length of time.",
    ],
    [
      "She said, “I will call you tomorrow.” How do you report this to someone else later?",
      [
        "She said that she would call me the next day.",
        "She said that I would call her the next day.",
        "She told that she would call me the next day.",
        "She said that she had called me the next day.",
      ],
      0,
      "“Will” becomes “would” and “tomorrow” becomes “the next day”. “Told” needs a person after it.",
    ],
  ]),
  exam("cod-exam", "coding", "Loops, recursion, bugs and stacks", [
    [
      "What does this print?",
      ["81", "99", "243", "100"],
      2,
      "x goes 1, 3, 9, 27, 81, 243. The loop stops only once x is 100 or more.",
      { code: "x = 1\nwhile x < 100\n  x = x * 3\nprint x" },
    ],
    [
      "What does this print? Both ends of each range are included.",
      ["16", "10", "12", "6"],
      1,
      "The inner loop runs 4, 3, 2 and then 1 times, which makes 10.",
      {
        code: "count = 0\nfor i from 1 to 4\n  for j from i to 4\n    count = count + 1\nprint count",
      },
    ],
    [
      "What does f(7) return?",
      ["5040", "35", "21", "105"],
      3,
      "It multiplies every second number: 7 × 5 × 3 × 1 = 105.",
      { code: "function f(n)\n  if n <= 1\n    return 1\n  return n * f(n - 2)" },
    ],
    [
      "The array a has n items, numbered from 0, and both ends of the range are included. What is wrong?",
      [
        "It reads one item past the end",
        "It skips the first item",
        "It never stops",
        "It adds every item twice",
      ],
      0,
      "The last item is a[n − 1]. The loop also reads a[n], which does not exist.",
      { code: "sum = 0\nfor i from 0 to n\n  sum = sum + a[i]\nprint sum" },
    ],
    [
      "On an empty stack you push 1, 2 and 3, pop once, push 4, then pop twice. What came out last?",
      ["1", "2", "3", "4"],
      1,
      "The pops give 3, then 4, then 2. The last one in always comes out first.",
    ],
  ]),
];

export const setsFor = (skill: SkillId): PracticeSet[] => [
  {
    id: `${skill}-warmup`,
    skill,
    title: "Warm-up",
    what: "A mix of everything in this skill",
    free: true,
    questions: questionsFor(skill),
  },
  ...TOPICS.filter((s) => s.skill === skill),
];
const ALL_SETS = SKILL_IDS.flatMap(setsFor);
export const getSet = (skill: SkillId, id: string | null) =>
  setsFor(skill).find((s) => s.id === id) ?? null;
export const SET_COUNT = ALL_SETS.length;
export const FREE_SET_COUNT = ALL_SETS.filter((s) => s.free).length;
export const QUESTION_COUNT = ALL_SETS.reduce((n, s) => n + s.questions.length, 0);

export interface Placed {
  question: Question;
  skill: SkillId;
  set: PracticeSet;
}
const PLACED = new Map<string, Placed>(
  ALL_SETS.flatMap((set) =>
    set.questions.map((question): [string, Placed] => [
      question.id,
      { question, skill: set.skill, set },
    ]),
  ),
);
export const findQuestion = (id: string) => PLACED.get(id) ?? null;

/** The set to do next: the first open one not tried, otherwise the lowest score. */
export function nextSet(
  skill: SkillId,
  done: Record<string, { right: number; total: number }>,
  hasPass: boolean,
): PracticeSet {
  const open = setsFor(skill).filter((s) => s.free || hasPass);
  const share = (s: PracticeSet) => (done[s.id] ? done[s.id].right / done[s.id].total : -1);
  return [...open].sort((a, b) => share(a) - share(b))[0];
}

/** Free questions that work anywhere. Memory questions need the full question screen, so they are left out. */
const freeQuestions = (skill: SkillId) =>
  setsFor(skill)
    .filter((s) => s.free)
    .flatMap((s) => s.questions)
    .map((q) => PLACED.get(q.id)!)
    .filter((p) => !/^(Remember|Read this once)/.test(p.question.prompt));

/** One free question a day, the same for everyone on that date, moving through the skills given. */
export function dailyQuestion(date: string, skills: readonly SkillId[] = SKILL_IDS): Placed {
  const n = Math.max(0, daysBetween("2026-01-01", date));
  const pool = freeQuestions(skills[n % skills.length]);
  return pool[Math.floor(n / skills.length) % pool.length];
}

/** Three free questions for a first try, in the order this company's rounds test them. */
export function tryQuestions(company: Company): Placed[] {
  const order = [...new Set(company.rounds.flatMap((r) => r.skills))];
  // An interview is better tried out loud, so it only fills a gap.
  const skills = [...order.filter((s) => s !== "interview"), "interview" as const].slice(0, 3);
  return skills.map((s) => freeQuestions(s)[0]);
}

/** Three habits per skill, shown beside its sets. */
export const HABITS: Record<SkillId, string[]> = {
  aptitude: [
    "Write what is asked before you calculate anything.",
    "Learn the fraction for common percentages: 12.5% is 1/8.",
    "Stuck after 60 seconds? Mark it, move on and come back.",
  ],
  reasoning: [
    "Draw it. A quick sketch beats holding five names in your head.",
    "Check the gaps between numbers first, then the ratios.",
    "Read “some”, “all” and “only” twice. They decide the answer.",
  ],
  english: [
    "Find the subject first, then match the verb to it.",
    "Record yourself for one minute and listen for fillers.",
    "Read one news report aloud every day, slowly and clearly.",
  ],
  coding: [
    "Trace one small example on paper before you type.",
    "Say the time complexity out loud before you submit.",
    "Redo a solved question after three days, without looking.",
  ],
  cognitive: [
    "Play a game until the rules feel automatic, then add speed.",
    "Protect accuracy first. Fast and wrong scores low.",
    "Two short rounds a day beat one long session.",
  ],
  interview: [
    "Answer out loud. Reading an answer is not practice.",
    "Use one real example in every answer.",
    "Keep each answer under 90 seconds, then stop.",
  ],
};
