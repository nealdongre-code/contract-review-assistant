import { useState } from "react";
import { SAMPLE_CONTRACTS } from "../demo/demoData";
import { estimateTokens } from "../lib/pricing";

interface Props {
  contractName: string;
  contractText: string;
  demo: boolean;
  busy: boolean;
  estimatedCost: string;
  onContract: (name: string, text: string, sampleId: string | null) => void;
  onReview: () => void;
}

const BASE = import.meta.env.BASE_URL;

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
      const text = await extractText(file);
      // In demo mode, a sample file uploaded from disk still maps to its saved results.
      const sample = SAMPLE_CONTRACTS.find((s) => file.name.startsWith(s.fileBase));
      props.onContract(file.name, text, sample?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setReading(false);
    }
  }

  const words = props.contractText ? props.contractText.split(/\s+/).length : 0;
  const unknownInDemo = props.demo && props.contractText && !SAMPLE_CONTRACTS.some((s) => s.text === props.contractText || props.contractName.startsWith(s.fileBase));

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
        <span className="hint">Or use a sample contract (all fictional):</span>
        {SAMPLE_CONTRACTS.map((s) => (
          <div key={s.id} className="sample">
            <button className="link" onClick={() => props.onContract(s.name, s.text, s.id)}>{s.name}</button>
            <span className="downloads">
              <a href={`${BASE}samples/${s.fileBase}.pdf`} download>PDF</a>
              <a href={`${BASE}samples/${s.fileBase}.docx`} download>Word</a>
            </span>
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
      {unknownInDemo && (
        <p className="hint">Demo mode only has saved results for the three sample contracts. Switch to Live mode to review your own file.</p>
      )}
      <div className="row spread actions">
        <span className="meta">{props.demo ? "Demo mode: no API key needed, no cost" : `Estimated cost: ${props.estimatedCost}`}</span>
        <button className="primary" disabled={!props.contractText || props.busy || !!unknownInDemo} onClick={props.onReview}>
          {props.busy ? "Reviewing..." : "Review contract"}
        </button>
      </div>
    </section>
  );
}
