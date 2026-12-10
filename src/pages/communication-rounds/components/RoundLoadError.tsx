import { Button } from "@/components/ui/button";
import BuntyStatus from "@/components/BuntyStatus";

interface RoundLoadErrorProps {
  onRetry: () => void;
  message?: string;
}

export function RoundLoading() {
  return (
    <BuntyStatus
      state="loading"
      title="Loading questions"
      description="Bunty is getting this round ready."
      compact
    />
  );
}

/** A visible retry when a round cannot fetch its questions. */
export function RoundLoadError({ onRetry, message }: RoundLoadErrorProps) {
  return (
    <BuntyStatus
      state="error"
      title="Questions did not load"
      description={message || "Check your connection and try this round again."}
      action={
        <Button
          onClick={onRetry}
          className="h-11 bg-[var(--color-ink)] px-6 text-[var(--color-paper)]"
        >
          Try again
        </Button>
      }
    />
  );
}
