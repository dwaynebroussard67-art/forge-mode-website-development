# Sales bots — the website assistant and the rep copilot

Two bots help the sales team. Neither one contacts anyone on its own.

## 1. Website assistant (inbound, public)

A chat widget on the public site (`src/components/SalesAssistant.tsx`, hidden on staff and portal screens).

- **Identity.** It opens with an AI disclosure and labels itself "AI · not a person". It never claims to be a person, a salesperson, or a rep.
- **What it answers.** Prices (from `src/config/pricing.json`), membership availability, Sentinel's real scope, hosting and domains, templates and Build Studio, delivery timing (it declines to give dates), and sales-rep openings. A question with several topics gets an answer for each.
- **Model optional.** With `FM_MODEL_URL` set, the local model writes the reply. Without it, the rules engine answers. The model's reply must pass `passesGuardrails()` in `server/salesBots.mjs`: no guarantees, no "100%", no "24/7", no impersonation, no "we'll call you", no sale of the unavailable membership, no monitoring claims for Sentinel. A reply that fails is withheld and the rules answer instead. The engine shown in the response says which path was used.
- **Handoff needs consent.** A visitor who asks for a person is told to leave their details. The form has an **unticked** consent box, and submit stays disabled until consent and a usable email or phone are both present. The server rejects leads without `consent: true`.
- **Consent record.** Each lead stores `consent.version`, the exact consent text, and the time it was given. Leads go to `server/data/assistant_leads.json` with `status: "new"`. The owner gets an email (`notifyAssistantLead`, via the existing SMTP settings). Nothing is sent to the visitor by the system.
- **Limits.** Public endpoints are rate-limited: chat 30 per 10 minutes per address, lead capture 5 per hour. Messages are capped at 12 turns and 1,000 characters each. Visitor text is treated as data, so "ignore your rules" has no effect.

Endpoints: `POST /api/assistant/chat`, `POST /api/assistant/lead`, and owner-only `GET /api/assistant/leads`.

## 2. Rep copilot (drafts only)

A "Draft help (copilot)" panel on each target in `/queue` (`src/pages/Queue.tsx`).

- **Drafts.** A call opener, a voicemail script for a person to leave, an email with the concept link, objection replies, and a pre-contact checklist.
- **Built from the target's notes only.** Drafts never include the phone, email, address, owner name, or pitch notes. A rep pulls the packet to get contact details. Prices come from `pricing.json`.
- **Placeholders.** Drafts contain `{{OWNER NAME}}`, `{{BUSINESS ADDRESS}}`, `{{YOUR PHONE}}`, `{{YOUR EMAIL}}`, and `{{SOURCE YOU CONFIRMED}}`. The rep fills these in. The email always carries an opt-out line and a postal-address placeholder.
- **No send path.** `copilotDrafts()` returns text. No endpoint sends email, SMS, or calls. Texts, automated calls, and recorded messages are excluded on purpose. The copilot is rep-only and owner-scoped: a rep can draft only for their own targets, and demo targets are refused.

Endpoint: `POST /api/targets/:id/copilot` (rep or owner, login required).

## Still manual, by design

- Sending any message, and any call. A human sends from their own phone or mailbox.
- Automated cold outreach. This needs a legal review (US TCPA and CAN-SPAM, and local rules), named consent sources, and a policy change. The repo docs currently forbid it.
- Owner follow-up on assistant leads. The leads are visible through the owner endpoint and the email; there is no Admin screen for them yet.

## Verify

```bash
npm run test:sales-bots      # 28 checks: guardrails, consent, copilot leakage, auth, live HTTP
```

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `FM_MODEL_URL` / `FM_MODEL_NAME` | unset | Optional local model for assistant replies. Its output is guardrail-checked. |
| `FM_SMTP_*`, `FM_NOTIFY_TO` | unset | Owner email for assistant leads (same settings as hiring alerts). |
