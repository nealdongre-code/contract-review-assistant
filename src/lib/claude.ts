import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { costUsd } from "./pricing";
import { EmailSchema, ReviewSchema } from "./types";
import type { Audience, EmailDraft, Issue, Review, UsageRecord } from "./types";

/*
 * All Claude calls happen here. The app has no server: the browser calls the
 * Claude API directly with the user's own key, so nobody else can spend it.
 */

function client(apiKey: string): Anthropic {
  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

// If a safety classifier declines a request, the API retries it on a fallback model
// chosen by Anthropic ("default"), instead of failing the review.
const FALLBACK: { betas: Anthropic.Beta.AnthropicBeta[]; fallbacks: "default" } = {
  betas: ["server-side-fallback-2026-07-01"],
  fallbacks: "default",
};

const REVIEW_SYSTEM = `You are an experienced commercial contracts attorney reviewing a contract for the client described in the playbook. Review only from that client's point of view.

Do two things:
1. Apply every rule in the playbook. Flag each place where the contract breaks or fails to meet a rule, with source "playbook" and the rule's number and name in playbook_rule. A missing protection that a rule requires is an issue too.
2. Add your own analysis. Flag other terms a careful attorney would raise for this client even though no rule covers them (for example sole-remedy clauses, suspension rights, deemed acceptance, hidden fees, or one-sided obligations). Use source "claude_analysis" and playbook_rule null.

Rules for the output:
- Quote contract language exactly. Never invent clauses or section numbers.
- One issue per distinct problem. If one clause breaks two rules, list it once under the more important rule and mention the other in the explanation.
- Severity: "high" means do not sign without fixing; "medium" means should negotiate; "low" means nice to have.
- Recommendations must be concrete: say what to change and, where useful, propose replacement language.
- Order issues from most to least severe.`;

function usageRecord(label: string, response: { model: string; usage: { input_tokens: number; output_tokens: number } }): UsageRecord {
  const { input_tokens, output_tokens } = response.usage;
  return {
    label,
    model: response.model,
    inputTokens: input_tokens,
    outputTokens: output_tokens,
    costUsd: costUsd(response.model, input_tokens, output_tokens),
    demo: false,
  };
}

function checkStop(stopReason: string | null): void {
  if (stopReason === "refusal") throw new Error("Claude declined this request. Try a different contract or rephrase the playbook.");
  if (stopReason === "max_tokens") throw new Error("The response was cut off because it ran too long. Try a shorter contract.");
}

export async function reviewContract(args: {
  apiKey: string;
  model: string;
  playbook: string;
  contractText: string;
}): Promise<{ review: Review; usage: UsageRecord }> {
  const response = await client(args.apiKey).beta.messages.parse({
    model: args.model,
    max_tokens: 16000,
    ...FALLBACK,
    thinking: { type: "adaptive" },
    // Medium effort keeps reviews thorough without paying for maximum reasoning on every run.
    output_config: { effort: "medium", format: betaZodOutputFormat(ReviewSchema) },
    system: REVIEW_SYSTEM,
    messages: [
      {
        role: "user",
        content: `<playbook>\n${args.playbook}\n</playbook>\n\n<contract>\n${args.contractText}\n</contract>\n\nReview the contract against the playbook and return the issues.`,
      },
    ],
  });
  checkStop(response.stop_reason);
  const parsed = response.parsed_output;
  if (!parsed) throw new Error("Claude's response could not be read. Please try again.");
  const review: Review = {
    ...parsed,
    issues: parsed.issues.map((issue, i) => ({ ...issue, id: `issue-${i + 1}` })),
  };
  return { review, usage: usageRecord("Contract review", response) };
}

const AUDIENCE_INSTRUCTIONS: Record<Audience, string> = {
  stakeholder:
    "Write to an internal business stakeholder at our company who is not a lawyer. Explain each issue's business risk in plain English, say what we plan to ask for, and close by asking for their input or approval to proceed.",
  counterparty:
    "Write to the other side's contracts contact. Be professional, firm, and collaborative. For each issue, state our requested change and the proposed language. Do not reveal our internal playbook or describe issues as internal policy.",
};

export async function draftEmail(args: {
  apiKey: string;
  model: string;
  review: Review;
  issues: Issue[];
  audience: Audience;
  recipientName: string;
  senderName: string;
}): Promise<{ email: EmailDraft; usage: UsageRecord }> {
  const issueList = args.issues
    .map(
      (it, i) =>
        `${i + 1}. ${it.title} [${it.severity}] (${it.clause_reference})\n   Quote: "${it.quoted_text}"\n   Why: ${it.explanation}\n   Ask: ${it.recommendation}`,
    )
    .join("\n");

  const response = await client(args.apiKey).beta.messages.parse({
    model: args.model,
    max_tokens: 8000,
    ...FALLBACK,
    thinking: { type: "adaptive" },
    output_config: { effort: "low", format: betaZodOutputFormat(EmailSchema) },
    system:
      "You draft clear, concise emails for a commercial contracts attorney. Cover only the issues provided, in the order given. Use short paragraphs or a numbered list. No markdown formatting, since the text will be pasted into an email client.",
    messages: [
      {
        role: "user",
        content: `${AUDIENCE_INSTRUCTIONS[args.audience]}

Contract: ${args.review.contract_title} (${args.review.contract_type}) with ${args.review.counterparty}.
Recipient name: ${args.recipientName || "(not given; use a generic greeting)"}
Sender name: ${args.senderName || "(not given; leave a [Your name] placeholder)"}

Issues to include:
${issueList}`,
      },
    ],
  });
  checkStop(response.stop_reason);
  const email = response.parsed_output;
  if (!email) throw new Error("Claude's response could not be read. Please try again.");
  return { email, usage: usageRecord("Email draft", response) };
}

/** Turn SDK errors into messages a non-developer can act on. */
export function friendlyError(err: unknown): string {
  if (err instanceof Anthropic.AuthenticationError) return "Your API key was rejected. Check it in Settings.";
  if (err instanceof Anthropic.PermissionDeniedError) return "This API key does not have access to that model.";
  if (err instanceof Anthropic.RateLimitError) return "Rate limit reached. Wait a minute and try again.";
  if (err instanceof Anthropic.BadRequestError) {
    if (/credit balance/i.test(err.message)) return "Your Anthropic account is out of credits. Add credits in the Claude Console.";
    return `The request was rejected: ${err.message}`;
  }
  if (err instanceof Anthropic.APIConnectionError) return "Could not reach the Claude API. Check your internet connection.";
  if (err instanceof Anthropic.APIError) return `Claude API error: ${err.message}`;
  return err instanceof Error ? err.message : String(err);
}
