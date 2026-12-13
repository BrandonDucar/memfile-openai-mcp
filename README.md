# MemFile for OpenAI (ChatGPT · Codex CLI · Responses API · Agents SDK)

**No project should start with a blank chat—or stay locked inside one vendor's chat.**

`memfile-openai-mcp` is an always-on Cloudflare Workers **Streamable HTTP MCP server** (`protocolVersion: 2025-03-26` & `2024-11-05`) with an OpenAI Apps SDK inline Skybridge widget (`ui://widget/memfile-plan.html`) and an OpenAI `skills`-compatible `SKILL.md` package.

## Live Production Endpoint
- **Remote MCP URL:** `https://memfile-openai-mcp.dreamnet-intel.workers.dev/mcp`
- **Health Probe:** `https://memfile-openai-mcp.dreamnet-intel.workers.dev/health`
- **Discovery Manifest:** `https://memfile-openai-mcp.dreamnet-intel.workers.dev/.well-known/mcp.json`
- **Visual Portal:** `https://dreamnet-code-studio.pages.dev/memfile-wizard/`

## Connect in 30 Seconds

### 1. ChatGPT (Web / Apps & Connectors)
1. Open **ChatGPT → Settings → Apps & Connectors → Create**.
2. Paste Server URL: `https://memfile-openai-mcp.dreamnet-intel.workers.dev/mcp`
3. Start with zero-key tools (`memfile_generate_plan`, `memfile_get_plan`, `memfile_check_offers`), or add your tenant `Bearer mf_live_...` key for isolated Vault tools (`memfile_file_record`, `memfile_get_record`, `memfile_list_records`, `memfile_export_vault`).

### 2. OpenAI Codex CLI
```bash
codex mcp add memfile --url https://memfile-openai-mcp.dreamnet-intel.workers.dev/mcp
```

### 3. OpenAI Responses API / Agents SDK
```js
const response = await client.responses.create({
  model: 'gpt-5',
  tools: [
    {
      type: 'mcp',
      server_label: 'dreamnet_memfile',
      server_url: 'https://memfile-openai-mcp.dreamnet-intel.workers.dev/mcp',
      require_approval: 'never',
    },
  ],
  input: 'Create and pin a MemFile continuity plan for our n8n + Workers CRM sync.',
});
```

### 4. Portable `openai/skills` Package
Copy [`skills/memfile-continuity/SKILL.md`](skills/memfile-continuity/SKILL.md) into `.agents/skills/memfile-continuity/` or `~/.codex/skills/memfile-continuity/`.

## License
MIT
