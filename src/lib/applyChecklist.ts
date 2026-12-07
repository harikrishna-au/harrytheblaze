// Captain's application checklist. Stays on this device, like the study plan.
export const APPLY_ITEMS: Array<{ id: string; label: string; to: string }> = [
    { id: "resume", label: "My resume is one clean page", to: "/forge" },
    { id: "profile", label: "My profile is complete", to: "/forge/profile" },
    { id: "rounds", label: "I have read the rounds for my target company", to: "/companies" },
    { id: "dates", label: "I know my drive or test dates", to: "/plan" },
];

const KEY = "htb_apply_v1";
export const APPLY_EVENT = "htb-apply";

export function loadApply(): string[] {
    try {
        const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
        return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && APPLY_ITEMS.some((i) => i.id === x)) : [];
    } catch {
        return [];
    }
}

export function setApplyDone(id: string, done: boolean): string[] {
    const set = new Set(loadApply());
    if (done) set.add(id); else set.delete(id);
    const next = [...set];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* this visit only */ }
    window.dispatchEvent(new Event(APPLY_EVENT));
    return next;
}
