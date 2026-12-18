import { useEffect, useMemo, useState } from "react";
import { ContractPanel } from "./components/ContractPanel";
import { EmailPanel } from "./components/EmailPanel";
import { IssuesPanel } from "./components/IssuesPanel";
import { PlaybookPanel } from "./components/PlaybookPanel";
import { SettingsPanel } from "./components/SettingsPanel";
import { UsageBar } from "./components/UsageBar";
import { DEFAULT_PLAYBOOK } from "./lib/samples";
import { draftEmail, friendlyError, reviewContract } from "./lib/claude";
import { DEFAULT_MODEL, MODELS, costUsd, estimateTokens, formatUsd } from "./lib/pricing";
import * as store from "./lib/storage";
import type { Audience, EmailDraft, Playbook, Review, UsageRecord } from "./lib/types";

export default function App() {
  const [showSettings, setShowSettings] = useState(() => !store.loadApiKey());
  const [apiKey, setApiKey] = useState(store.loadApiKey);
  const [remember, setRemember] = useState(() => !!store.loadApiKey());
  const [model, setModel] = useState(() => {
    const saved = store.loadModel();
    return saved && saved in MODELS ? saved : DEFAULT_MODEL;
  });

  const [playbooks, setPlaybooks] = useState<Playbook[]>(() => store.loadPlaybooks([DEFAULT_PLAYBOOK]));
  const [playbookId, setPlaybookId] = useState(() => playbooks[0].id);
  const playbook = playbooks.find((p) => p.id === playbookId) ?? playbooks[0];

  const [contractName, setContractName] = useState("");
  const [contractText, setContractText] = useState("");

  const [review, setReview] = useState<Review | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [email, setEmail] = useState<EmailDraft | null>(null);
  const [busy, setBusy] = useState<"review" | "email" | null>(null);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<UsageRecord[]>([]);

  useEffect(() => store.savePlaybooks(playbooks), [playbooks]);
  useEffect(() => store.saveApiKey(apiKey, remember), [apiKey, remember]);
  useEffect(() => store.saveModel(model), [model]);

  // Pre-run estimates assume about 3,000 output tokens for a review and 1,000 for an email.
  const reviewEstimate = useMemo(
    () => formatUsd(costUsd(model, estimateTokens(playbook.text + contractText) + 500, 3000)),
    [model, playbook.text, contractText],
  );
  const emailEstimate = formatUsd(costUsd(model, 1500 + checked.size * 200, 1000));

  function resetResults() {
    setReview(null);
    setChecked(new Set());
    setEmail(null);
    setError("");
  }

  function handleContract(name: string, text: string) {
    setContractName(name);
    setContractText(text);
    resetResults();
  }

  async function handleReview() {
    setError("");
    setEmail(null);
    setChecked(new Set());
    if (!apiKey) {
      setShowSettings(true);
      return setError("Add your Anthropic API key in Settings to run a review.");
    }
    setBusy("review");
    setReview(null);
    try {
      const result = await reviewContract({ apiKey, model, playbook: playbook.text, contractText });
      setReview(result.review);
      setUsage((u) => [...u, result.usage]);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  async function handleDraft(opts: { audience: Audience; recipientName: string; senderName: string }) {
    if (!review) return;
    const issues = review.issues.filter((i) => checked.has(i.id));
    setError("");
    setBusy("email");
    try {
      const result = await draftEmail({ apiKey, model, review, issues, ...opts });
      setEmail(result.email);
      setUsage((u) => [...u, result.usage]);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  function updatePlaybook(updated: Playbook) {
    setPlaybooks((all) => all.map((p) => (p.id === updated.id ? updated : p)));
  }

  function addPlaybook() {
    const fresh: Playbook = { id: `pb-${Date.now()}`, name: "New playbook", text: "" };
    setPlaybooks((all) => [...all, fresh]);
    setPlaybookId(fresh.id);
  }

  function deletePlaybook(id: string) {
    const rest = playbooks.filter((p) => p.id !== id);
    setPlaybooks(rest);
    setPlaybookId(rest[0].id);
  }

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Contract Review Assistant</h1>
          <p className="tagline">Plain-English playbooks · Claude-powered review · Summary emails you control</p>
        </div>
        <div className="row">
          <button className="secondary" onClick={() => setShowSettings(!showSettings)}>Settings</button>
        </div>
      </header>

      {showSettings && (
        <SettingsPanel
          apiKey={apiKey}
          remember={remember}
          model={model}
          onApiKey={setApiKey}
          onRemember={setRemember}
          onModel={setModel}
          onClose={() => setShowSettings(false)}
        />
      )}

      {error && <div className="error banner-error">{error}</div>}

      <main className="layout">
        <div className="col">
          <PlaybookPanel
            playbooks={playbooks}
            selectedId={playbook.id}
            onSelect={setPlaybookId}
            onChange={updatePlaybook}
            onAdd={addPlaybook}
            onDelete={deletePlaybook}
          />
          <ContractPanel
            contractName={contractName}
            contractText={contractText}
            busy={busy === "review"}
            estimatedCost={reviewEstimate}
            onContract={handleContract}
            onReview={handleReview}
          />
        </div>
        <div className="col">
          {busy === "review" && (
            <section className="card loading">
              <div className="spinner" />
              <p>Claude is reviewing the contract against your playbook. This usually takes 30 to 90 seconds...</p>
            </section>
          )}
          {!review && busy !== "review" && (
            <section className="card empty">
              <h2>How it works</h2>
              <ol>
                <li>Write or pick a playbook of review rules in plain English.</li>
                <li>Upload a contract or pick a sample.</li>
                <li>Claude flags issues from your playbook plus its own analysis. Check the ones worth raising.</li>
                <li>Draft a summary email from just the checked issues, edit it, and send it yourself.</li>
              </ol>
            </section>
          )}
          {review && (
            <>
              <IssuesPanel review={review} checked={checked} onToggle={toggle} onSetAll={(ids) => setChecked(new Set(ids))} />
              <EmailPanel
                selectedCount={checked.size}
                busy={busy === "email"}
                draft={email}
                estimatedCost={emailEstimate}
                onDraft={handleDraft}
                onEdit={setEmail}
              />
            </>
          )}
        </div>
      </main>

      <UsageBar records={usage} />
      <p className="footnote">
        Built with Claude. Sample contracts are fictional. Not legal advice.
      </p>
    </div>
  );
}
