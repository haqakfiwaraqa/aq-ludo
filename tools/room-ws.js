const WebSocket = require('ws');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = [];
function open(name) {
  return new Promise(res => {
    const ws = new WebSocket('ws://localhost:4173/ws');
    ws.on('message', d => { const m = JSON.parse(d); log.push({ who: name, type: m.type, msg: m.message || null, seat: m.seat, code: m.code }); });
    ws.on('open', () => res(ws));
  });
}
(async () => {
  const A = await open('A'), B = await open('B'), C = await open('C');
  A.send(JSON.stringify({ type: 'create', name: 'حسام' }));
  await sleep(400);
  const room = log.find(l => l.who === 'A' && l.code).code;
  B.send(JSON.stringify({ type: 'join', code: room, name: 'مروان' }));
  await sleep(250);
  C.send(JSON.stringify({ type: 'join', code: room, name: 'نور' }));
  await sleep(250);
  B.send(JSON.stringify({ type: 'claim', seat: 1, name: 'مروان' }));
  await sleep(250);
  A.send(JSON.stringify({ type: 'claim', seat: 2, name: 'حسام' }));
  await sleep(300);
  A.send(JSON.stringify({ type: 'start', game: 'domino' }));
  await sleep(300);
  A.send(JSON.stringify({ type: 'gstate', game: 'domino', state: { game: 'domino', phase: 'play', winner: null, turn: 1, players: [{name:'x'},{name:'y'}] } }));
  await sleep(300);
  const before = log.length;
  C.send(JSON.stringify({ type: 'claim', seat: 1, takeover: true, name: 'نور' }));
  await sleep(500);
  console.log('C received after mid-game claim:', JSON.stringify(log.slice(before).filter(l => l.who === 'C')));
  const b2 = log.length;
  A.send(JSON.stringify({ type: 'gstate', game: 'domino', state: { game: 'domino', phase: 'over', winner: 0, turn: 1, players: [{name:'x'},{name:'y'}] } }));
  await sleep(300);
  C.send(JSON.stringify({ type: 'claim', seat: 1, takeover: true, name: 'نور' }));
  await sleep(500);
  console.log('C after round over:', JSON.stringify(log.slice(b2).filter(l => l.who === 'C' || l.type === 'seat-lost')));
  process.exit(0);
})();
