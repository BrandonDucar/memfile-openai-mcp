---
name: memfile-continuity
description: Persist and restore SHA-256-pinned project continuity plans (MEMORY.md, DECISIONS.md, HANDOFF.md, REVIEW_PIN.json) and isolated multi-tenant Vault records via DreamNet's live MemFile MCP server so no Codex, ChatGPT, or multi-agent project starts from a blank chat.
---

# MemFile Continuity Skill (OpenAI Codex · ChatGPT · Multi-Agent)

## When to Use
- At the start of any multi-session repository task, handoff, migration, or agency engagement.
- Whenever handing work between OpenAI Codex, ChatGPT, Claude Code, or Gemini without losing reviewed decisions or commit pins.

## Live Remote MCP Server
- **Streamable HTTP URL:** `https://memfile-openai-mcp.dreamnet-intel.workers.dev/mcp`
- **Codex CLI Setup:**
  ```bash
  codex mcp add memfile --url https://memfile-openai-mcp.dreamnet-intel.workers.dev/mcp
  ```

## Workflow
1. **Restore Existing Plan First:** If the repository or handoff contains a `pln_...` token, call `memfile_get_plan({ planToken })` and verify the `planSha256` digest before editing code.
2. **Pin New Projects:** Call `memfile_generate_plan({ projectName, stack })` to generate the 4-file blueprint (`MEMORY.md`, `DECISIONS.md`, `HANDOFF.md`, `REVIEW_PIN.json`) and save the returned `planToken` + `reloadUrl`.
3. **File Immutable Decisions (Optional Tenant Vault):** With a tenant `mf_live_...` Bearer key, call `memfile_file_record` to record SHA-256 hash-linked handoffs and `memfile_export_vault` for verified backups. Never store raw API keys in Git.
