# ulolo-skills

**Turn the day-to-day work of running outdoor activities and multi-platform content ops into skills your AI assistant can actually follow.**

[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Skills](https://img.shields.io/badge/skills-16%20ready-brightgreen.svg)](#skill-matrix)
[![Connector](https://img.shields.io/badge/connector-ulolo--mzg%201.11.0-green.svg)](connectors/ulolo-mzg/README.md)

---

## What this solves

If you run an outdoor club, sell activity sign-ups, plan team-building days, or manage several social accounts alone, you keep hitting the same three walls:

1. **The same task is done repeatedly, but never the same way.** Writing a trip post, posting to Xiaohongshu, answering pricing questions, exporting the day's sign-ups — each has an invisible set of house rules. They live in someone's head, and quality drops the moment that person is away.
2. **AI writes well, but it doesn't know your rules.** It doesn't know your refund policy can't be improvised, that sign-up lists must not carry phone numbers, that publishing requires validation and a similarity check first. A general assistant gives you an answer that merely *looks* usable.
3. **The tools exist, but they don't chain.** Accounts, materials, validation, publishing, and result checks are five separate moves that a human has to sequence by memory.

These skills encode **the order, the boundaries, and the house rules** into an SOP an assistant can execute — so it finishes one whole job inside your rules, instead of handing you text you still have to rework.

---

## Skill matrix

Status: **ready** = usable as-is in `core/skills/`, currently version 2.0.0. All 16 are implemented — no design drafts, no empty shells.

| Domain | Skill | What it does | Needs connector | Status |
|---|---|---|---|---|
| Content | `outdoor-post-builder` | Scattered route notes → 11-section bilingual activity post + itinerary/cost/sign-up copy + multi-platform blurbs | No | ready |
| Content | `social-copy-multi` | One draft into six channels (Xiaohongshu, Douyin script, Shipinhao, Moments, WeChat article, Weibo) with a locked fact sheet and per-version re-check | No | ready |
| Content | `poster-brief` | Poster / cover brief: size and placement, three-level hierarchy, four-part key visual, acceptance checklist (renders when generation is available) | No | ready |
| Customer & orders | `outdoor-daily-ops` | Shop daily-ops entry point: group-date audit, today's sign-ups, to-do rollup, export, covers & materials, early-bird pricing, virtual sign-up counts, group confirmation | Yes | ready |
| Customer & orders | `outdoor-customer-service` | Triage four ticket types (inquiry / refund / reschedule / complaint), pull booking facts read-only, apply a refund decision table, draft four-part replies; refund approval stays manual | Yes (read) | ready |
| Product & activity | `ulolo-team-building-planner` | Needs diagnosis → 2–3 option comparison, agenda, icebreakers, budget, safety plan, announcement copy | No | ready |
| Product & activity | `outdoor-activity-launch` | Sessions and price tiers → early-bird pricing with batch rollback → three-spec materials → cover → group formation, plus a 12-item pre-launch checklist and rollback matrix; creating the activity itself stays in the admin | Yes (write) | ready |
| Social matrix | `mzg-publish-sop` | Full publishing flow: accounts → fields → materials → validate → similarity → dry-run → confirmed publish → result check | Yes | ready |
| Social matrix | `mzg-account-matrix` | Inventory accounts/groups/hosts/proxies, posting windows, five-dimension personas, frequent places, provisioning, login health checks and off-line playbook | Yes (write) | ready |
| Data & reporting | `daily-report` | Seven-section daily and comparison-based weekly report from read-only tools, with explicit data gaps | Yes (read) | ready |
| Data & reporting | `data-reconcile` | Reconciliation and triage: three comparison tables plus a publish-failure decision tree, output as an ID-level discrepancy list | Yes (read) | ready |
| General office | `meeting-notes` | Three-layer minutes (attributed discussion / numbered decisions / six-field actions) plus full, summary and per-owner versions | No | ready |
| General office | `doc-builder` | Four-part documents (problem, judgment, action, acceptance), SOP and external-letter skeletons, language discipline and checklist | No | ready |
| General office | `sheet-analyst` | Definitions first → eight health checks → reconcile meanings → four-step anomaly isolation → conclusion/evidence/action report | No | ready |
| General office | `deck-builder` | One-line thesis, storyline, page budget, per-slide cards (conclusion title, three points, evidence, script) | No | ready |
| General office | `email-composer` | Five registers, subject-states-the-ask skeleton, four-stage follow-up, notice templates, pre-send check | No | ready |

> All 16 skills are **ready** — no empty shells. The five general-office skills, multi-channel copy, poster briefs and team building need no connector; the rest take effect once the Ulolo connector is attached, and every write defaults to preview and only lands after explicit confirmation.

---

## What it actually delivers

Not text you have to rework — a structured conclusion. Two cases:

**Someone wants a refund** → `outdoor-customer-service`

The decision table comes first (whose fault × how far along the trip is), then the wording:

| Situation | Verdict | Why |
|---|---|---|
| Cancelled because the group didn't form | Full refund, offer a reschedule first | No service delivered, no basis to keep the money |
| Officially cancelled for severe weather | Full refund or free reschedule | Not attributable to the customer |
| Customer's own reason, before the posted deadline | Refund per the posted rules, reschedule preferred | Rules were published |
| Customer's own reason, last minute | Deduct per the rules, name the incurred cost | Coach, guide and tickets are already paid |
| Complaint after the trip | Don't adjudicate on the spot — escalate | Needs fact-finding |

Replies follow four parts: acknowledge (name the concrete thing, not "we understand how you feel") → facts (only what was verified) → options (two, never one) → next step (time + owner + channel). **A refund amount is never promised on the spot** — the connector has no refund-approval tool, so the skill owns the judgment and the wording, and approval stays manual. That is a deliberate boundary, not a gap.

**Today's report** → `daily-report`

Seven fixed sections: one-line conclusion / key numbers / anomalies / publishing status / today's to-dos / tomorrow's focus / data gaps. Every number carries its definition — "32 sign-ups (29 after dedup, 3 duplicates)" rather than "32 sign-ups"; anything the API didn't return goes into data gaps, never estimated.

---

## Why only 16

Not for lack of ideas — deliberately restrained. One test: **can this skill finish a job with nobody watching, and be verified once it's done?**

Cut on that basis: a generic "copywriting assistant" (quality isn't verifiable), generic "data analysis" (definitions are business-specific; generalizing produces platitudes), "travel guides" (boundless).

The 16 that stayed share three traits: each maps to a daily task with a clear start, a clear end and acceptance criteria; that task genuinely happens in our own shop every day; and the output is **something you can hand off**, not a to-do list.

The same test explains why only three are write-capable: writing wrong costs more than not writing. Every write defaults to preview, only lands after explicit confirmation, records a rollback batch id when batched, and is re-read with a read-only tool afterwards — a 200 from the write endpoint is never treated as proof.

---

## Quick start

### 1. Any assistant that reads `SKILL.md` (Cursor / Claude / others)

```bash
git clone https://github.com/Tanj0304/ulolo-skills.git
cd ulolo-skills
node build/build.mjs --platform generic
```

Point your host's skill directory at `dist/generic/skills/`.

> Why build: `core/` is the source. Connector setup steps and credential locations are `{{...}}` placeholders injected per platform — using the source directly would show unrendered placeholders.

### 2. Trae

```bash
node build/build.mjs --platform trae
node build/zip.mjs --platform trae
```

Output: two packages in `dist/trae/`, where the zip root *is* the plugin root (`package.json`, `.trae-plugin/plugin.json`, `assets/`, `skills/`):

| Package | Contents | Connector |
|---|---|---|
| `ulolo-outdoor-ops-<version>.zip` | Eleven outdoor-ops skills (activity posts, multi-channel copy, poster briefs, team building, customer service, launch checklist, account matrix, daily SOPs, reports, reconciliation, publishing SOP) | Required |
| `ulolo-office-kit-<version>.zip` | Five office skills (minutes, docs, spreadsheets, decks, email) | Not needed |

Import into Trae's plugin directory; for the connector you may also configure it manually with `connectors/ulolo-mzg/mcp.template.json`.

### 3. WorkBuddy

```bash
node build/build.mjs --platform workbuddy
node build/zip.mjs --platform workbuddy
```

Eighteen zips land in `dist/workbuddy/` (16 skills + connector + expert), each with a single top-level folder named after the asset — submit them one by one:

| zip | Contents |
|---|---|
| `mzg-publish-sop.zip` and 15 siblings | One skill (`SKILL.md` + templates) |
| `ulolo-mzg-connector.zip` | Connector (`connector-meta.json`, `token-schema.json`, `mcp.json`, icon, bundled skill) |
| `outdoor-activity-expert.zip` | Expert (`.codebuddy-plugin/plugin.json`, persona, avatar, bundled skills) |

The connector's `mcp.json` already points at the live endpoint; the only credential to fill is `MZG_API_KEY` as described by `token-schema.json`.

### 4. Doubao

```bash
node build/build.mjs --platform doubao
```

Each folder under `dist/doubao/<package>/` is an uploadable project (`plugin.json` + `project.json` + icon + `skills/`); the connector package also carries `mcp.json` and the auth declaration. The `id` in `plugin.json` is the platform-assigned `resourceId` — **do not edit it**, or the upload will no longer match the existing store entry.

---

## Connector `ulolo-mzg`

Every `mzg_*` tool comes from the Media Publisher MCP connector.

- Capabilities and permissions: [`connectors/ulolo-mzg/README.md`](connectors/ulolo-mzg/README.md)
- All tools with read/write grading: [`connectors/ulolo-mzg/tools.md`](connectors/ulolo-mzg/tools.md)
- Setup template: [`connectors/ulolo-mzg/mcp.template.json`](connectors/ulolo-mzg/mcp.template.json)
- Endpoint: `https://mcp.youluo.live/mcp/ulolo-mzg` (streamableHttp)

### Getting a key

Skills are not magic — write operations touch *your* data. Keys are self-issued by the shop admin:

1. Shop console → Settings → API Key → create a **merchant-level** key;
2. Grant `merchant:mzg:open` (add `merchant:mzg:provision` for environment provisioning);
3. The plaintext is shown once at creation. Put it in your host's credential settings — **never paste it into a chat**.

Tenant isolation is enforced by the key itself: one key can only touch its own shop's data, and cross-shop access is treated as "not found".

---

## About the project and its boundaries

ulolo (Hubei Youluo Technology Co., Ltd.) builds outdoor-activity and multi-tenant SaaS systems. These skills are the operating rules we use daily, with shop-specific details removed.

**Open sourced:** skill text, SOPs, templates, decision rules; connector tool definitions, permission docs, setup templates; the build and gate scripts that turn one source into per-platform packages.

**Not open sourced:** business backend, database migrations, production configuration; operational skills (release, rollback, SQL execution, server inspection); any real credentials, merchant data, or customer personal information.

In short: **you get the "how", not our machines.** Skills are free to use, modify, and redistribute. The production service and data behind the connector are outside this license — commercial access goes through the normal process.

---

## Contact

- Issues: <https://github.com/Tanj0304/ulolo-skills/issues>
- Discussions: <https://github.com/Tanj0304/ulolo-skills/discussions>
- Mirror: Gitee <https://gitee.com/tanj0304/ulolo-skills> (faster from mainland China; please file issues on GitHub so both sides share one backlog)
- Business / onboarding: open an issue labelled `commercial` at <https://github.com/Tanj0304/ulolo-skills/issues>; capabilities and limits are on <https://www.youluo.live/open/en/>
- Website: <https://www.youluo.live>

Please do not open a public issue for security reports — see [`SECURITY.md`](SECURITY.md).

---

## License and trademark

Code and documentation are licensed under [Apache-2.0](LICENSE), with [NOTICE](NOTICE).

`ulolo`, `优啰户外`, and `媒掌柜` are trademarks of Hubei Youluo Technology Co., Ltd. You may use and modify this repository freely, but **do not imply official endorsement** in derivative distributions.

---

## Contributing

Minimal steps for adding a skill, field conventions, and gate requirements are in [`CONTRIBUTING.md`](CONTRIBUTING.md). Before submitting:

```bash
node build/check.mjs
```

Four baseline gates (redaction / host-word isolation / placeholder integrity / frontmatter-manifest consistency) plus a fifth, **G5 capability reconciliation** — every tool a skill claims must be a real tool registered by the connector, with the correct read/write classification.

G5 earns its place: on its first run it caught 10 real defects — two skills that silently called tools they never declared, and eight places where a read-only tool was declared as a write tool. None of that is visible in plain text review; it only surfaces when you compare against truth generated from the connector source.
