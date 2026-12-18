import { useState } from "react";
import { SAMPLE_CONTRACTS } from "../lib/samples";
import { estimateTokens } from "../lib/pricing";

interface Props {
  contractName: string;
  contractText: string;
  busy: boolean;
  estimatedCost: string;
  onContract: (name: string, text: string) => void;
  onReview: () => void;
}

export function ContractPanel(props: Props) {
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const [showText, setShowText] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setReading(true);
    try {
      // PDF and Word parsers are large, so they load only when a file is uploaded.
      const { extractText } = await import("../lib/extract");
      props.onContract(file.name, await extractText(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setReading(false);
    }
  }

  const words = props.contractText ? props.contractText.split(/\s+/).length : 0;

  return (
    <section className="card">
      <div className="card-head">
        <h2><span className="step">2</span>Contract</h2>
      </div>
      <div
        className="dropzone"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files[0]);
        }}
      >
        <p><strong>Drop a PDF or Word file here</strong> or</p>
        <label className="button secondary">
          Choose file
          <input type="file" accept=".pdf,.docx,.txt,.md" hidden onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
      </div>
      <div className="samples">
        <span className="hint">Or load a sample contract:</span>
        {SAMPLE_CONTRACTS.map((s) => (
          <div key={s.id} className="sample">
            <button className="link" onClick={() => props.onContract(s.name, s.text)}>{s.name}</button>
          </div>
        ))}
      </div>
      {reading && <p className="meta">Reading file...</p>}
      {error && <p className="error">{error}</p>}
      {props.contractText && (
        <div className="loaded">
          <div className="row spread">
            <span>
              <strong>{props.contractName}</strong>
              <span className="meta"> · {words.toLocaleString()} words · about {estimateTokens(props.contractText).toLocaleString()} tokens</span>
            </span>
            <button className="ghost" onClick={() => setShowText(!showText)}>{showText ? "Hide text" : "Show text"}</button>
          </div>
          {showText && <pre className="contract-text">{props.contractText}</pre>}
        </div>
      )}
      <div className="row spread actions">
        <span className="meta">Estimated cost: {props.estimatedCost}</span>
        <button className="primary" disabled={!props.contractText || props.busy} onClick={props.onReview}>
          {props.busy ? "Reviewing..." : "Review contract"}
        </button>
      </div>
    </section>
  );
}
