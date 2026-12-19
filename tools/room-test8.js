// يتحقق: (١) إخفاء الأوراق على السيرفر — نشوف البايلود اللي بيوصل لكل واحد
// (٢) التبديل محتاج موافقة القاعد — رفض/موافقة
const WebSocket = require('ws');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const log = [];
function open(name) {
  return new Promise(res => {
    const ws = new WebSocket('ws://localhost:4173/ws');
    ws.on('message', d => { const m = JSON.parse(d); log.push({ who: name, m }); });
    ws.on('open', () => res(ws));
  });
}
const last = (who, type) => log.filter(l => l.who === who && l.m.type === type).slice(-1)[0];
(async () => {
  const A = await open('A'), B = await open('B'), C = await open('C');
  A.send(JSON.stringify({ type: 'create', name: 'حسام' }));
  await sleep(400);
  const code = log.find(l => l.m.code).m.code;
  B.send(JSON.stringify({ type: 'join', code, name: 'مروان' }));
  await sleep(200);
  C.send(JSON.stringify({ type: 'join', code, name: 'نور' }));
  await sleep(250);
  B.send(JSON.stringify({ type: 'claim', seat: 1, name: 'مروان' }));
  await sleep(250);
  A.send(JSON.stringify({ type: 'claim', seat: 2, name: 'حسام' }));
  await sleep(300);
  A.send(JSON.stringify({ type: 'start', game: 'domino', seats: [1, 2] }));
  await sleep(300);
  const full = { game: 'domino', phase: 'play', turn: 1, players: [
    { name: 'مروان', tiles: [[6,6],[5,5],[4,3],[2,1],[0,0],[3,3],[1,1]] },
    { name: 'حسام', tiles: [[6,5],[4,4],[3,2],[2,2],[1,0],[5,4],[6,1]] }
  ], pile: [[6,0],[5,3],[4,2]], chain: [[6,6]], winner: null };
  A.send(JSON.stringify({ type: 'gstate', game: 'domino', state: full }));

  await sleep(400);
  const gB = last('B', 'gstate').m.state, gC = last('C', 'gstate').m.state;
  const shape = st => ({ p0: st.players[0].tiles, p1: st.players[1].tiles, pile: st.pile });
  console.log('B gets:', JSON.stringify(shape(gB)));
  console.log('C gets:', JSON.stringify(shape(gC)));
  A.send(JSON.stringify({ type: 'gstate', game: 'domino', state: Object.assign({}, full, { phase: 'over', winner: 0 }) }));
  await sleep(300);
  // التبديل: المتفرج C يطلب مكان B
  C.send(JSON.stringify({ type: 'claim', seat: 1, takeover: true, name: 'نور' }));
  await sleep(400);
  console.log('ask to B:', JSON.stringify(last('B', 'swap-ask') ? last('B', 'swap-ask').m : null));
  console.log('C pending:', JSON.stringify(last('C', 'swap-pending') ? last('C', 'swap-pending').m : null));
  B.send(JSON.stringify({ type: 'swap-answer', accept: false }));
  await sleep(300);
  console.log('C denied:', !!last('C', 'swap-denied'));
  C.send(JSON.stringify({ type: 'claim', seat: 1, takeover: true, name: 'نور' }));
  await sleep(350);
  B.send(JSON.stringify({ type: 'swap-answer', accept: true }));
  await sleep(400);
  console.log('after accept — C seat:', (last('C', 'room') || last('C','state') || {}).m && (last('C','room')||last('C','state')).m.seat, 'B seat-lost:', !!last('B', 'seat-lost'));
  process.exit(0);
})();
