import { Link } from "react-router-dom";
import { AiReport } from "@/study/AiReport";

interface FeedbackData {
  feedback: {
    strengths?: string[];
    areas_for_improvement?: string[];
    /** Text such as "7/10". */
    rating?: string;
    summary?: string;
    detailed_analysis?: Array<{ topic: string; analysis: string; better_answer_example?: string }>;
  };
}

/** The AI's rating as a number out of 10, or null when it gave something else. */
export function ratingOf(feedback: FeedbackData | null | undefined): number | null {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(?:\/|out of)\s*10/.exec(
    String(feedback?.feedback?.rating ?? ""),
  );
  return m ? Math.min(10, Number(m[1])) : null;
}

export const InterviewFeedback = ({
  feedback,
  title,
  retrying,
  onRetry,
}: {
  feedback?: FeedbackData | null;
  title: string;
  retrying: boolean;
  onRetry: () => void;
}) => {
  const data = feedback?.feedback;

  // The interview is over but its report did not arrive. The answers are saved, so it can be asked for again.
  if (!data)
    return (
      <div className="st-page narrow">
        <div className="st-card st-stack">
          <h1>Your report did not load</h1>
          <p className="st-sub">
            Your answers are saved. The AI may be busy, so try again in a moment.
          </p>
          <div className="st-actions">
            <button type="button" className="st-btn main" onClick={onRetry} disabled={retrying}>
              {retrying ? "Getting your report" : "Get my report"}
            </button>
            <Link to="/ai-interview" className="st-action-link">
              Back to interviews
            </Link>
          </div>
        </div>
      </div>
    );

  return (
    <AiReport
      title={title}
      score={ratingOf(feedback)}
      max={10}
      summary={data.summary}
      strengths={data.strengths}
      improvements={data.areas_for_improvement}
      details={data.detailed_analysis?.map((d) => ({
        title: d.topic,
        text: d.analysis,
        example: d.better_answer_example,
      }))}
      again="Start another interview"
      onAgain={() => window.location.reload()}
    />
  );
};
