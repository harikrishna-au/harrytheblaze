import { usePricing } from "@/lib/passes";
import { PASSES, type PassId } from "./data";
import type { StudyState } from "./store";

/** Pass prices from the server. The values in data.ts only fill the moment before it answers. */
export function usePasses() {
  const pricing = usePricing();
  const of = (id: PassId) => ({ ...PASSES[id], ...(pricing[id] ?? {}) });
  return {
    drive: of("drive"),
    season: of("season"),
    infy: of("infy"),
    /** The server sells the Infy Pass. Until it does, no page offers it. */
    sellsInfy: !!pricing.infy,
    /** False when the server does not sell both passes: only the Drive Pass can be bought then. */
    live: pricing.live,
    loading: pricing.loading,
  };
}

type Held = Pick<NonNullable<StudyState["pass"]>, "id"> | { id: "infy" };
export const passName = (p: Held) =>
  p.id === "infy"
    ? "Infy Pass"
    : p.id === "drive"
      ? "Drive Pass"
      : p.id === "premium"
        ? "Full access"
        : "Season Pass";
