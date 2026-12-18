/**
 * Claude API list prices in US dollars per million tokens.
 * Source: https://platform.claude.com/docs/en/about-claude/pricing (checked December 2026).
 * Update these if Anthropic changes its prices.
 */
export const MODELS = {
  "claude-sonnet-5-5": { label: "Claude Sonnet 5.5 (recommended)", input: 2, output: 10 },
  "claude-opus-5-5": { label: "Claude Opus 5.5 (deeper, about 2x the cost)", input: 4, output: 20 },
} as const;

export type ModelId = keyof typeof MODELS;
export const DEFAULT_MODEL: ModelId = "claude-sonnet-5-5";

export function costUsd(model: string, inputTokens: number, outputTokens: number): number {
  const price = MODELS[model as ModelId] ?? MODELS[DEFAULT_MODEL];
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

/** Rough token estimate (about 4 characters per token) for showing cost before a run. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function formatUsd(value: number): string {
  if (value === 0) return "$0.00";
  if (value < 0.01) return "<$0.01";
  return `$${value.toFixed(value < 1 ? 3 : 2)}`;
}
