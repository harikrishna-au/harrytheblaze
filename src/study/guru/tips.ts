import type { GuruMood } from "./Face";
import type { GuruFacts } from "./facts";

export interface Tip {
  mood: GuruMood;
  text: string;
}
const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** The one line Guruji says when a student opens a page. Only what is true for them, or true for everyone. */
export function tipFor(path: string, f: GuruFacts): Tip | null {
  const drive = f.company && f.daysLeft !== null && f.daysLeft > 0 ? f : null;
  if (path === "/today") {
    if (f.today?.done)
      return {
        mood: "happy",
        text: f.missed
          ? `Today is done. Ten spare minutes? Put ${f.missed === 1 ? "one mistake" : `${f.missed} mistakes`} right.`
          : "Today is done. Rest well, and come back tomorrow.",
      };
    if (f.streak > 1)
      return { mood: "happy", text: `${days(f.streak)} in a row. Let us keep it going.` };
    if (drive)
      return {
        mood: "point",
        text: `${days(drive.daysLeft!)} to ${drive.company!.name}. Start with the orange button.`,
      };
    return { mood: "namaste", text: "Good to see you. Start with the orange button." };
  }
  if (path === "/coding-questions")
    return { mood: "think", text: "Stuck on one? Try another topic, then come back to it." };
  if (path === "/games")
    return { mood: "point", text: "These rounds are timed. Warm up with one you know." };
  if (path === "/ai-interview" || path === "/ai")
    return { mood: "namaste", text: "Feeling nervous is normal. Pick one and begin." };
  if (path === "/hiring")
    return { mood: "point", text: "Tell me your skills and I will show how well each role fits." };
  if (path === "/plan")
    return f.weakest && drive
      ? { mood: "think", text: "I put your weaker rounds first, while there is time." }
      : { mood: "think", text: "Add your test date and I will shape your days around it." };
  if (path === "/mistakes")
    return f.missed
      ? { mood: "happy", text: "Every one you put right here is a mark on the day." }
      : null;
  if (path === "/connect")
    return { mood: "namaste", text: "Ask them what they were really asked. It helps." };
  return null;
}

/** After a finished game, round or interview. */
export const DONE_TIP: Tip = { mood: "happy", text: "Well done. That one counts for today." };
export const HELLO_TIP: Tip = {
  mood: "namaste",
  text: "Namaste, I am Guruji. Tap me whenever you are stuck.",
};
