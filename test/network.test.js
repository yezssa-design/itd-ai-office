// Opt-in network access: AI_OFFICE_HOST needs AI_OFFICE_PASSWORD; the password gate, host, origin and key checks.
process.env.AI_OFFICE_NO_DOCTOOLS = '1';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const G = require('../lib/generate');
const D = require('../lib/defaults');
const { createServer } = require('../lib/server');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-office-net-'));
const dir = path.join(tmp, 'office');
const cfg = G.buildConfig({ company: 'ITD', pa: 'Iris', staff: D.STAFF.slice(0, 1).map(({ name, role, job }) => ({ name, role, job })) });
G.writeOffice(dir, cfg);

let port;
const basic = (pw) => `Basic ${Buffer.from(`itd:${pw}`).toString('base64')}`;
function get(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const r = http.request({ host: '127.0.0.1', port, method: 'GET', path: url, headers }, (res) => {
      let s = ''; res.on('data', (d) => { s += d; }); res.on('end', () => resolve({ status: res.statusCode, body: s }));
    });
    r.on('error', reject); r.end();
  });
}
let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log(`ok ${n} ${name}`); };

(async () => {
  // 1. a network address without a password is refused
  process.env.AI_OFFICE_HOST = '0.0.0.0'; delete process.env.AI_OFFICE_PASSWORD;
  await test('AI_OFFICE_HOST without a password: refuses to start', async () => {
    const s = createServer(dir);
    await assert.rejects(s.listen(0), /AI_OFFICE_PASSWORD must be set/);
    s.server.close();
  });

  // 2. default (no password, local only): other host names stay refused
  delete process.env.AI_OFFICE_HOST;
  let s = createServer(dir); port = await s.listen(0);
  await test('no password: host other than localhost is refused (421)', async () => {
    assert.strictEqual((await get('/api/office', { host: `10.0.0.5:${port}`, 'x-office-key': cfg.key })).status, 421);
    assert.strictEqual((await get('/api/office', { host: `localhost:${port}`, 'x-office-key': cfg.key })).status, 200);
  });
  await s.close();

  // 3. password on
  process.env.AI_OFFICE_PASSWORD = 'correct horse'; process.env.AI_OFFICE_HOST = '127.0.0.1';
  s = createServer(dir); port = await s.listen(0);
  const H = (extra = {}) => ({ host: `10.0.0.5:${port}`, 'x-office-key': cfg.key, ...extra });
  await test('password: none or wrong gets 401 with a login prompt', async () => {
    const a = await get('/', { host: `10.0.0.5:${port}` });
    assert.strictEqual(a.status, 401);
    assert.strictEqual((await get('/api/office', H({ authorization: basic('nope') }))).status, 401);
  });
  await test('password: right password and key work from the Spark address', async () => {
    assert.strictEqual((await get('/api/office', H({ authorization: basic('correct horse') }))).status, 200);
    assert.strictEqual((await get('/', H({ authorization: basic('correct horse') }))).status, 200);
  });
  await test('password does not replace the office key', async () => {
    assert.strictEqual((await get('/api/office', { host: `10.0.0.5:${port}`, authorization: basic('correct horse') })).status, 401);
  });
  await test('password: a page from another origin is refused (403)', async () => {
    assert.strictEqual((await get('/api/office', H({ authorization: basic('correct horse'), origin: 'http://evil.example' }))).status, 403);
    assert.strictEqual((await get('/api/office', H({ authorization: basic('correct horse'), origin: `http://10.0.0.5:${port}` }))).status, 200);
  });
  await test('password: too many wrong tries locks out for a minute (429)', async () => {
    let last;
    for (let i = 0; i < 12; i++) last = await get('/', H({ authorization: basic('x') }));
    assert.strictEqual(last.status, 429);
    assert.strictEqual((await get('/api/office', H({ authorization: basic('correct horse') }))).status, 429); // even the right one, until the minute passes
  });
  await s.close();
  console.log(`${n} network tests passed`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
