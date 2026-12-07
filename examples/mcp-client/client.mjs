const url = process.env.AWESOME_README_MCP ?? 'https://awesome-readme-mcp.yk445kauod.workers.dev/mcp';
const call = async (method, params) => {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  return response.json();
};
console.log(JSON.stringify(await call('initialize', {}), null, 2));
console.log(JSON.stringify(await call('tools/list', {}), null, 2));
console.log(JSON.stringify(await call('tools/call', { name: 'scan_repo', arguments: { repo: 'yk445kauod-coder/awesome-readme' } }), null, 2));
