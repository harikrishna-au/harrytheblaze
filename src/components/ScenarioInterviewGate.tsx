import { Link, useParams } from "react-router-dom";
import BuntyStatus from "@/components/BuntyStatus";
import { useScenarioInterviewAvailable } from "@/lib/interviewAvailability";

export default function ScenarioInterviewGate({ children }: { children: React.ReactNode }) {
  const { type } = useParams<{ type?: string }>();
  const scenario = type === "case_study" || type === "group_discussion";
  const { available, checking } = useScenarioInterviewAvailable(scenario);
  if (!scenario || available) return <>{children}</>;
  return (
    <BuntyStatus
      state={checking ? "loading" : "error"}
      title={checking ? "Checking interview service" : "This practice round is coming soon"}
      description={
        checking
          ? "Bunty is checking which rounds are ready."
          : "Case study and group discussion practice will open when the interview service is ready."
      }
      action={
        checking ? undefined : (
          <Link to="/ai-interview" className="ws-btn">
            See available interviews
          </Link>
        )
      }
      className="min-h-[70dvh]"
    />
  );
}
