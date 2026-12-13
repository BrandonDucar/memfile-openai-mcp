/**
 * DreamNet MemFile — Remote Streamable HTTP MCP Server for OpenAI (ChatGPT, Responses API, Agents SDK & Codex CLI)
 * - Implements MCP JSON-RPC 2.0 over Streamable HTTP (POST /mcp) with protocol versions 2025-03-26 & 2024-11-05
 * - Exposes OpenAI Apps SDK inline widget resource (ui://widget/memfile-plan.html, text/html+skybridge)
 * - Bridges zero-key public continuity tools (generate/get SHA-256 plans, inspect offers) + fail-closed multi-tenant Vault tools
 * - Zero secrets stored; caller's Bearer / x-api-key forwards directly to canonical memfile-d1-tenant-api
 */

const SERVER_INFO = {
  name: 'dreamnet-memfile-mcp',
  version: '1.0.0',
};

const WIDGET_URI = 'ui://widget/memfile-plan.html';

const SKYBRIDGE_WIDGET_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MemFile Continuity Plan</title>
<style>
  body{margin:0;padding:14px;background:#0b101b;color:#eef3fb;font-family:system-ui,-apple-system,sans-serif;font-size:14px}
  .card{border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:14px;background:#121929}
  .tag{display:inline-block;padding:3px 8px;border-radius:999px;background:rgba(234,179,74,.16);color:#f5c55c;font-family:ui-monospace,monospace;font-size:11px;margin-bottom:8px}
  h2{margin:0 0 6px;font-size:16px}
  .meta{color:#9eb0cc;font-family:ui-monospace,monospace;font-size:12px;word-break:break-all;margin:4px 0 10px}
  ul{margin:8px 0 12px;padding-left:18px;color:#d6e2f5}
  li{margin:4px 0}
  .cta{display:inline-block;padding:8px 12px;border-radius:8px;background:#eab34a;color:#0b101b;font-weight:700;text-decoration:none;font-size:13px}
</style>
</head>
<body>
  <div class="card">
    <span class="tag">MEMFILE · SHA-256 PINNED CONTINUITY</span>
    <h2 id="title">MemFile Project Blueprint</h2>
    <div class="meta" id="meta">Waiting for plan output…</div>
    <ul id="files"></ul>
    <a class="cta" id="portal-link" href="https://dreamnet-code-studio.pages.dev/memfile-wizard/" target="_blank" rel="noopener noreferrer">Open in MemFile Wizard ↗</a>
  </div>
  <script>
    const out = window.openai?.toolOutput;
    if (out) {
      if (out.projectName || out.plan?.projectName) document.getElementById('title').textContent = out.projectName || out.plan.projectName;
      if (out.planToken) document.getElementById('meta').textContent = 'Token: ' + out.planToken + (out.planSha256 ? ' · SHA-256: ' + out.planSha256.slice(0, 16) + '…' : '');
      const files = out.recommendedFiles || out.plan?.recommendedFiles || [];
      const ul = document.getElementById('files');
      for (const f of files) { const li = document.createElement('li'); li.textContent = f; ul.appendChild(li); }
      if (out.reloadUrl) document.getElementById('portal-link').href = out.reloadUrl;
    }
  </script>
</body>
</html>`;

export const MCP_TOOLS = [
  {
    name: 'memfile_generate_plan',
    title: 'Generate & Pin MemFile Continuity Plan',
    description: 'Creates a persistent, SHA-256-pinned 4-file project memory blueprint (MEMORY.md, DECISIONS.md, HANDOFF.md, REVIEW_PIN.json) stored in MemFile Cloud so any future ChatGPT, Codex, Claude, or Gemini session resumes with zero blank-chat amnesia. No API key required.',
    inputSchema: {
      type: 'object',
      properties: {
        projectName: { type: 'string', description: 'Short project or workspace name (1-120 chars).' },
        stack: { type: 'array', items: { type: 'string' }, description: 'Active stack tools (e.g., ["n8n", "Cloudflare Workers", "Postgres", "Codex"]).' },
        recommendedFiles: { type: 'array', items: { type: 'string' }, description: 'Optional custom continuity file list.' }
      },
      required: ['projectName']
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    _meta: {
      'openai/outputTemplate': WIDGET_URI,
      'openai/toolInvocation/invoking': 'Pinning MemFile continuity plan…',
      'openai/toolInvocation/invoked': 'Pinned SHA-256 MemFile continuity plan.'
    }
  },
  {
    name: 'memfile_get_plan',
    title: 'Restore Pinned MemFile Plan',
    description: 'Retrieves a previously saved MemFile continuity plan and verifies its canonical SHA-256 digest using its plan token (pln_...). No API key required.',
    inputSchema: {
      type: 'object',
      properties: {
        planToken: { type: 'string', description: 'Plan token returned by memfile_generate_plan (starts with pln_).' }
      },
      required: ['planToken']
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    _meta: { 'openai/outputTemplate': WIDGET_URI }
  },
  {
    name: 'memfile_check_offers',
    title: 'Check MemFile Tiers & Checkout Readiness',
    description: 'Returns current MemFile tiers ($0 Free Wizard, $49 Starter, $297 Agency Multi-Repo, $2,500 Workflow Acceptance Sprint) and truthful checkout readiness.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'memfile_file_record',
    title: 'File Hash-Linked Vault Record',
    description: 'Files an immutable, SHA-256 hash-linked decision or handoff record into your isolated multi-tenant MemFile Vault. Requires Authorization: Bearer mf_live_... or x-api-key header.',
    inputSchema: {
      type: 'object',
      properties: {
        payload: { type: 'object', description: 'Structured decision, architecture note, or handoff payload.' },
        parentRecordId: { type: 'string', description: 'Optional prior record ID within the same tenant to chain lineage.' },
        synthetic: { type: 'boolean', description: 'Set true for synthetic/test records so they stay isolated from commercial reporting.' }
      },
      required: ['payload']
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false }
  },
  {
    name: 'memfile_get_record',
    title: 'Get Isolated Vault Record',
    description: 'Retrieves a single SHA-256-verified record from the caller\'s isolated tenant Vault (strict 404 across tenants). Requires tenant API key.',
    inputSchema: {
      type: 'object',
      properties: {
        recordId: { type: 'string', description: 'Record ID (starts with rec_).' }
      },
      required: ['recordId']
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'memfile_list_records',
    title: 'List Tenant Vault Records',
    description: 'Lists recent hash-linked records inside the caller\'s isolated tenant Vault. Requires tenant API key.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'memfile_export_vault',
    title: 'Export SHA-256 Tenant Vault Backup',
    description: 'Exports the caller\'s full isolated tenant Vault with a canonical exportSha256 digest. Requires tenant API key.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  }
];

function corsHeaders(request) {
  const origin = request.headers.get('origin') || '*';
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'Content-Type, Authorization, x-api-key, mcp-session-id, mcp-protocol-version',
    'access-control-expose-headers': 'mcp-session-id',
    'vary': 'Origin',
  };
}

function jsonRpcResult(id, result, request) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id, result }), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(request) },
  });
}

function jsonRpcError(id, code, message, request, status = 200) {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(request) },
  });
}

function extractTenantKey(request) {
  const direct = request.headers.get('x-api-key');
  if (direct && direct.startsWith('mf_')) return direct.trim();
  const auth = request.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    const tok = auth.slice(7).trim();
    if (tok.startsWith('mf_')) return tok;
  }
  return '';
}

function landingHtml(origin) {
  const mcpUrl = `${origin}/mcp`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MemFile for OpenAI — Remote MCP Server</title>
<style>
  body{margin:0;padding:32px 18px;background:#090c12;color:#eef3fb;font-family:system-ui,-apple-system,sans-serif;line-height:1.55}
  .wrap{max-width:780px;margin:0 auto}
  .pill{display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(56,189,248,.14);color:#7dd3fc;font-family:ui-monospace,monospace;font-size:12px}
  h1{margin:12px 0 8px;font-size:2rem}
  p{color:#b6c3d9}
  pre{background:#111726;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:14px;overflow:auto;color:#f5d58c;font-size:13px}
  a{color:#7dd3fc}
</style>
</head>
<body>
  <div class="wrap">
    <span class="pill">DREAMNET MEMFILE · REMOTE STREAMABLE HTTP MCP</span>
    <h1>Put MemFile Right Into ChatGPT, Codex &amp; OpenAI Agents</h1>
    <p>Persistent, SHA-256-pinned project continuity and multi-tenant Vault memory across ChatGPT, Codex CLI, OpenAI Responses API, Claude Code, and Gemini.</p>
    <h2>1. Connect in ChatGPT (Settings → Apps &amp; Connectors → Create)</h2>
    <pre>${mcpUrl}</pre>
    <h2>2. Add to OpenAI Codex CLI</h2>
    <pre>codex mcp add memfile --url ${mcpUrl}</pre>
    <h2>3. Use in OpenAI Responses API / Agents SDK</h2>
    <pre>{
  "type": "mcp",
  "server_label": "dreamnet_memfile",
  "server_url": "${mcpUrl}",
  "require_approval": "never"
}</pre>
    <p><a href="/health">Live Health JSON</a> · <a href="/.well-known/mcp.json">MCP Discovery Manifest</a> · <a href="https://dreamnet-code-studio.pages.dev/memfile-wizard/">Open MemFile Wizard ↗</a></p>
  </div>
</body>
</html>`;
}

export function createMemfileOpenAiMcpWorker({ fetchImpl = (...a) => fetch(...a) } = {}) {
  return {
    async fetch(request, env = {}) {
      const url = new URL(request.url);
      const method = request.method.toUpperCase();
      const path = url.pathname.replace(/\/+$/, '') || '/';
      const apiBase = String(env.MEMFILE_API_BASE || 'https://memfile-d1-tenant-api.dreamnet-intel.workers.dev').replace(/\/+$/, '');
      const portalUrl = String(env.MEMFILE_PORTAL_URL || 'https://dreamnet-code-studio.pages.dev/memfile-wizard/').replace(/\/+$/, '/');

      if (method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: corsHeaders(request) });
      }

      if (method === 'GET' && path === '/') {
        return new Response(landingHtml(url.origin), {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8', ...corsHeaders(request) },
        });
      }

      const upstreamFetch = (subPath, init = {}) => {
        const targetUrl = `${apiBase}${subPath}`;
        if (env.MEMFILE_API && typeof env.MEMFILE_API.fetch === 'function') {
          return env.MEMFILE_API.fetch(new Request(targetUrl, init));
        }
        return fetchImpl(targetUrl, init);
      };

      if (method === 'GET' && path === '/health') {
        let upstreamOk = false;
        let upstreamVersion = null;
        try {
          const r = await upstreamFetch('/health');
          if (r.ok) {
            const j = await r.json();
            upstreamOk = Boolean(j?.dbOk);
            upstreamVersion = j?.version || null;
          }
        } catch {
          upstreamOk = false;
        }
        return new Response(
          JSON.stringify({
            service: SERVER_INFO.name,
            version: SERVER_INFO.version,
            transport: 'streamable-http',
            endpoint: `${url.origin}/mcp`,
            toolsCount: MCP_TOOLS.length,
            upstreamApi: apiBase,
            upstreamOk,
            upstreamVersion,
            openaiSkybridgeWidget: WIDGET_URI,
            authorityGranted: false,
          }),
          { status: upstreamOk ? 200 : 503, headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(request) } }
        );
      }

      if (method === 'GET' && path === '/.well-known/mcp.json') {
        return new Response(
          JSON.stringify({
            name: SERVER_INFO.name,
            version: SERVER_INFO.version,
            description: 'SHA-256-pinned project continuity plans & isolated multi-tenant Vault memory for ChatGPT, Codex, and OpenAI Agents.',
            endpoint: `${url.origin}/mcp`,
            transport: 'streamable-http',
            auth: { optionalBearerPrefix: 'mf_live_', publicTools: ['memfile_generate_plan', 'memfile_get_plan', 'memfile_check_offers'] },
            tools: MCP_TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
          }),
          { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(request) } }
        );
      }

      if (path === '/mcp' && method === 'GET') {
        // Lightweight info response for probes/browsers opening /mcp directly
        return new Response(
          JSON.stringify({
            ok: true,
            server: SERVER_INFO,
            transport: 'streamable-http',
            hint: 'Send MCP JSON-RPC 2.0 POST requests (initialize, tools/list, tools/call) to this URL.',
          }),
          { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(request) } }
        );
      }

      if (path === '/mcp' && method === 'POST') {
        let msg;
        try {
          msg = await request.json();
        } catch {
          return jsonRpcError(null, -32700, 'Parse error: invalid JSON body.', request, 400);
        }

        const id = msg?.id;
        const rpcMethod = msg?.method;
        const params = msg?.params || {};

        // Notifications (no id) succeed with 202 Accepted per MCP Streamable HTTP spec
        if (rpcMethod === 'notifications/initialized' || (id === undefined && String(rpcMethod || '').startsWith('notifications/'))) {
          return new Response(null, { status: 202, headers: corsHeaders(request) });
        }

        if (rpcMethod === 'initialize') {
          const reqProto = params?.protocolVersion;
          const protocolVersion = reqProto === '2024-11-05' ? '2024-11-05' : '2025-03-26';
          return jsonRpcResult(id, {
            protocolVersion,
            capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
            serverInfo: SERVER_INFO,
            instructions: 'Use memfile_generate_plan and memfile_get_plan to persist SHA-256 project memory across chats without blank-chat amnesia. Authenticated vault tools require a tenant mf_live_ API key in Authorization: Bearer or x-api-key.',
          }, request);
        }

        if (rpcMethod === 'ping') {
          return jsonRpcResult(id, {}, request);
        }

        if (rpcMethod === 'tools/list') {
          return jsonRpcResult(id, { tools: MCP_TOOLS }, request);
        }

        if (rpcMethod === 'resources/list') {
          return jsonRpcResult(id, {
            resources: [
              {
                uri: WIDGET_URI,
                name: 'MemFile Plan Card Widget',
                description: 'Interactive OpenAI Skybridge card displaying SHA-256 pinned continuity files and reload link.',
                mimeType: 'text/html+skybridge',
              },
            ],
          }, request);
        }

        if (rpcMethod === 'resources/read') {
          if (params?.uri !== WIDGET_URI) {
            return jsonRpcError(id, -32004, `Unknown resource URI: ${params?.uri}`, request);
          }
          return jsonRpcResult(id, {
            contents: [{ uri: WIDGET_URI, mimeType: 'text/html+skybridge', text: SKYBRIDGE_WIDGET_HTML }],
          }, request);
        }

        if (rpcMethod === 'tools/call') {
          const name = params?.name;
          const args = params?.arguments || {};
          const tenantKey = extractTenantKey(request);

          const callUpstream = async (subPath, { httpMethod = 'GET', body = null, requireKey = false } = {}) => {
            if (requireKey && !tenantKey) {
              return {
                isError: true,
                content: [{ type: 'text', text: 'API_KEY_REQUIRED: Pass your isolated tenant key (mf_live_...) in Authorization: Bearer or x-api-key header.' }],
              };
            }
            const headers = { 'content-type': 'application/json' };
            if (tenantKey) headers['x-api-key'] = tenantKey;
            const res = await upstreamFetch(subPath, {
              method: httpMethod,
              headers,
              body: body ? JSON.stringify(body) : undefined,
            });
            const data = await res.json().catch(() => ({ error: `UPSTREAM_HTTP_${res.status}` }));
            if (!res.ok) {
              return {
                isError: true,
                content: [{ type: 'text', text: `Upstream HTTP ${res.status}: ${JSON.stringify(data)}` }],
              };
            }
            return { isError: false, data };
          };

          if (name === 'memfile_generate_plan') {
            const projectName = String(args.projectName || '').trim();
            if (!projectName) {
              return jsonRpcResult(id, { isError: true, content: [{ type: 'text', text: 'INVALID_PROJECT_NAME: projectName is required.' }] }, request);
            }
            const r = await callUpstream('/plans', {
              httpMethod: 'POST',
              body: {
                projectName,
                stack: Array.isArray(args.stack) ? args.stack : [],
                recommendedFiles: Array.isArray(args.recommendedFiles) ? args.recommendedFiles : undefined,
              },
            });
            if (r.isError) return jsonRpcResult(id, r, request);
            const reloadUrl = `${portalUrl}?plan=${encodeURIComponent(r.data.planToken)}`;
            const structured = { ...r.data, reloadUrl };
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: structured,
              content: [{
                type: 'text',
                text: `Pinned MemFile continuity plan "${projectName}"\n- Token: ${r.data.planToken}\n- SHA-256: ${r.data.planSha256}\n- Reload URL: ${reloadUrl}\n- Files: ${(r.data.plan?.recommendedFiles || []).join(', ')}`,
              }],
            }, request);
          }

          if (name === 'memfile_get_plan') {
            const token = String(args.planToken || '').trim();
            if (!/^pln_[a-zA-Z0-9_-]{6,80}$/.test(token)) {
              return jsonRpcResult(id, { isError: true, content: [{ type: 'text', text: 'INVALID_PLAN_TOKEN: Expected pln_... token.' }] }, request);
            }
            const r = await callUpstream(`/plans/${encodeURIComponent(token)}`);
            if (r.isError) return jsonRpcResult(id, r, request);
            const reloadUrl = `${portalUrl}?plan=${encodeURIComponent(r.data.planToken)}`;
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: { ...r.data, reloadUrl },
              content: [{ type: 'text', text: JSON.stringify({ ...r.data, reloadUrl }, null, 2) }],
            }, request);
          }

          if (name === 'memfile_check_offers') {
            const r = await callUpstream('/offers');
            if (r.isError) return jsonRpcResult(id, r, request);
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: r.data,
              content: [{ type: 'text', text: JSON.stringify(r.data, null, 2) }],
            }, request);
          }

          if (name === 'memfile_file_record') {
            const r = await callUpstream('/records', {
              httpMethod: 'POST',
              requireKey: true,
              body: { payload: args.payload, parentRecordId: args.parentRecordId || null, synthetic: args.synthetic === true },
            });
            if (r.isError) return jsonRpcResult(id, r, request);
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: r.data,
              content: [{ type: 'text', text: JSON.stringify(r.data, null, 2) }],
            }, request);
          }

          if (name === 'memfile_get_record') {
            const recId = String(args.recordId || '').trim();
            if (!recId) return jsonRpcResult(id, { isError: true, content: [{ type: 'text', text: 'RECORD_ID_REQUIRED' }] }, request);
            const r = await callUpstream(`/records/${encodeURIComponent(recId)}`, { requireKey: true });
            if (r.isError) return jsonRpcResult(id, r, request);
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: r.data,
              content: [{ type: 'text', text: JSON.stringify(r.data, null, 2) }],
            }, request);
          }

          if (name === 'memfile_list_records') {
            const r = await callUpstream('/records', { requireKey: true });
            if (r.isError) return jsonRpcResult(id, r, request);
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: r.data,
              content: [{ type: 'text', text: JSON.stringify(r.data, null, 2) }],
            }, request);
          }

          if (name === 'memfile_export_vault') {
            const r = await callUpstream('/tenants/me/export', { requireKey: true });
            if (r.isError) return jsonRpcResult(id, r, request);
            return jsonRpcResult(id, {
              isError: false,
              structuredContent: r.data,
              content: [{ type: 'text', text: JSON.stringify(r.data, null, 2) }],
            }, request);
          }

          return jsonRpcError(id, -32601, `Unknown tool: ${name}`, request);
        }

        return jsonRpcError(id, -32601, `Method not found: ${rpcMethod}`, request);
      }

      return new Response(JSON.stringify({ error: 'NOT_FOUND' }), {
        status: 404,
        headers: { 'content-type': 'application/json; charset=utf-8', ...corsHeaders(request) },
      });
    },
  };
}

export default createMemfileOpenAiMcpWorker();
