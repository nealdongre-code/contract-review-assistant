import type { Playbook } from "../lib/types";
import { estimateTokens } from "../lib/pricing";

interface Props {
  playbooks: Playbook[];
  selectedId: string;
  onSelect: (id: string) => void;
  onChange: (playbook: Playbook) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}

export function PlaybookPanel({ playbooks, selectedId, onSelect, onChange, onAdd, onDelete }: Props) {
  const current = playbooks.find((p) => p.id === selectedId) ?? playbooks[0];
  return (
    <section className="card">
      <div className="card-head">
        <h2><span className="step">1</span>Playbook</h2>
        <div className="row">
          <select value={current.id} onChange={(e) => onSelect(e.target.value)} aria-label="Choose playbook">
            {playbooks.map((p) => (
              <option key={p.id} value={p.id}>{p.name || "Untitled playbook"}</option>
            ))}
          </select>
          <button className="ghost" onClick={onAdd}>New</button>
          {playbooks.length > 1 && (
            <button className="ghost danger" onClick={() => onDelete(current.id)}>Delete</button>
          )}
        </div>
      </div>
      <p className="hint">Write your review rules in plain English. Claude applies every rule, then adds its own analysis.</p>
      <input
        className="title-input"
        value={current.name}
        placeholder="Playbook name"
        onChange={(e) => onChange({ ...current, name: e.target.value })}
      />
      <textarea
        className="playbook-text"
        value={current.text}
        placeholder={"Example:\n1. Liability caps must be at least 12 months of fees.\n2. Governing law must be New York."}
        onChange={(e) => onChange({ ...current, text: e.target.value })}
      />
      <p className="meta">Saved automatically in this browser · about {estimateTokens(current.text).toLocaleString()} tokens</p>
    </section>
  );
}
