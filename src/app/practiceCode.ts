import { languageTemplates } from "@/arena/lib/languageTemplates";

const squash = (code: string) => code.replace(/\s+/g, "");

/**
 * What the editor opens with. An older build saved a generic `solution()` stub as the student's draft;
 * the tests never call that function, so an untouched stub gives way to the question's own starter code.
 */
export function openingCode(
  saved: string | null,
  starter: string,
  language: keyof typeof languageTemplates,
): string {
  if (saved === null || squash(saved) === squash(languageTemplates[language])) return starter;
  return saved;
}

/** The function the tests call, when the student's code does not mention it. */
export function missingFunction(code: string, starter: string): string | null {
  const name = starter.match(/(\w+)\s*\(/)?.[1];
  return name && !new RegExp(`\\b${name}\\b`).test(code) ? name : null;
}
