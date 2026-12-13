import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemfileOpenAiMcpWorker } from '../src/mcp-worker.mjs';

function makeMockUpstream() {
  const plans = new Map();
  let lastAuthHeader = null;
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url);
    lastAuthHeader = init.headers?.['x-api-key'] || null;
    if (u.pathname === '/health') {
      return new Response(JSON.stringify({ dbOk: true, version: '2.1.0-d1-multi-tenant' }), { status: 200 });
    }
    if (u.pathname === '/offers') {
      return new Response(JSON.stringify({ offers: [{ tierId: 'free', priceUsd: 0, checkoutReady: true }] }), { status: 200 });
    }
    if (u.pathname === '/plans' && init.method === 'POST') {
      const body = JSON.parse(init.body);
      const token = 'pln_test12345678';
      const rec = {
        planToken: token,
        planSha256: 'a'.repeat(64),
        plan: { projectName: body.projectName, recommendedFiles: ['MEMORY.md', 'DECISIONS.md', 'HANDOFF.md', 'REVIEW_PIN.json'] },
      };
      plans.set(token, rec);
      return new Response(JSON.stringify(rec), { status: 201 });
    }
    if (u.pathname.startsWith('/plans/')) {
      const token = u.pathname.slice('/plans/'.length);
      const hit = plans.get(token);
      if (!hit) return new Response(JSON.stringify({ error: 'PLAN_NOT_FOUND' }), { status: 404 });
      return new Response(JSON.stringify(hit), { status: 200 });
    }
    if (u.pathname === '/records' && init.method === 'POST') {
      if (!lastAuthHeader) return new Response(JSON.stringify({ error: 'API_KEY_REQUIRED' }), { status: 401 });
      return new Response(JSON.stringify({ recordId: 'rec_001', recordSha256: 'b'.repeat(64) }), { status: 201 });
    }
    return new Response(JSON.stringify({ error: 'NOT_FOUND' }), { status: 404 });
  };
  return { fetchImpl, getLastAuth: () => lastAuthHeader };
}

async function rpc(worker, body, headers = {}) {
  const res = await worker.fetch(
    new Request('https://memfile-openai-mcp.test/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    }),
    { MEMFILE_API_BASE: 'https://api.memfile.test' }
  );
  return { status: res.status, json: res.status === 202 ? null : await res.json() };
}

test('MCP Streamable HTTP handshake, 7 tools, and OpenAI Skybridge widget resource', async () => {
  const { fetchImpl } = makeMockUpstream();
  const worker = createMemfileOpenAiMcpWorker({ fetchImpl });

  const init = await rpc(worker, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
  assert.equal(init.status, 200);
  assert.equal(init.json.result.protocolVersion, '2025-03-26');

  const notif = await rpc(worker, { jsonrpc: '2.0', method: 'notifications/initialized' });
  assert.equal(notif.status, 202);

  const list = await rpc(worker, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.json.result.tools.length, 7);
  assert.equal(list.json.result.tools[0]._meta['openai/outputTemplate'], 'ui://widget/memfile-plan.html');

  const resList = await rpc(worker, { jsonrpc: '2.0', id: 3, method: 'resources/list' });
  assert.equal(resList.json.result.resources[0].mimeType, 'text/html+skybridge');

  const resRead = await rpc(worker, { jsonrpc: '2.0', id: 4, method: 'resources/read', params: { uri: 'ui://widget/memfile-plan.html' } });
  assert.match(resRead.json.result.contents[0].text, /window\.openai\?\.toolOutput/);
});

test('Public plan generation & reload works without API key and returns MemFile Wizard reloadUrl', async () => {
  const { fetchImpl } = makeMockUpstream();
  const worker = createMemfileOpenAiMcpWorker({ fetchImpl });

  const gen = await rpc(worker, {
    jsonrpc: '2.0',
    id: 10,
    method: 'tools/call',
    params: { name: 'memfile_generate_plan', arguments: { projectName: 'OpenAI Agent Continuity', stack: ['Codex', 'Workers'] } },
  });
  assert.equal(gen.json.result.isError, false);
  assert.equal(gen.json.result.structuredContent.planToken, 'pln_test12345678');
  assert.match(gen.json.result.structuredContent.reloadUrl, /\?plan=pln_test12345678$/);

  const got = await rpc(worker, {
    jsonrpc: '2.0',
    id: 11,
    method: 'tools/call',
    params: { name: 'memfile_get_plan', arguments: { planToken: 'pln_test12345678' } },
  });
  assert.equal(got.json.result.isError, false);
  assert.equal(got.json.result.structuredContent.planSha256, 'a'.repeat(64));
});

test('Authenticated Vault tools fail closed without mf_live_ key and forward Bearer key cleanly', async () => {
  const { fetchImpl, getLastAuth } = makeMockUpstream();
  const worker = createMemfileOpenAiMcpWorker({ fetchImpl });

  const denied = await rpc(worker, {
    jsonrpc: '2.0',
    id: 20,
    method: 'tools/call',
    params: { name: 'memfile_file_record', arguments: { payload: { k: 1 }, synthetic: true } },
  });
  assert.equal(denied.json.result.isError, true);
  assert.match(denied.json.result.content[0].text, /API_KEY_REQUIRED/);

  const allowed = await rpc(
    worker,
    {
      jsonrpc: '2.0',
      id: 21,
      method: 'tools/call',
      params: { name: 'memfile_file_record', arguments: { payload: { k: 1 }, synthetic: true } },
    },
    { authorization: 'Bearer mf_live_test_token_123' }
  );
  assert.equal(allowed.json.result.isError, false);
  assert.equal(getLastAuth(), 'mf_live_test_token_123');
});

test('Health and /.well-known/mcp.json expose live status and discovery metadata', async () => {
  const { fetchImpl } = makeMockUpstream();
  const worker = createMemfileOpenAiMcpWorker({ fetchImpl });
  const h = await worker.fetch(new Request('https://memfile-openai-mcp.test/health'));
  assert.equal(h.status, 200);
  const hj = await h.json();
  assert.equal(hj.upstreamOk, true);
  assert.equal(hj.toolsCount, 7);

  const wk = await worker.fetch(new Request('https://memfile-openai-mcp.test/.well-known/mcp.json'));
  assert.equal(wk.status, 200);
  const wkj = await wk.json();
  assert.equal(wkj.tools.length, 7);
});
