# Contract Review Assistant

A web app that reviews contracts the way an in-house lawyer does: against a **playbook of rules written in plain English**, plus **Claude's own legal analysis**. You pick which flagged issues matter, and it drafts a **summary email** from just those issues for you to edit and send.

**Live demo:** https://nealdongre-code.github.io/contract-review-assistant/

> All sample contracts in this repo are fictional and contain no real client or confidential information. Nothing here is legal advice.

## What it does

1. **Playbooks in plain English.** Write rules like "Liability caps must be at least 12 months of fees" or "Governing law must be New York." Save several playbooks for different contract types.
2. **Upload a contract.** PDF, Word, or text. Text is extracted in the browser.
3. **Review with Claude.** Claude applies every playbook rule and adds issues a careful attorney would raise even when no rule covers them. Each issue shows the quoted clause, the rule it breaks (or "Claude's analysis"), a severity, and a concrete recommendation.
4. **You decide.** Check the issues worth raising.
5. **Summary email.** Draft an email for an internal stakeholder or for the other side, using only the checked issues. Edit it, then copy it or open it in your email app. The tool never sends email itself.

A usage bar shows the tokens and cost of every Claude call.

## How it's built

| Piece | Choice | Why |
| --- | --- | --- |
| Front end | React + TypeScript + Vite | Fast, simple, static |
| AI | Claude API via the official Anthropic TypeScript SDK | Structured outputs return issues as validated JSON |
| Model | Claude Sonnet 5.5 by default, Opus 5.5 optional | Strong legal reasoning at low cost |
| File parsing | pdf.js and mammoth.js | Everything stays in the browser |
| Hosting | GitHub Pages | Free, no server |

**No server, no shared key.** The browser calls the Claude API directly with the user's own API key, stored only in that browser. Visitors without a key use **Demo mode**, which shows example results prepared in advance for the sample contracts (not a live AI review), so the public site can never run up anyone's API bill.

**Structured outputs.** The review prompt asks Claude for a schema defined in [`src/lib/types.ts`](src/lib/types.ts) with Zod. The API guarantees the response matches it, so the checklist UI never breaks on malformed output.

**Key files**

- [`src/lib/claude.ts`](src/lib/claude.ts): prompts and API calls for the review and the email
- [`src/lib/types.ts`](src/lib/types.ts): the issue and email schemas
- [`src/lib/pricing.ts`](src/lib/pricing.ts): model prices and cost calculation
- [`samples/`](samples/): the fictional contracts and the sample playbook
- [`src/demo/reviews.ts`](src/demo/reviews.ts): example results used by Demo mode

## Cost

A full review plus email of a 10 to 15 page contract costs roughly 5 to 10 cents on Sonnet 5.5 at current [Claude API prices](https://platform.claude.com/docs/en/about-claude/pricing). API usage is billed by Anthropic separately from claude.ai subscriptions.

## Run it locally

```bash
npm install
npm run dev
```

Open the printed URL, switch to **Live**, and add an API key from the [Claude Console](https://platform.claude.com/settings/keys) under **Settings**.

## Refreshing the demo results

After a live review of a sample contract, click **Export results** to download the JSON, then paste it into `src/demo/reviews.ts` in place of that contract's example review. Then update the Demo mode wording in `src/components/DemoBanner.tsx` and this README.
