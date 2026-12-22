/**
 * A made-up report with the same parts as the real AI interview report
 * (components/nilo/InterviewFeedback), so students can see what they would get.
 */
const SAMPLE = {
  rating: "6/10",
  summary:
    "Clear communication and a relevant project, but the technical answers stopped at what was built and rarely explained why.",
  strengths: [
    "Introduced the project in two sentences, with the problem first.",
    "Asked for a moment to think instead of guessing.",
  ],
  improve: [
    "Give one number or result for each project.",
    "Explain why you chose a tool, not only its name.",
  ],
  detail: {
    topic: "Why did you use MongoDB in your project?",
    analysis:
      "You said it is popular and easy. The interviewer wanted to hear what about your data made it a good fit.",
    better:
      "Each event had different fields, so a flexible document model saved us from changing tables. For payments I would choose a relational database.",
  },
};

const SampleReport = () => (
  <details className="mt-6 border border-[var(--line)] bg-[var(--surface)]">
    <summary className="cursor-pointer px-4 py-3 font-semibold">
      See an example AI interview report
    </summary>
    <div className="grid gap-4 border-t border-[var(--line)] p-4">
      <p className="ws-muted">
        Example only. The student and answers are made up. Your report is based on what you say.
      </p>
      <p>
        <b>Overall score: {SAMPLE.rating}</b>
        <span className="block">{SAMPLE.summary}</span>
      </p>
      <div>
        <b>Key strengths</b>
        <ul className="list-disc pl-5">
          {SAMPLE.strengths.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <div>
        <b>Focus areas</b>
        <ul className="list-disc pl-5">
          {SAMPLE.improve.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <div>
        <b>{SAMPLE.detail.topic}</b>
        <p>{SAMPLE.detail.analysis}</p>
        <p className="mt-2">
          <b>A better answer:</b> {SAMPLE.detail.better}
        </p>
      </div>
    </div>
  </details>
);

export default SampleReport;
