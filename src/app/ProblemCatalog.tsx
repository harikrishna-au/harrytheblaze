import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import type { Difficulty } from "@/pages/coding-questions/data";

export type CatalogRow = {
  id: string;
  title: string;
  topic: string;
  source: string;
  difficulty: Difficulty;
  href?: string;
  external?: boolean;
  status: ReactNode;
  done?: boolean;
};

type FilterProps = {
  query: string;
  onQueryChange: (value: string) => void;
  topic: string;
  onTopicChange: (value: string) => void;
  topics: { id: string; title: string }[];
  difficulty: "All" | Difficulty;
  onDifficultyChange: (value: "All" | Difficulty) => void;
  children?: ReactNode;
};

const difficulties: Array<"All" | Difficulty> = ["All", "Easy", "Medium", "Hard"];

export function ProblemFilters({
  query,
  onQueryChange,
  topic,
  onTopicChange,
  topics,
  difficulty,
  onDifficultyChange,
  children,
}: FilterProps) {
  return (
    <div className="ws-filters">
      <input
        data-page-search
        className="ws-input"
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search by title or topic"
        aria-label="Search problems"
      />
      <select
        className="ws-select"
        aria-label="Topic"
        value={topic}
        onChange={(event) => onTopicChange(event.target.value)}
      >
        <option value="all">All topics</option>
        {topics.map((item) => (
          <option key={item.id} value={item.id}>
            {item.title}
          </option>
        ))}
      </select>
      <div className="ws-seg" role="group" aria-label="Difficulty">
        {difficulties.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={difficulty === item}
            onClick={() => onDifficultyChange(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}

type TableProps = {
  label: string;
  rows: CatalogRow[];
  emptyMessage: string;
  firstColumnLabel?: string;
  /** Shown after the last row of each topic. */
  topicFooter?: (topic: string) => ReactNode;
  children?: ReactNode;
};

export function ProblemTable({
  label,
  rows,
  emptyMessage,
  firstColumnLabel = "Status",
  topicFooter,
  children,
}: TableProps) {
  return (
    <div className="ws-list" role="table" aria-label={label}>
      <div className="ws-list-h" role="row">
        <span role="columnheader">
          <span className="sr">{firstColumnLabel}</span>
        </span>
        <span role="columnheader">Title</span>
        <span role="columnheader">Topic</span>
        <span role="columnheader">Source</span>
        <span role="columnheader">Difficulty</span>
      </div>
      {rows.length === 0 ? (
        <p className="ws-empty">{emptyMessage}</p>
      ) : (
        rows.map((row, index) => {
          const showTopic = index === 0 || rows[index - 1].topic !== row.topic;
          const endsTopic = rows[index + 1]?.topic !== row.topic;
          return (
            <div key={row.id} className="contents">
              {showTopic && (
                <div className="ws-topic" role="row">
                  <span role="cell">{row.topic}</span>
                </div>
              )}
              <div className="ws-row" role="row" data-done={row.done || undefined}>
                <span className="ws-st" role="cell">
                  {row.status}
                </span>
                <span className="ti" role="cell">
                  {row.external && row.href ? (
                    <a href={row.href} target="_blank" rel="noopener noreferrer">
                      {row.title}
                      <ExternalLink
                        size={12}
                        style={{ display: "inline", marginLeft: 6, opacity: 0.6 }}
                        aria-hidden
                      />
                    </a>
                  ) : row.href ? (
                    <Link to={row.href}>{row.title}</Link>
                  ) : (
                    <span style={{ fontWeight: 500 }}>{row.title}</span>
                  )}
                  <small>
                    <span className="ws-row-topic">{row.topic}</span>
                    {row.source ? <span className="ws-row-source">{row.source}</span> : null}
                  </small>
                </span>
                <span className="tp" role="cell">
                  {row.topic}
                </span>
                <span className="so" role="cell">
                  {row.source}
                </span>
                <span className="df" role="cell">
                  <span className={`ws-diff ${row.difficulty}`}>{row.difficulty}</span>
                </span>
              </div>
              {endsTopic && topicFooter?.(row.topic)}
            </div>
          );
        })
      )}
      {children}
    </div>
  );
}
