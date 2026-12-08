// What each coach says and suggests, worked out by plain code from the student's snapshot.
// No model is involved here: this is the part that must always be right. See docs/coaches-design.md, section 5.
import type { CoachId, GurujiMood } from "./guruji";
import type { Snapshot } from "./coachSnapshot";

export interface Action { label: string; to: string }
export interface Brief {
    /** The clip to play when the coach arrives. */
    mood: GurujiMood;
    /** One short line for the bubble on arrival. Null means arrive quietly. */
    nudge: string | null;
    headline: string;
    lines: string[];
    actions: Action[];
}

const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const path0 = (p: string) => p.split("?")[0];
const at = (p: string, prefix: string) => p === prefix || p.startsWith(`${prefix}/`);

// ─── Guruji: teaches ─────────────────────────────────────────────────────────

function guruji(s: Snapshot, page: string): Brief {
    const w = s.weakest[0];
    const weak = w ? s.skillInfo[w.skill] : null;
    const lines: string[] = [];
    let mood: GurujiMood = "idle";
    let headline: string;

    if (s.daysSincePractice === null) {
        mood = "point";
        headline = "Let us start small";
        lines.push("One problem or one game today starts your streak.");
        if (s.answers.dailyMinutes) lines.push(`You said you can give ${s.answers.dailyMinutes} minutes a day. That is enough.`);
    } else if (s.practisedToday) {
        mood = "happy";
        headline = "You practised today";
        lines.push(s.streak > 1 ? `That is ${s.streak} days in a row.` : "A good start. Come back tomorrow to build the streak.");
        lines.push(`This week: ${n(s.activeDaysThisWeek, "day")} of practice, ${n(s.problemsThisWeek, "problem")}.`);
    } else if (s.streak > 0) {
        mood = "point";
        headline = `Keep your ${s.streak}-day streak`;
        lines.push("You have not practised today yet. Twenty minutes is enough.");
    } else {
        mood = "getup";
        headline = "Welcome back";
        lines.push(`It has been ${n(s.daysSincePractice, "day")}. A short session today restarts your streak.`);
    }

    if (s.plan && s.plan.daysLeft >= 1 && s.plan.daysLeft <= 7 && weak) {
        lines.push(`Your ${s.plan.companyName} drive is in ${n(s.plan.daysLeft, "day")}. Spend today on ${lower(weak.label)} first.`);
    } else if (weak && w.rating <= 3) {
        lines.push(`You rated ${lower(weak.label)} ${w.rating} out of 5. That is the best place to gain.`);
    }

    const actions: Action[] = [];
    if (weak) actions.push({ label: `Practise ${lower(weak.label)}`, to: weak.to });
    actions.push({ label: "Today's problem", to: "/today" });
    actions.push({ label: s.plan ? "Open my study plan" : "Make a study plan", to: "/plan" });

    const p = path0(page);
    let nudge: string | null = lines[0] ?? null;
    if (at(p, "/coding-questions")) nudge = s.practisedToday ? `${n(s.problemsThisWeek, "problem")} this week. One more keeps the pace.` : "Pick one easy problem to begin. I will be here.";
    else if (at(p, "/everyday-india-coding/")) {
        mood = "happy";
        nudge = "You have got this! Trace the example once, then write it step by step.";
    }
    else if (p === "/everyday-india-coding") nudge = "Fifty real-world challenges. Pick one and write your first pass.";
    else if (at(p, "/games")) nudge = "Timed rounds. Warm up with one you have not tried.";
    else if (at(p, "/infosys-se") || at(p, "/hackwithinfy") || at(p, "/infosys-sp-dse")) nudge = "Do one timed set, then review every miss.";
    else if (at(p, "/plan")) nudge = s.plan ? `Day ${s.plan.daysDone + 1} of your plan. Do today's task first.` : "Tell me your drive date and I will shape your days.";
    else if (at(p, "/ai-interview")) nudge = "Answer out loud. It feels odd once, then it helps.";
    else if (at(p, "/today")) nudge = s.practisedToday ? "Done for today. Nice." : "Today's problem is waiting. Twenty minutes.";
    else if (at(p, "/coaches")) nudge = "Namaste. I am Guruji. Pick a coach below.";

    return { mood, nudge, headline, lines, actions };
}

// ─── Captain: leads you into applying ────────────────────────────────────────

function captain(s: Snapshot, page: string): Brief {
    const top = s.fits[0];
    const lines: string[] = [];
    const actions: Action[] = [];
    let mood: GurujiMood = "think";
    let headline: string;

    if (!s.ratings || !top) {
        headline = "Rate your skills first";
        lines.push("I can only point you well once I know where you stand.");
        actions.push({ label: "Rate my skills", to: "/coaches/captain" });
    } else {
        mood = "point";
        headline = `Start with ${top.name}`;
        lines.push(`Closest fit right now: ${top.name}, ${top.fit} out of 100. It is an estimate from your own ratings.`);
        if (top.focus) lines.push(`Biggest gap there: ${lower(s.skillInfo[top.focus].label)}.`);
        actions.push({ label: `See ${top.name}`, to: `/companies/${top.company}` });
    }
    if (s.plan && s.plan.daysLeft >= 1) lines.push(`${n(s.plan.daysLeft, "day")} to your ${s.plan.companyName} drive.`);
    if (s.apply.total > 0) lines.push(`Application checklist: ${s.apply.done} of ${s.apply.total} done.`);
    actions.push({ label: "Build my resume", to: "/forge" });
    actions.push({ label: "Find matching jobs", to: "/radar" });

    const p = path0(page);
    let nudge: string | null = lines[0] ?? null;
    if (at(p, "/companies")) nudge = top ? `Start with ${top.name}. It is your closest fit.` : "Pick one company and I will build around it.";
    else if (at(p, "/forge")) nudge = "One clean page. Add numbers wherever you can.";
    else if (at(p, "/radar")) nudge = "Match your skills to openings. Save two to apply to.";
    else if (at(p, "/connect") || at(p, "/placed-guru")) nudge = "Ask a senior one specific question. It gets a better answer.";
    else if (at(p, "/placement")) nudge = "Know the rounds before you apply. It is half the work.";

    return { mood, nudge, headline, lines, actions };
}

// ─── Buddy: supports, journals, tracks ───────────────────────────────────────

function buddy(s: Snapshot, page: string): Brief {
    const j = s.journal;
    const lines: string[] = [];
    let mood: GurujiMood = "wave";
    let headline: string;

    const low = j.lastMood !== null && j.lastMood <= 2 && (j.daysSinceLast ?? 99) <= 2;
    if (low) {
        mood = "point";
        headline = "Rough patch? I am here";
        lines.push("A hard day is one day, not you. A short session still counts.");
    } else if (!j.checkedInToday) {
        headline = "How are you today?";
        lines.push(j.daysSinceLast !== null && j.daysSinceLast >= 3 ? `It has been ${n(j.daysSinceLast, "day")} since your last check-in.` : "A one-tap check-in takes five seconds.");
    } else if ((j.lastMood ?? 0) >= 4) {
        mood = "happy";
        headline = "Good to see you doing well";
        lines.push("Write down what worked today so you can repeat it.");
    } else {
        mood = "idle";
        headline = "Checked in today";
        lines.push("Thanks for showing up. That is the hard part.");
    }
    lines.push(`This week: ${n(s.activeDaysThisWeek, "active day")}, ${n(s.problemsThisWeek, "problem")} practised.`);
    if (s.streak > 1) lines.push(`Streak: ${s.streak} days.`);

    const actions: Action[] = [
        { label: "See my progress", to: "/profile" },
        { label: "My path", to: "/path" },
        { label: "Log a drive", to: "/coaches/buddy" },
    ];

    const p = path0(page);
    let nudge: string | null = lines[0] ?? null;
    if (at(p, "/profile")) nudge = "Here is how far you have come. Want to write today's note?";
    else if (at(p, "/path")) nudge = "One step at a time. What is next on your path?";

    return { mood, nudge, headline, lines, actions };
}

export function briefFor(who: CoachId, s: Snapshot, page: string): Brief {
    return who === "guruji" ? guruji(s, page) : who === "captain" ? captain(s, page) : buddy(s, page);
}
