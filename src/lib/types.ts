import { z } from "zod/v4";

/** One problem Claude found in the contract. */
export const IssueSchema = z.object({
  title: z.string().describe("Short headline for the issue, under 12 words."),
  clause_reference: z.string().describe('Section number and heading, e.g. "Section 12.1 (Limitation of Liability)".'),
  quoted_text: z.string().describe("The exact contract language at issue, quoted verbatim and kept short."),
  source: z
    .enum(["playbook", "claude_analysis"])
    .describe('"playbook" if it breaks a playbook rule, "claude_analysis" if no rule covers it.'),
  playbook_rule: z
    .string()
    .nullable()
    .describe("The number and name of the playbook rule it breaks, or null for claude_analysis issues."),
  severity: z.enum(["high", "medium", "low"]),
  explanation: z.string().describe("Why this matters to us, in 1 to 3 plain-English sentences."),
  recommendation: z.string().describe("The specific change to ask for, ideally with proposed replacement language."),
});

export const ReviewSchema = z.object({
  contract_title: z.string(),
  contract_type: z.string().describe('e.g. "SaaS subscription agreement".'),
  counterparty: z.string().describe("The other party's name."),
  overall_assessment: z.string().describe("Two or three sentences on the overall risk of signing as drafted."),
  issues: z.array(IssueSchema).describe("Every issue found, most severe first."),
});

export const EmailSchema = z.object({
  subject: z.string(),
  body: z.string().describe("Plain text email body with no markdown."),
});

export type IssueFromModel = z.infer<typeof IssueSchema>;
export type Issue = IssueFromModel & { id: string };
export type Review = Omit<z.infer<typeof ReviewSchema>, "issues"> & { issues: Issue[] };
export type EmailDraft = z.infer<typeof EmailSchema>;

export type Audience = "stakeholder" | "counterparty";

export interface Playbook {
  id: string;
  name: string;
  text: string;
}

export interface UsageRecord {
  label: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  demo: boolean;
}
