import { useEffect, useMemo, useState } from "react";
import { ContractPanel } from "./components/ContractPanel";
import { EmailPanel } from "./components/EmailPanel";
import { IssuesPanel } from "./components/IssuesPanel";
import { PlaybookPanel } from "./components/PlaybookPanel";
import { SettingsPanel } from "./components/SettingsPanel";
import { UsageBar } from "./components/UsageBar";
import { DEFAULT_PLAYBOOK, SAMPLE_CONTRACTS, savedReview, templateEmail } from "./demo/demoData";
import { draftEmail, friendlyError, reviewContract } from "./lib/claude";
import { DEFAULT_MODEL, MODELS, costUsd, estimateTokens, formatUsd } from "./lib/pricing";
import * as store from "./lib/storage";
import type { Audience, EmailDraft, Playbook, Review, UsageRecord } from "./lib/types";

type Mode = "demo" | "live";

export default function App() {
  const [mode, setMode] = useState<Mode>(() => (store.loadApiKey() ? "live" : "demo"));
  const [showSettings, setShowSettings] = useState(false);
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
  const [sampleId, setSampleId] = useState<string | null>(null);

  const [review, setReview] = useState<Review | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [email, setEmail] = useState<EmailDraft | null>(null);
  const [busy, setBusy] = useState<"review" | "email" | null>(null);
  const [error, setError] = useState("");
  const [usage, setUsage] = useState<UsageRecord[]>([]);

  const demo = mode === "demo";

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

  function handleContract(name: string, text: string, id: string | null) {
    setContractName(name);
    setContractText(text);
    setSampleId(id);
    resetResults();
  }

  function switchMode(next: Mode) {
    setMode(next);
    resetResults();
    if (next === "live" && !apiKey) setShowSettings(true);
  }

  async function handleReview() {
    setError("");
    setEmail(null);
    setChecked(new Set());
    if (demo) {
      const id = sampleId ?? SAMPLE_CONTRACTS.find((s) => s.text === contractText)?.id;
      const saved = id ? savedReview(id) : null;
      if (!saved) return setError("Demo mode only has saved results for the sample contracts.");
      setBusy("review");
      await new Promise((r) => setTimeout(r, 1200)); // a short pause so the demo feels like a review
      setReview(saved);
      setUsage((u) => [...u, { label: "Contract review", model, inputTokens: 0, outputTokens: 0, costUsd: 0, demo: true }]);
      setBusy(null);
      return;
    }
    if (!apiKey) {
      setShowSettings(true);
      return setError("Add your Anthropic API key in Settings to run a live review.");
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
    if (demo) {
      setEmail(templateEmail({ review, issues, ...opts }));
      setUsage((u) => [...u, { label: "Email draft", model, inputTokens: 0, outputTokens: 0, costUsd: 0, demo: true }]);
      return;
    }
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
          <div className="toggle" role="group" aria-label="Mode">
            <button className={demo ? "on" : ""} onClick={() => switchMode("demo")}>Demo</button>
            <button className={!demo ? "on" : ""} onClick={() => switchMode("live")}>Live</button>
          </div>
          <button className="secondary" onClick={() => setShowSettings(!showSettings)}>Settings</button>
        </div>
      </header>

      {demo && (
        <div className="banner">
          <strong>Demo mode.</strong> Try the full workflow on fictional sample contracts. The flagged issues are example results prepared
          in advance for the sample playbook, not a live AI review, so playbook edits do not change them. No API key is needed and nothing
          is sent anywhere. Switch to <strong>Live</strong> to have Claude review a contract using your own API key.
        </div>
      )}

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
            demo={demo}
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
              <p>{demo ? "Loading the example review..." : "Claude is reviewing the contract against your playbook. This usually takes 30 to 90 seconds..."}</p>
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
              <IssuesPanel review={review} checked={checked} demo={demo} onToggle={toggle} onSetAll={(ids) => setChecked(new Set(ids))} />
              <EmailPanel
                selectedCount={checked.size}
                demo={demo}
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
        Built with Claude. Sample contracts are fictional. Not legal advice.{" "}
        <a href="https://github.com/nealdongre-code/contract-review-assistant" target="_blank" rel="noreferrer">Source on GitHub</a>
      </p>
    </div>
  );
}
