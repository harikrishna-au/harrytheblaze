import { addDays, todayISO } from "@/lib/companies";
import { toMobile } from "../../../supabase/functions/_shared/contact";
import { getDb, setDb } from "./db";

/**
 * Test mode only: answers the site's own API calls in the browser, with the same shapes the servers use.
 * Nothing leaves this device. Anything not listed here fails like a server that is down.
 */
type Handler = (body: Record<string, unknown>, url: URL, method: string) => unknown;

const QUESTIONS = [
  "Please introduce yourself and tell me about your background.",
  "Which project are you proudest of, and what was your part in it?",
];
let asked = 0;
const FEEDBACK = {
  feedback: {
    strengths: ["You kept a clear structure: course, project, goal."],
    areas_for_improvement: ["Add one number that shows what your project changed."],
    rating: "7/10",
    summary: "Sample feedback. A calm start with good examples.",
    detailed_analysis: [
      {
        topic: "Introduction",
        analysis: "Clear, but it ends without saying why you want this role.",
        better_answer_example:
          "I built an attendance app that 200 students use, and I want to work on systems like that here.",
      },
      {
        topic: "Your project",
        analysis: "You named the tools. Say what was hard and what you decided.",
        better_answer_example:
          "The slow part was the report page, so I moved the totals to a nightly job.",
      },
    ],
  },
};

/** The code editor's 50 questions, with their tests, from the file that seeds the real server. */
interface LabQuestion {
  id: string;
  starter_code: Record<string, string>;
  tests: Array<{
    id: string;
    input: Record<string, unknown>;
    expected_output: unknown;
    is_hidden: boolean;
  }>;
}
const labQuestions = async () =>
  (await import("../../../arena-server/src/scripts/everyday-india/seed.json"))
    .default as unknown as LabQuestion[];
const labProgress = (id: string) => {
  const p = getDb().lab[id];
  return p ? { question_id: id, ...p, last_submitted_at: new Date().toISOString() } : null;
};
const labId = (url: URL) => /EIC-\d+/.exec(url.pathname)![0];
/** Runs the student's JavaScript for real. The other languages need the real server. */
async function labRun(body: Record<string, unknown>, url: URL) {
  const id = labId(url);
  const q = (await labQuestions()).find((x) => x.id === id)!;
  const name = /function (\w+)/.exec(q.starter_code.javascript)![1];
  const results = q.tests
    .filter((t) => !body.visibleOnly || !t.is_hidden)
    .map((t) => {
      let actual: unknown = null;
      let error: string | null = null;
      try {
        const fn = new Function(`${body.code}; return ${name};`)();
        actual = fn(...Object.values(structuredClone(t.input)));
      } catch (e) {
        error = String(e);
      }
      return {
        testCaseId: t.id,
        // The real server hides these for hidden tests too.
        ...(t.is_hidden ? {} : { input: t.input, expected: t.expected_output }),
        actual: t.is_hidden ? null : actual,
        passed: JSON.stringify(actual) === JSON.stringify(t.expected_output),
        isHidden: t.is_hidden,
        error,
        runtime: 1,
      };
    });
  const passed = results.filter((r) => r.passed).length;
  if (!body.visibleOnly) {
    const before = getDb().lab[id];
    setDb({
      lab: {
        ...getDb().lab,
        [id]: {
          attempts: (before?.attempts ?? 0) + 1,
          solved: before?.solved || passed === results.length,
        },
      },
    });
  }
  return {
    results: {
      totalTests: results.length,
      passed,
      failed: results.length - passed,
      results,
      compilationError: null,
      overallRuntime: 1,
    },
    progress: labProgress(id),
  };
}

const ROUTES: Array<[RegExp, Handler]> = [
  [
    /\/api\/candidate\/state$/,
    (body, _u, method) => {
      if (method === "PUT") setDb({ state: body as never });
      return method === "GET" ? { state: getDb().state } : { success: true };
    },
  ],
  [/\/api\/candidate\/coding$/, () => ({ ids: getDb().coding })],
  [
    /\/api\/candidate\/coding\/[^/]+$/,
    (_b, url, method) => {
      const id = decodeURIComponent(url.pathname.split("/").pop()!);
      const rest = getDb().coding.filter((x) => x !== id);
      setDb({ coding: method === "DELETE" ? rest : [...rest, id] });
      return { success: true };
    },
  ],
  [
    /\/pricing$/,
    () => ({
      version: 2,
      plans: [
        { id: "drive", name: "Drive Pass", price: 299, days: 60, coupons: true },
        { id: "season", name: "Season Pass", price: 699, days: 180, coupons: false },
        { id: "infy", name: "Infy Pass", price: 199, days: 60, coupons: false },
      ],
    }),
  ],
  [
    /\/create-razorpay-order$/,
    (body) => {
      sessionStorage.setItem("mock_order_plan", String(body.plan ?? "drive"));
      return { id: "order_mock", amount: Number(body.amount) * 100, currency: "INR" };
    },
  ],
  [
    /\/verify-razorpay-payment$/,
    () => {
      const plan = sessionStorage.getItem("mock_order_plan") ?? "drive";
      const end = addDays(todayISO(), plan === "season" ? 180 : 60);
      if (plan === "infy") {
        setDb({ infyUntil: `${end}T00:00:00Z` });
        return { success: true };
      }
      setDb({
        profile: { is_premium: true, plan_type: plan, premium_expires_at: `${end}T00:00:00Z` },
      });
      return { success: true };
    },
  ],
  [
    /\/agent-guru$/,
    // "off" in a question stands in for the AI being unavailable.
    (body) =>
      /\boff\b/.test(String(body.question))
        ? { answer: "", go: [], source: "rules", reason: "global_cap" }
        : {
            answer:
              "Sample AI answer. Think of time complexity as how the work grows: one loop over n items is O(n), and a loop inside a loop is O(n²).",
            go: ["coding_quiz", "coding"],
            source: "ai",
          },
  ],
  [
    /\/agent-prepare$/,
    () => ({
      source: "ai",
      coach: {
        headline: "Start with speaking today",
        why: "Communication is your lowest score and Accenture tests it in its own round.",
        tasks: [
          { skill: "english", minutes: 12, text: "Do one communication set and read every fix." },
          { skill: "interview", minutes: 8, text: "Say your introduction out loud twice." },
        ],
        tip: "Sample note. Keep it to 20 minutes.",
      },
    }),
  ],
  [/\/create-se-premium-order$/, () => ({ id: "order_se_mock", amount: 9900, currency: "INR" })],
  [
    /\/verify-se-premium-payment$/,
    () => {
      setDb({ playbook: true });
      return { success: true };
    },
  ],
  [
    /\/se-premium-content$/,
    // As on the server: bought on its own, or part of any active pass.
    (body) => {
      const { playbook, profile, infyUntil = null } = getDb();
      if (body.action === "guide") return { url: "/robots.txt" };
      if (body.action === "resend") return { result: "sent" };
      return { access: playbook || !!infyUntil || !!profile?.is_premium, infyUntil };
    },
  ],
  [/\/api\/practice\/EIC-\d+\/execute$/, labRun],
  [/\/api\/practice\/EIC-\d+\/submissions$/, () => ({ submissions: [] })],
  [
    /\/api\/practice\/EIC-\d+$/,
    async (_b, url) => {
      const id = labId(url);
      return {
        question: (await labQuestions()).find((x) => x.id === id),
        progress: labProgress(id),
      };
    },
  ],
  [
    /\/api\/practice$/,
    async () => ({
      questions: await labQuestions(),
      progress: Object.keys(getDb().lab).map(labProgress),
    }),
  ],
  [
    /\/api\/questions$/,
    (_b, url) => {
      const section = url.searchParams.get("section") ?? "A";
      return [1, 2].map((n) => ({
        id: `${section}-${n}`,
        section,
        promptText:
          section === "WRITTEN"
            ? "Write a short email asking your manager for two days of leave."
            : section === "G"
              ? "Speak for one minute about a project you are proud of."
              : `The team ${n === 1 ? "finished the report before lunch" : "will meet the client on Monday"}.`,
        contextAudioSrc:
          "Priya joined a new team last week. Her manager asked her to lead the Friday call.",
        audioSrc:
          n === 1 ? "The train leaves at half past six." : "Please send me the file by noon.",
        followUpQuestion: "What did the manager ask Priya to do?",
        correctAnswer: "Lead the Friday call",
        timeLimit: 30,
        subQuestions: [
          {
            id: `${section}-${n}-a`,
            section,
            text: "What did the manager ask Priya to do?",
            audioSrc: "What did the manager ask Priya to do?",
            correctAnswer: "Lead the Friday call",
            options: ["Lead the Friday call", "Write a report", "Take leave", "Call the client"],
          },
        ],
      }));
    },
  ],
  [
    /\/submit\/(audio|written)$/,
    () => ({ score: 78, feedback: "Sample feedback. Clear and on topic." }),
  ],
  [
    /\/api\/analyze-game$/,
    () => ({
      fluency_score: 72,
      grammar_score: 64,
      vocabulary_score: 70,
      pronunciation_score: 78,
      overall_feedback: "Sample report. You sound clear and calm. Tenses slip when you speed up.",
      strengths: ["Your words were easy to follow."],
      improvements: ["Slow down at the end of long sentences.", "Watch past tense in stories."],
      section_feedback: [{ section: "Reading aloud", feedback: "Good pace. Pause at commas." }],
    }),
  ],
  [
    /\/functions\/v1\/student-contact$/,
    (body) => {
      const c = getDb().contact ?? { phone: null, whatsapp: false, skips: 0, skippedAt: null };
      const at = new Date().toISOString();
      const next =
        body.action === "save"
          ? { ...c, phone: toMobile(body.phone), whatsapp: body.whatsapp === true }
          : body.action === "skip"
            ? { ...c, skips: c.skips + 1, skippedAt: at }
            : body.action === "remove"
              ? { phone: null, whatsapp: false, skips: 2, skippedAt: at }
              : body.action === "whatsapp"
                ? { ...c, whatsapp: body.on === true }
                : c;
      if (body.action !== "get") setDb({ contact: next });
      return { contact: next };
    },
  ],
  [
    /\/functions\/v1\/student-content$/,
    (body) => {
      if (body.action === "resume_save") setDb({ resume: body.data });
      return { data: getDb().resume ?? null };
    },
  ],
  [
    /\/api\/candidate\/external-profile$/,
    () => ({
      url: "https://leetcode.com/u/asha_codes/",
      metrics: [
        { label: "Solved", value: 142 },
        { label: "Rank", value: "3,10,482" },
      ],
    }),
  ],
  [
    /\/api\/candidate\/external-activity$/,
    () => ({
      days: Object.fromEntries(
        [1, 2, 4, 9, 10, 16, 23, 24, 31, 45, 60, 61, 80].map((n) => [addDays(todayISO(), -n), 2]),
      ),
    }),
  ],
  [
    /\/api\/users\/stats\//,
    () => ({
      stats: {
        totalSessions: 6,
        totalProblemsSolved: 4,
        winLossRecord: { wins: 4, losses: 2 },
        currentStreak: 2,
        rating: 1268,
        peakRating: 1290,
        tier: "Silver",
      },
    }),
  ],
  [
    /\/api\/users\/history\//,
    () => ({
      history: [
        {
          id: "m1",
          problem: { title: "Two Sum" },
          date: `${addDays(todayISO(), -2)}T10:00:00Z`,
          result: { solved: true },
          partner: { name: "Rahul" },
        },
      ],
    }),
  ],
  [/\/student-events$/, () => ({ saved: 1, drives: [] })],
  [
    /\/api\/interview\/capabilities$/,
    () => ({ types: ["hr", "technical", "hackwithinfy", "case_study", "group_discussion"] }),
  ],
  [
    /\/api\/interview\/start$/,
    () => {
      asked = 0;
      return { session_id: "mock", ai_message: QUESTIONS[0], audio_content: null };
    },
  ],
  [
    /\/api\/interview\/chat$/,
    () => {
      asked += 1;
      return asked < QUESTIONS.length
        ? { ai_message: QUESTIONS[asked], audio_content: null, status: "active" }
        : { ai_message: "Thank you.", audio_content: "", status: "completed", feedback: FEEDBACK };
    },
  ],
  [/\/api\/interview\/end$/, () => ({ message: "Session ended", feedback: FEEDBACK })],
  [/\/rest\/v1\/analytics_events/, () => ({})],
];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
  const hit = ROUTES.find(([path]) => path.test(url.pathname));
  if (hit) {
    let body: Record<string, unknown> = {};
    if (typeof init?.body === "string") {
      try {
        body = JSON.parse(init.body);
      } catch {
        /* not JSON */
      }
    }
    await new Promise((r) => setTimeout(r, 120));
    return json(await hit[1](body, url, (init?.method ?? "GET").toUpperCase()));
  }
  const api = /\/(api|functions|rest|submit)\//.test(url.pathname);
  if (url.origin === window.location.origin && !api) return realFetch(input, init);
  return json({ error: "Not part of the test build." }, 503);
};

/** Razorpay's window: pay, fail or close, without Razorpay. */
interface Options {
  amount: string;
  description: string;
  handler: (r: Record<string, string>) => void;
  modal: { ondismiss: () => void };
}
class MockRazorpay {
  private failed: (r: unknown) => void = () => {};
  constructor(private options: Options) {}
  on(_event: string, fn: (r: unknown) => void) {
    this.failed = fn;
  }
  open() {
    const dialog = document.createElement("dialog");
    dialog.style.cssText = "margin:auto;padding:24px;border:1px solid #d8d3c8;border-radius:14px";
    const title = document.createElement("h1");
    title.textContent = "Test payment";
    const line = document.createElement("p");
    line.textContent = `${this.options.description}, ₹${Number(this.options.amount) / 100}. No money moves.`;
    dialog.append(title, line);
    const button = (label: string, run: () => void) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.style.cssText =
        "min-height:44px;padding:0 16px;margin:16px 8px 0 0;border:1px solid #7d7468;border-radius:8px";
      b.onclick = () => {
        dialog.close();
        dialog.remove();
        run();
      };
      dialog.append(b);
    };
    button("Succeed", () =>
      this.options.handler({
        razorpay_order_id: "order_mock",
        razorpay_payment_id: "pay_mock",
        razorpay_signature: "mock",
      }),
    );
    button("Fail", () => {
      this.failed({ error: { code: "MOCK", description: "The bank said no" } });
      this.options.modal.ondismiss();
    });
    button("Close", () => this.options.modal.ondismiss());
    document.body.append(dialog);
    dialog.showModal();
  }
}
(window as unknown as { Razorpay: unknown }).Razorpay = MockRazorpay;
