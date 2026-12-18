import playbookText from "../../samples/playbook-cobaltreach-standard.md?raw";
import ndaText from "../../samples/mutual-nda-orchidline.md?raw";
import saasText from "../../samples/saas-agreement-lumenvale.md?raw";
import contractorText from "../../samples/contractor-agreement-saltmarsh.md?raw";
import type { Audience, EmailDraft, Issue, Playbook, Review } from "../lib/types";
import { SAVED_REVIEWS } from "./reviews";

export const DEFAULT_PLAYBOOK: Playbook = {
  id: "cobaltreach-standard",
  name: "Cobaltreach standard commercial playbook",
  text: playbookText.trim(),
};

export interface SampleContract {
  id: string;
  name: string;
  fileBase: string;
  text: string;
}

/** Fictional sample contracts. They contain no real client or confidential information. */
export const SAMPLE_CONTRACTS: SampleContract[] = [
  { id: "saas", name: "SaaS subscription agreement (Lumenvale Software)", fileBase: "saas-agreement-lumenvale", text: saasText },
  { id: "nda", name: "Mutual NDA (Orchidline Robotics)", fileBase: "mutual-nda-orchidline", text: ndaText },
  { id: "contractor", name: "Contractor agreement (Saltmarsh Creative Agency)", fileBase: "contractor-agreement-saltmarsh", text: contractorText },
];

export function savedReview(sampleId: string): Review | null {
  const saved = SAVED_REVIEWS[sampleId];
  if (!saved) return null;
  return { ...saved, issues: saved.issues.map((issue, i) => ({ ...issue, id: `issue-${i + 1}` })) };
}

/** Demo mode writes the email from a template, so it reflects exactly the issues the user checked. */
export function templateEmail(args: {
  review: Review;
  issues: Issue[];
  audience: Audience;
  recipientName: string;
  senderName: string;
}): EmailDraft {
  const { review, issues, audience } = args;
  const greeting = args.recipientName ? `Hi ${args.recipientName},` : "Hi,";
  const sender = args.senderName || "[Your name]";

  if (audience === "counterparty") {
    const items = issues
      .map((it, i) => `${i + 1}. ${it.clause_reference}: ${it.title}\n   Requested change: ${it.recommendation}`)
      .join("\n\n");
    return {
      subject: `${review.contract_title}: Cobaltreach comments`,
      body: `${greeting}\n\nThank you for sending over the draft ${review.contract_title}. We have reviewed it and would like to discuss the following changes before signing:\n\n${items}\n\nWe are happy to walk through these on a call this week. Please let us know a time that works, or send a revised draft and we will turn it around quickly.\n\nBest regards,\n${sender}\nCobaltreach Freight Co.`,
    };
  }

  const high = issues.filter((it) => it.severity === "high").length;
  const highNote = !high ? "" : high === issues.length ? (issues.length === 1 ? ", and it is high priority" : ", all of them high priority") : `, ${high} of which I consider high priority`;
  const from = review.counterparty.endsWith(".") ? review.counterparty : `${review.counterparty}.`;
  const items = issues
    .map((it, i) => `${i + 1}. ${it.title} (${it.severity} priority)\n   ${it.explanation}\n   What we will ask for: ${it.recommendation}`)
    .join("\n\n");
  return {
    subject: `Contract review: ${review.contract_title} with ${review.counterparty}`,
    body: `${greeting}\n\nI have reviewed the ${review.contract_type} from ${from} I recommend we do not sign it as drafted. Below ${issues.length === 1 ? "is the issue" : `are the ${issues.length} issues`} I think are worth raising${highNote}:\n\n${items}\n\nIf you are comfortable with this approach, I will send our comments to ${review.counterparty}. Let me know if any of these points matter more or less to the business than I have assumed.\n\nThanks,\n${sender}`,
  };
}
