const WebSocket = require('ws');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = [];
function open(n) { return new Promise(res => { const ws = new WebSocket('ws://localhost:4173/ws'); ws.on('message', d => log.push({ n, m: JSON.parse(d) })); ws.on('open', () => res(ws)); }); }
(async () => {
  const out = {};
  const A = await open('A'), B = await open('B');
  A.send(JSON.stringify({ type: 'quick', game: 'domino', name: 'أ' }));
  await sleep(250);
  B.send(JSON.stringify({ type: 'quick', game: 'chess', name: 'ب' }));
  await sleep(500);
  out.differentGamesQueued = log.filter(l => l.m.type === 'queue').map(l => l.n + ':' + l.m.size);
  out.noMatchAcrossGames = !log.some(l => l.m.type === 'gstate');
  // B يقطع → يتشال من طابور الشطرنج
  B.close();
  await sleep(400);
  const C = await open('C'), D = await open('D');
  C.send(JSON.stringify({ type: 'quick', game: 'domino', name: 'ج' }));
  await sleep(400);
  out.aStillQueued = log.filter(l => l.n === 'A' && l.m.type === 'queue').length >= 1;
  D.send(JSON.stringify({ type: 'quick', game: 'domino', name: 'د' }));
  await sleep(700);
  const gs = log.filter(l => l.m.type === 'gstate');
  out.matched = gs.length;
  out.sameRoom = gs.length >= 2 && gs[0].m.code === gs[gs.length - 1].m.code;
  out.seats = gs.map(l => l.n + ':' + l.m.seat);
  // غرفة مليانة: لاعب خامس يحاول يدخل غرفة شطرنج بعد بدايتها؟
  console.log(JSON.stringify(out));
  process.exit(0);
})();
