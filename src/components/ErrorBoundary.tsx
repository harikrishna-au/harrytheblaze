import { Component, type ReactNode } from "react";
import BuntyStatus from "@/components/BuntyStatus";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <BuntyStatus
          state="error"
          title="Something went wrong"
          description="Bunty hit a snag loading this page. Try again, or reload if the problem continues."
          className="min-h-screen bg-[var(--color-paper)]"
          action={
            <>
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="border-2 border-[var(--color-ink)] bg-[var(--color-accent)] px-5 py-3 font-semibold shadow-[3px_3px_0_var(--color-ink)]"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="border-2 border-[var(--color-ink)] bg-[var(--color-paper-3)] px-5 py-3 font-semibold"
              >
                Reload page
              </button>
            </>
          }
        />
      );
    }
    return this.props.children;
  }
}
