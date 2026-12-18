import { MODELS } from "../lib/pricing";

interface Props {
  apiKey: string;
  remember: boolean;
  model: string;
  onApiKey: (key: string) => void;
  onRemember: (remember: boolean) => void;
  onModel: (model: string) => void;
  onClose: () => void;
}

export function SettingsPanel(props: Props) {
  return (
    <section className="card settings">
      <div className="card-head">
        <h2>Settings</h2>
        <button className="ghost" onClick={props.onClose}>Close</button>
      </div>
      <label className="field">
        <span>Anthropic API key</span>
        <input
          type="password"
          autoComplete="off"
          placeholder="sk-ant-..."
          value={props.apiKey}
          onChange={(e) => props.onApiKey(e.target.value.trim())}
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={props.remember} onChange={(e) => props.onRemember(e.target.checked)} />
        Remember this key in this browser
      </label>
      <p className="hint">
        Your key stays in your browser and is sent only to Anthropic. Get one in the{" "}
        <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">Claude Console</a>. API usage is billed by
        Anthropic separately from claude.ai plans. Setting a monthly spend limit in the Console is a good idea.
      </p>
      <label className="field">
        <span>Model</span>
        <select value={props.model} onChange={(e) => props.onModel(e.target.value)}>
          {Object.entries(MODELS).map(([id, m]) => (
            <option key={id} value={id}>
              {m.label}: ${m.input} in / ${m.output} out per million tokens
            </option>
          ))}
        </select>
      </label>
    </section>
  );
}
