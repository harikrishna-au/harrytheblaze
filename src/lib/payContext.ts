import { getCompany } from "@/lib/companies";
import { readTarget } from "@/lib/targetCompany";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";

/**
 * What the payment popup should lead with. It reads the page the student is on, then the company they
 * are preparing for, so every place that opens the popup gets the right message without passing one.
 */
type BenefitId = "communication" | "coding" | "games" | "career";

const BENEFITS: Record<BenefitId, string> = {
  communication: "Full communication rounds in the Accenture, Cognizant and Capgemini patterns",
  coding: `All ${TOTAL_PROBLEMS} Infosys SP and DSE coding questions, not just the first ${FREE_COUNT}`,
  games: "Levels 3 to 6 in Matrix Flow and Hidden Maze, and every Balloon Math round",
  career: "AI mock interview, Forge resume builder and Job Match",
};

export interface PayContext {
  /** Sent with analytics, so each message can be compared. */
  id: string;
  title: string;
  lead: string;
  rest: string[];
}

const make = (id: string, title: string, first: BenefitId): PayContext => ({
  id,
  title,
  lead: BENEFITS[first],
  rest: (Object.keys(BENEFITS) as BenefitId[]).filter((b) => b !== first).map((b) => BENEFITS[b]),
});

const COMMUNICATION_ROUND: Record<string, string> = {
  "/game/communication": "accenture",
  "/game/communication-p2": "cognizant",
  "/game/communication-capgemini": "capgemini",
};
const HAS_ROUND = new Set(Object.values(COMMUNICATION_ROUND));

const communication = (companyId?: string) => {
  const company = companyId && HAS_ROUND.has(companyId) ? getCompany(companyId) : undefined;
  return company
    ? make(
        `communication_${company.id}`,
        `Unlock the ${company.name} communication round`,
        "communication",
      )
    : make("communication", "Unlock every communication round", "communication");
};

export function payContext(pathname: string, companyId?: string): PayContext {
  const path = pathname.replace(/\/+$/, "");
  const target = companyId ?? readTarget()?.id;

  if (COMMUNICATION_ROUND[path]) return communication(COMMUNICATION_ROUND[path]);
  if (path.startsWith("/game/communication")) return communication(target);
  if (path.startsWith("/game")) return make("games", "Unlock the harder game levels", "games");
  if (path.startsWith("/coding-questions") || path.startsWith("/infosys-sp-dse"))
    return make("coding", `Unlock all ${TOTAL_PROBLEMS} coding questions`, "coding");
  if (path.startsWith("/ai-interview"))
    return make("interview", "Unlock the AI mock interview", "career");
  if (path.startsWith("/forge")) return make("resume", "Unlock the resume builder", "career");
  if (path.startsWith("/radar")) return make("jobs", "Unlock Job Match", "career");

  if (target && HAS_ROUND.has(target)) return communication(target);
  if (target === "infosys")
    return make("coding", `Unlock all ${TOTAL_PROBLEMS} coding questions`, "coding");
  return make("general", "Unlock full practice", "communication");
}
