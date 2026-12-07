// Buddy's journal. It stays in this browser, under the signed-in account: never sent to a server or to a model.
// The pure functions are tested in coaches.check.ts; the storage functions are the only browser parts.

export interface JournalEntry {
    id: string;
    /** Local calendar day, YYYY-MM-DD. */
    date: string;
    /** 1 (rough) to 5 (great). */
    mood: number;
    /** What I learned or did. Up to 280 characters. May be empty for a mood-only check-in. */
    note: string;
    at: string;
}

export const MOODS: Array<{ value: number; label: string }> = [
    { value: 1, label: "Rough" },
    { value: 2, label: "Low" },
    { value: 3, label: "Okay" },
    { value: 4, label: "Good" },
    { value: 5, label: "Great" },
];

export const MAX_ENTRIES = 200;
export const MAX_NOTE = 280;

// eslint-disable-next-line no-control-regex
const clean = (s: unknown) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_NOTE) : "");

/** Accepts anything read from storage and keeps only well-formed entries. */
export function parseJournal(raw: unknown): JournalEntry[] {
    if (!Array.isArray(raw)) return [];
    const out: JournalEntry[] = [];
    for (const r of raw) {
        if (!r || typeof r !== "object") continue;
        const o = r as Record<string, unknown>;
        const mood = typeof o.mood === "number" ? Math.round(o.mood) : NaN;
        if (!(mood >= 1 && mood <= 5)) continue;
        if (typeof o.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) continue;
        out.push({
            id: typeof o.id === "string" && o.id ? o.id.slice(0, 40) : `${o.date}-${out.length}`,
            date: o.date,
            mood,
            note: clean(o.note),
            at: typeof o.at === "string" ? o.at : `${o.date}T00:00:00.000Z`,
        });
    }
    return out.slice(-MAX_ENTRIES);
}

let counter = 0;
/** Unique even when two entries are added in the same millisecond. */
const newId = (now: Date): string => `${now.getTime().toString(36)}-${(counter++).toString(36)}-${Math.floor(Math.random() * 46656).toString(36)}`;

/** A new entry on the end of the list, trimmed to the cap. Returns the new list. */
export function addEntry(list: JournalEntry[], input: { date: string; mood: number; note?: string; now?: Date }): JournalEntry[] {
    const mood = Math.min(5, Math.max(1, Math.round(input.mood)));
    const now = input.now ?? new Date();
    const entry: JournalEntry = {
        id: newId(now),
        date: input.date,
        mood,
        note: clean(input.note),
        at: now.toISOString(),
    };
    return [...list, entry].slice(-MAX_ENTRIES);
}

export const removeEntry = (list: JournalEntry[], id: string): JournalEntry[] => list.filter((e) => e.id !== id);

// One journal per signed-in account, so a shared computer never shows one student's notes to the next.
// There is no journal while signed out.
const keyFor = (userId: string) => `htb_journal_v1::${userId}`;
// An early build kept one journal for the whole browser. It cannot be tied to anyone, so it is deleted, never read.
const LEGACY_KEY = "htb_journal_v1";
const dropLegacy = () => { try { localStorage.removeItem(LEGACY_KEY); } catch { /* nothing to drop */ } };
export const JOURNAL_EVENT = "htb-journal";

export function loadJournal(userId: string | null | undefined): JournalEntry[] {
    dropLegacy();
    if (!userId) return [];
    try { return parseJournal(JSON.parse(localStorage.getItem(keyFor(userId)) ?? "[]")); } catch { return []; }
}

export function saveJournal(userId: string | null | undefined, list: JournalEntry[]): boolean {
    if (!userId) return false;
    try {
        localStorage.setItem(keyFor(userId), JSON.stringify(list));
        window.dispatchEvent(new Event(JOURNAL_EVENT));
        return true;
    } catch {
        return false; // private mode or storage full: the caller says so
    }
}

export function clearJournal(userId: string | null | undefined) {
    dropLegacy();
    if (userId) { try { localStorage.removeItem(keyFor(userId)); } catch { /* nothing to clear */ } }
    window.dispatchEvent(new Event(JOURNAL_EVENT));
}

/** The whole journal as plain text, so a student can keep a copy. */
export function journalAsText(list: JournalEntry[]): string {
    const word = (m: number) => MOODS.find((x) => x.value === m)?.label ?? "";
    return [...list].reverse().map((e) => `${e.date}  ${word(e.mood)}${e.note ? `  ${e.note}` : ""}`).join("\n");
}
