import type { Playbook } from "./types";

// Everything is stored only in this browser's localStorage. Nothing is sent anywhere except to the Claude API.
const KEYS = { playbooks: "cra.playbooks", apiKey: "cra.apiKey", model: "cra.model" };

export function loadPlaybooks(fallback: Playbook[]): Playbook[] {
  try {
    const raw = localStorage.getItem(KEYS.playbooks);
    const parsed = raw ? (JSON.parse(raw) as Playbook[]) : null;
    return parsed && parsed.length ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function savePlaybooks(playbooks: Playbook[]): void {
  localStorage.setItem(KEYS.playbooks, JSON.stringify(playbooks));
}

export function loadApiKey(): string {
  return localStorage.getItem(KEYS.apiKey) ?? "";
}

/** The key is saved only when the user ticks "remember"; otherwise it lives in memory for this tab. */
export function saveApiKey(key: string, remember: boolean): void {
  if (remember && key) localStorage.setItem(KEYS.apiKey, key);
  else localStorage.removeItem(KEYS.apiKey);
}

export function loadModel(): string | null {
  return localStorage.getItem(KEYS.model);
}

export function saveModel(model: string): void {
  localStorage.setItem(KEYS.model, model);
}
