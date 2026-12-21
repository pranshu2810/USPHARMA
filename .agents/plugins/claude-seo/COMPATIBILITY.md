# Claude SEO Compatibility Report for Google Antigravity

Imported from `https://github.com/AgriciDaniel/claude-seo` (`v3.0.0`) into `.agents/plugins/claude-seo/` without altering any existing application files.

## Component Compatibility Summary

### 1. Compatible & Enabled (25 Skills)
Installed in `.agents/plugins/claude-seo/skills/`:
`seo`, `seo-agentic`, `seo-audit`, `seo-backlinks`, `seo-cluster`, `seo-competitor-pages`, `seo-content`, `seo-content-brief`, `seo-drift`, `seo-ecommerce`, `seo-flow`, `seo-geo`, `seo-google`, `seo-hreflang`, `seo-images`, `seo-local`, `seo-maps`, `seo-page`, `seo-plan`, `seo-programmatic`, `seo-publish`, `seo-schema`, `seo-sitemap`, `seo-sxo`, `seo-technical`.

### 2. Adapted Agent Prompts (17 Core Specialist Briefs)
Installed in `.agents/plugins/claude-seo/agents/`:
`seo-agentic.md`, `seo-backlinks.md`, `seo-cluster.md`, `seo-content.md`, `seo-drift.md`, `seo-ecommerce.md`, `seo-flow.md`, `seo-geo.md`, `seo-google.md`, `seo-local.md`, `seo-maps.md`, `seo-performance.md`, `seo-schema.md`, `seo-sitemap.md`, `seo-sxo.md`, `seo-technical.md`, `seo-visual.md`.
- *Note:* Antigravity does not auto-register Claude Code `agents/*.md` frontmatter (`model`, `maxTurns`, `tools`). Instead, `.agents/plugins/claude-seo/rules/AGENTS.md` instructs Antigravity to spawn them dynamically via `define_subagent` / `invoke_subagent` or execute the corresponding `seo-*` skill inline.

### 3. Adapted Rules & Scripts
- **Rules:** Converted Claude Code root guidance into Antigravity's plugin rule format at `.agents/plugins/claude-seo/rules/AGENTS.md` (with Windows script runner override and Claude-to-Antigravity tool mapping).
- **Scripts:** All Python 3.11–3.14 scripts (`scripts/`, `data/`, `schema/`, `requirements.txt`) plus a Windows wrapper `scripts/claude-seo.cmd`.
- *Important Windows Note:* Original `scripts/claude-seo` is a `bash` script, and `bash` is unavailable in default Windows PowerShell here. Always invoke via `python .agents/plugins/claude-seo/scripts/runtime.py ...` or `.agents\plugins\claude-seo\scripts\claude-seo.cmd ...`.

### 4. Incompatible / Excluded Components
- **`hooks/` (`hooks.json`, `pretool-guard.py`, `validate-schema.py`, `run-python-hook.js`):** Excluded from active hook registration because Claude Code's `hooks.json` schema (`"hooks": { "PreToolUse": ... }`), tool matchers (`Read|Write|Edit`, `mcp__posthog__exec`), `${tool_input.file_path}`, and stdin payload keys differ from Antigravity's camelCase protojson hook contract.
- **External MCP / Third-Party Extension Mirrors (5 skills, 3 agents, `extensions/`):** Excluded `seo-dataforseo`, `seo-posthog`, `seo-bing`, `seo-shopify`, `seo-image-gen` (and `extensions/*` installers) because DataForSEO/PostHog/Firecrawl/NanoBanana MCP servers, Bing Webmaster keys, and Shopify `.shopify-env` stores are not configured in this workspace. For SEO images, Antigravity's built-in `image-generator` subagent is already available.
