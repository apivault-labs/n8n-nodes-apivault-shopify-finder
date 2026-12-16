const assert = require('node:assert/strict');
const fs = require('node:fs');
const meta = require('../package.json');
const Node = Object.values(require('../' + meta.n8n.nodes[0])).find(value => typeof value === 'function');
const node = new Node();
const fixture = require('./legacy-fixture.json');
const run = { id: 'run1', status: 'SUCCEEDED', defaultDatasetId: 'dataset1', defaultKeyValueStoreId: 'store1' };
assert.equal(node.description.name, fixture.nodeName);
assert.deepEqual(node.description.credentials, fixture.credentials);
for (const name of Object.keys(fixture.parameters)) assert(node.description.properties.some(property => property.name === name), 'Removed legacy field: ' + name);

function context(version, overrides = {}, total = 2500) {
  const calls = [];
  const defaults = Object.fromEntries(node.description.properties.map(property => [property.name, property.default]));
  const params = { ...defaults, ...fixture.parameters, ...overrides };
  return {
    calls, params,
    getInputData: () => [{ json: {} }],
    getNode: () => ({ name: 'contract', type: node.description.name, typeVersion: version, parameters: params }),
    getNodeParameter: (name, _index, fallback) => Object.hasOwn(params, name) ? params[name] : fallback,
    continueOnFail: () => false,
    helpers: { httpRequestWithAuthentication: async function (credential, options) {
      assert.equal(credential, 'apifyApi'); calls.push(options);
      if (options.method === 'POST') return { data: run };
      if (options.url.includes('/actor-runs/')) return { data: run };
      if (options.url.endsWith('/datasets/dataset1')) return { data: { itemCount: total } };
      if (options.url.endsWith('/items')) {
        const start = options.qs?.offset ?? 0;
        const limit = options.qs?.limit ?? 1000;
        assert(limit <= 1000);
        return Array.from({ length: Math.max(0, Math.min(limit, total - start)) }, (_, index) => ({ resultIndex: start + index }));
      }
      if (options.url.endsWith('/COUNT_SUMMARY')) throw Object.assign(new Error('missing'),{statusCode:404});
      if (options.url.endsWith('/SUMMARY')) return { count: total };
      if (options.url.endsWith('/EXPORT_CONTINUATION')) return { hasMore: true, resumeInput: { offset: 2500, sourceSession: 'signed-session', exportCursor: 'signed-checkpoint' } };
      if (options.url.endsWith('/ERRORS')) throw Object.assign(new Error('Missing optional record'), { statusCode: 404 });
      if (options.url.endsWith('/MCP_RESPONSE')) return { preview: true, total };
      throw new Error('Unexpected mock request');
    } },
  };
}

(async () => {
  for (const matches of [0, 56099]) {
    for (const output of ['rows','full']) {
      const ctx = context(2, { workflow:'count', apivaultExecution:{output} }, 0);
      const original = ctx.helpers.httpRequestWithAuthentication;
      ctx.helpers.httpRequestWithAuthentication = async (auth,opt) => opt.url.endsWith('/COUNT_SUMMARY') ? {total:matches,isComplete:true} : original(auth,opt);
      const [[item]] = await node.execute.call(ctx);
      assert.deepEqual(item.json.countSummary,{total:matches,isComplete:true});
      assert.equal(ctx.calls.filter(x=>x.method==='POST').length,1);
    }
  }
  await assert.rejects(node.execute.call(context(2,{countOnly:true},0)));
  const rows = [
    { 'Root Domain':'www.Example.org', Emails:'hello@example.org;other@example.org', Company:'=1+1', 'Monthly Visits':10000 },
    { 'Root Domain':'example.org', Emails:'hello@example.org', 'Monthly Visits':10000 },
    { 'Root Domain':'skip.test', Emails:'invalid' },
    { 'Root Domain':'small.test', Emails:'a@small.test', 'Monthly Visits':9 },
  ];
  const files = fs.readdirSync(__dirname+'/../examples').filter(x=>x.endsWith('.json'));
  assert.equal(files.length,6);
  for (const file of files) {
    const flow = require('../examples/'+file);
    assert.equal(flow.active,false);
    const chain = flow.nodes.filter(n=>!n.type.endsWith('.stickyNote'));
    assert.equal(new Set(flow.nodes.map(n=>n.id)).size,flow.nodes.length);
    for (const [i,n] of chain.entries()) {
      assert(!n.credentials && !n.retryOnFail);
      if (i) assert.equal(flow.connections[chain[i-1].name].main[0][0].node,n.name);
    }
    const step = chain.find(n=>n.type.endsWith('.shopifyFinder'));
    const params = {...step.parameters};
    if (params.offset) params.offset = 0;
    const ctx = context(2,params,0);
    for (const [key,val] of Object.entries(node.description.properties)) {
      if (!(val.name in params)) ctx.params[val.name]=val.default;
    }
    const original = ctx.helpers.httpRequestWithAuthentication;
    ctx.helpers.httpRequestWithAuthentication = async (auth,opt) => opt.url.endsWith('/COUNT_SUMMARY') ? {total:0} : original(auth,opt);
    await node.execute.call(ctx);
    const starts = ctx.calls.filter(o=>o.method==='POST');
    assert.equal(starts.length,1);
    const {body,qs} = starts[0];
    assert.equal(body.maxItems,50);
    assert(qs.maxTotalChargeUsd<=0.16);
    assert(!('maxMonthlyVisits' in body));
    if(file.includes('traffic')) assert.equal(body.minMonthlyVisits,10000);
    if(file.includes('quickstart')) assert.equal(body.workflow,'count');
    const state = {};
    const page = {rows,summary:{failedShards:0},continuation:{hasMore:false,nextOffset:6}};
    const lookup = name => ({first:()=>({json:name.startsWith('Read')?{offset:0}:page})});
    for (const n of chain.filter(n=>n.type.endsWith('.code'))) {
      const fn = new Function('$input','$getWorkflowStaticData','$',n.parameters.jsCode);
      const run = () => fn({all:()=>rows.map(json=>({json})),first:()=>({json:page})},()=>state,lookup);
      const result = run();
      if(n.name.startsWith('Keep')) {
        assert.equal(result.length,file.includes('traffic')?1:2);
        assert.equal(result[0].json.domain,'example.org');
        assert.equal(result[0].json.email,'hello@example.org');
        assert.equal(result[0].json.company,"'=1+1");
      } else if(n.name.startsWith('Save')) assert.deepEqual(state,{offset:6,done:true});
      else assert.equal(result[0].json.offset,0);
    }
  }
  console.log('SIX_WORKFLOWS_AND_TRAFFIC_BOUNDS_PASS');
  const legacy = context(1);
  const oldResult = await node.execute.call(legacy);
  const start = legacy.calls.find(call => call.method === 'POST');
  assert(start, 'Legacy start missing');
  for (const [key, value] of Object.entries(fixture.body)) assert.deepEqual(start.body[key], value, 'Legacy input changed: ' + key);
  assert.equal(start.qs?.maxTotalChargeUsd, undefined, 'Legacy charge behavior changed');
  assert(oldResult[0].length > 0);

  const read = context(2, { apivaultMode: 'read', apivaultExecution: { runId: 'run1', maxRows: 1200 } });
  const resumed = await node.execute.call(read);
  assert.equal(read.calls.filter(call => call.method === 'POST').length, 0);
  assert.equal(resumed[0].length, 1200);
  assert.equal(resumed[0][1199].json.resultIndex, 1199);
  assert.equal(resumed[0][0].json._apifyTruncated, true);
  assert.deepEqual(resumed[0][0].pairedItem, { item: 0 });

  const modern = context(2, { apivaultMode: 'run', apivaultExecution: { maxRows: 10 } }, 10);
  await node.execute.call(modern);
  assert.equal(modern.calls.filter(call => call.method === 'POST').length, 1);
  assert.equal(modern.calls.find(call => call.method === 'POST').qs.maxTotalChargeUsd, 0.05);

  const full = context(2, { apivaultMode: 'read', apivaultExecution: { runId: 'run1', output: 'full', maxRows: 2500 } });
  const details = await node.execute.call(full);
  assert.equal(details[0][0].json.rows.length, 2500);
  assert.equal(details[0][0].json.truncated, false);
  assert.deepEqual(details[0][0].json.summary, { count: 2500 });
  assert.equal(details[0][0].json.errors, null);
  assert.equal(details[0][0].json.continuation.resumeInput.offset, 2500);
  const resumeInput = { platforms: ['shopify_sites'], hasEmail: true, maxItems: 12, offset: 2500, dataSource: 'warmed', sourceSession: 'signed-session', exportCursor: 'signed-checkpoint' };
  for (const value of [JSON.stringify(resumeInput), resumeInput]) {
    const next = context(2, { resumeInput: value, country: 'GB', offset: 0 });
    await node.execute.call(next);
    assert.deepEqual(next.calls.find(call => call.method === 'POST').body, resumeInput);
    assert.equal(next.calls.filter(call => call.method === 'POST').length, 1);
  }
  const badResume = context(2, { resumeInput: '[]' });
  badResume.continueOnFail = () => true;
  const invalid = await node.execute.call(badResume);
  assert.equal(badResume.calls.filter(call => call.method === 'POST').length, 0);
  assert(invalid[0][0].json.error);


  const failed = context(2, { apivaultMode: 'read', apivaultExecution: { runId: 'run1' } });
  failed.continueOnFail = () => true;
  failed.helpers.httpRequestWithAuthentication = async () => { throw new Error('PRIVATE_TEST_SENTINEL'); };
  const failure = await node.execute.call(failed);
  assert(!JSON.stringify(failure).includes('PRIVATE_TEST_SENTINEL'));
  console.log('LEGACY_IDENTITY_INPUT_CAP_RESUME_PAGINATION_DIAGNOSTICS_AND_ERROR_CONTRACT_PASS');
})().catch(error => { console.error(error.message); process.exitCode = 1; });
