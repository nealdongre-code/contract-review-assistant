import { useState } from "react";
import type { Issue, Review } from "../lib/types";

interface Props {
  review: Review;
  checked: Set<string>;
  demo: boolean;
  onToggle: (id: string) => void;
  onSetAll: (ids: string[]) => void;
}

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

export function IssuesPanel({ review, checked, demo, onToggle, onSetAll }: Props) {
  const issues = [...review.issues].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const counts = { high: 0, medium: 0, low: 0 };
  issues.forEach((i) => counts[i.severity]++);
  const fromPlaybook = issues.filter((i) => i.source === "playbook").length;

  function exportJson() {
    const blob = new Blob([JSON.stringify(review, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "review-results.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className="card">
      <div className="card-head">
        <h2><span className="step">3</span>Flagged issues</h2>
        <div className="row">
          <button className="ghost" onClick={() => onSetAll(issues.map((i) => i.id))}>Select all</button>
          <button className="ghost" onClick={() => onSetAll([])}>Clear</button>
          {!demo && <button className="ghost" onClick={exportJson} title="Download these results as JSON">Export results</button>}
        </div>
      </div>
      <div className="assessment">
        <p className="meta">{review.contract_type} · {review.counterparty}</p>
        <p>{review.overall_assessment}</p>
        <div className="row tally">
          <span className="badge high">{counts.high} high</span>
          <span className="badge medium">{counts.medium} medium</span>
          <span className="badge low">{counts.low} low</span>
          <span className="meta">{fromPlaybook} from your playbook · {issues.length - fromPlaybook} from Claude's own analysis</span>
        </div>
      </div>
      <p className="hint">Check the issues worth raising. Only checked issues go into the summary email.</p>
      <ul className="issues">
        {issues.map((issue) => (
          <IssueRow key={issue.id} issue={issue} checked={checked.has(issue.id)} onToggle={() => onToggle(issue.id)} />
        ))}
      </ul>
    </section>
  );
}

function IssueRow({ issue, checked, onToggle }: { issue: Issue; checked: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={`issue ${checked ? "is-checked" : ""}`}>
      <input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Include: ${issue.title}`} />
      <div className="issue-body">
        <button className="issue-title" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className={`badge ${issue.severity}`}>{issue.severity}</span>
          <span>{issue.title}</span>
          <span className="chevron">{open ? "▾" : "▸"}</span>
        </button>
        <div className="issue-meta">
          <span>{issue.clause_reference}</span>
          <span className={`source ${issue.source}`}>
            {issue.source === "playbook" ? issue.playbook_rule ?? "Playbook" : "Claude's analysis"}
          </span>
        </div>
        {open && (
          <div className="issue-detail">
            <blockquote>{issue.quoted_text}</blockquote>
            <p><strong>Why it matters:</strong> {issue.explanation}</p>
            <p><strong>Recommendation:</strong> {issue.recommendation}</p>
          </div>
        )}
      </div>
    </li>
  );
}
