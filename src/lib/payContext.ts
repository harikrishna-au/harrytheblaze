import { getCompany } from "@/lib/companies";
import { COMMUNICATION_ROUND, readTarget } from "@/lib/targetCompany";
import { FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";

/**
 * What the payment popup should lead with. It reads the page the student is on, then the company they
 * are preparing for, so every place that opens the popup gets the right message without passing one.
 */
type BenefitId = "communication" | "coding" | "games" | "interview" | "resume" | "jobs";

const BENEFITS: Record<BenefitId, string> = {
  communication: "Full communication rounds in the Accenture, Cognizant and Capgemini patterns",
  coding: `All ${TOTAL_PROBLEMS} Infosys SP and DSE coding questions, not just the first ${FREE_COUNT}`,
  games: "Levels 3 to 6 in Matrix Flow and Hidden Maze, and every Balloon Math round",
  interview: "AI mock interviews based on your resume, with feedback at the end",
  resume: "Resume builder: start from scratch or upload a PDF or DOCX, then download it",
  jobs: "Job Match: open roles scored against the skills in your resume",
};

export interface PayContext {
  /** Sent with analytics, so each message can be compared. */
  id: string;
  title: string;
  lead: string;
  /** Something to know before paying, such as a step that comes first. */
  note?: string;
  rest: string[];
  /** A free taste of the thing being sold, when there is one. */
  sample?: { to: string; label: string };
}

const SAMPLES: Partial<Record<BenefitId, PayContext["sample"]>> = {
  interview: { to: "/try/interview", label: "Try one question free first" },
  communication: { to: "/try/communication", label: "Try a short free sample first" },
};

const make = (id: string, title: string, first: BenefitId, note?: string): PayContext => ({
  id,
  title,
  lead: BENEFITS[first],
  note,
  sample: SAMPLES[first],
  rest: (Object.keys(BENEFITS) as BenefitId[]).filter((b) => b !== first).map((b) => BENEFITS[b]),
});

const COMPANY_BY_ROUND = Object.fromEntries(
  Object.entries(COMMUNICATION_ROUND).map(([company, path]) => [path, company]),
);
const HAS_ROUND = new Set(Object.keys(COMMUNICATION_ROUND));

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

  if (COMPANY_BY_ROUND[path]) return communication(COMPANY_BY_ROUND[path]);
  if (path.startsWith("/game/communication")) return communication(target);
  if (path.startsWith("/game")) return make("games", "Unlock the harder game levels", "games");
  if (path.startsWith("/coding-questions") || path.startsWith("/infosys-sp-dse"))
    return make("coding", `Unlock all ${TOTAL_PROBLEMS} coding questions`, "coding");
  if (path.startsWith("/hackwithinfy"))
    return {
      id: "hackwithinfy",
      title: "Unlock the HackWithInfy guides",
      lead: "HackWithInfy syllabus by role, previous-year questions, round-by-round tips and resources",
      rest: Object.values(BENEFITS),
    };
  if (path.startsWith("/ai-interview"))
    return make("interview", "Unlock the AI mock interview", "interview");
  if (path.startsWith("/forge")) return make("resume", "Unlock the resume builder", "resume");
  if (path.startsWith("/radar"))
    return make(
      "jobs",
      "Unlock Job Match",
      "jobs",
      "You build your resume here first. Job Match reads your skills from it.",
    );

  if (target && HAS_ROUND.has(target)) return communication(target);
  if (target === "infosys")
    return make("coding", `Unlock all ${TOTAL_PROBLEMS} coding questions`, "coding");
  return make("general", "Unlock full practice", "communication");
}
