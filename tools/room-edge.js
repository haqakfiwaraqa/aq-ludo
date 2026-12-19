const WebSocket = require('ws');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = [];
function open(n) { return new Promise(res => { const ws = new WebSocket('ws://localhost:4173/ws'); ws.on('message', d => log.push({ n, m: JSON.parse(d) })); ws.on('open', () => res(ws)); }); }
(async () => {
  const out = {};
  const A = await open('A');
  A.send(JSON.stringify({ type: 'create', name: 'أ' }));
  await sleep(300);
  const code = log.find(l => l.m.code).m.code;
  // كود غلط
  const X = await open('X');
  X.send(JSON.stringify({ type: 'join', code: '0000', name: 'س' }));
  await sleep(300);
  out.badCode = (log.filter(l => l.n === 'X' && l.m.type === 'error')[0] || {}).m;
  // غرفة مليانة: ٤ يقعدوا وبعدين خامس يدخل ويحاول يقعد
  const others = [];
  for (let i = 1; i <= 3; i++) { const w = await open('P' + i); others.push(w); w.send(JSON.stringify({ type: 'join', code, name: 'ل' + i })); await sleep(200); }
  for (let i = 0; i < 3; i++) { others[i].send(JSON.stringify({ type: 'claim', seat: i + 1, name: 'ل' + (i + 1) })); await sleep(200); }
  const F = await open('F');
  F.send(JSON.stringify({ type: 'join', code, name: 'خامس' }));
  await sleep(300);
  F.send(JSON.stringify({ type: 'claim', seat: 1, name: 'خامس' }));
  await sleep(300);
  out.fullRoom = (log.filter(l => l.n === 'F' && l.m.type === 'error')[0] || {}).m;
  out.fStillSpectator = (log.filter(l => l.n === 'F' && l.m.type === 'room').slice(-1)[0] || {}).m.seat;
  // قعدة بمقعد خارج النطاق
  F.send(JSON.stringify({ type: 'claim', seat: 9, name: 'خامس' }));
  await sleep(250);
  out.outOfRange = log.filter(l => l.n === 'F' && l.m.type === 'error').length;
  console.log(JSON.stringify(out));
  process.exit(0);
})();
