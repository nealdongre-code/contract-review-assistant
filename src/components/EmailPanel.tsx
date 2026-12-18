import { useState } from "react";
import type { Audience, EmailDraft } from "../lib/types";

interface Props {
  selectedCount: number;
  demo: boolean;
  busy: boolean;
  draft: EmailDraft | null;
  estimatedCost: string;
  onDraft: (opts: { audience: Audience; recipientName: string; senderName: string }) => void;
  onEdit: (draft: EmailDraft) => void;
}

export function EmailPanel(props: Props) {
  const [audience, setAudience] = useState<Audience>("stakeholder");
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState("");
  const [copied, setCopied] = useState(false);

  async function copy() {
    if (!props.draft) return;
    await navigator.clipboard.writeText(`Subject: ${props.draft.subject}\n\n${props.draft.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const mailto = props.draft
    ? `mailto:?subject=${encodeURIComponent(props.draft.subject)}&body=${encodeURIComponent(props.draft.body)}`
    : "#";

  return (
    <section className="card">
      <div className="card-head">
        <h2><span className="step">4</span>Summary email</h2>
      </div>
      <div className="grid3">
        <label className="field">
          <span>Audience</span>
          <select value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
            <option value="stakeholder">Internal business stakeholder</option>
            <option value="counterparty">The other side's contracts contact</option>
          </select>
        </label>
        <label className="field">
          <span>Recipient name</span>
          <input value={recipientName} placeholder="Optional" onChange={(e) => setRecipientName(e.target.value)} />
        </label>
        <label className="field">
          <span>Your name</span>
          <input value={senderName} placeholder="Optional" onChange={(e) => setSenderName(e.target.value)} />
        </label>
      </div>
      <div className="row spread actions">
        <span className="meta">{props.demo ? "Demo mode: written from a template, no cost" : `Estimated cost: ${props.estimatedCost}`}</span>
        <button
          className="primary"
          disabled={props.selectedCount === 0 || props.busy}
          onClick={() => props.onDraft({ audience, recipientName, senderName })}
        >
          {props.busy ? "Drafting..." : `Draft email from ${props.selectedCount} issue${props.selectedCount === 1 ? "" : "s"}`}
        </button>
      </div>
      {props.draft && (
        <div className="draft">
          <label className="field">
            <span>Subject</span>
            <input value={props.draft.subject} onChange={(e) => props.onEdit({ ...props.draft!, subject: e.target.value })} />
          </label>
          <label className="field">
            <span>Body (edit freely before sending)</span>
            <textarea className="email-body" value={props.draft.body} onChange={(e) => props.onEdit({ ...props.draft!, body: e.target.value })} />
          </label>
          <div className="row">
            <button className="secondary" onClick={copy}>{copied ? "Copied" : "Copy email"}</button>
            <a className="button secondary" href={mailto}>Open in my email app</a>
          </div>
          <p className="hint">The tool never sends email. You review the draft and send it yourself.</p>
        </div>
      )}
    </section>
  );
}
