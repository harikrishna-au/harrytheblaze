/** Tools with no score of their own. Opening one counts as having tried it. Kept on this device only. */
const TOOLS = ["/check", "/arena", "/hiring", "/forge", "/connect"];
const KEY = "st_opened_v1";

export function openedTools(): string[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(x) ? x.filter((t): t is string => TOOLS.includes(t)) : [];
  } catch {
    return [];
  }
}

export function noteOpened(path: string) {
  const tool = TOOLS.find((t) => path === t || path.startsWith(`${t}/`));
  if (!tool) return;
  const seen = openedTools();
  if (seen.includes(tool)) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen, tool]));
  } catch {
    /* it just shows as new again */
  }
}
