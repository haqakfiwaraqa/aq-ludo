const puppeteer = require('puppeteer-core');
const WebSocket = require('ws');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av) => {
    AQ.S.players[0].name = 'حسام'; AQ.S.players[0].avatar = av[0];
    AQ.render();
  }, AV);
  await p.click('[data-act="mode-room"]');
  await sleep(800);
  const code = await p.evaluate(() => AQ.S.online && AQ.S.online.code);
  console.log('CODE', code);
  const guests = [
    { name: 'مروان', avatar: AV[1], gender: 'm' },
    { name: 'نور', avatar: AV[2], gender: 'f' },
    { name: 'يوسف', avatar: AV[3], gender: 'm' }
  ];
  const socks = [];
  for (const g of guests) {
    const ws = new WebSocket('ws://localhost:4173/ws');
    await new Promise(res => ws.on('open', res));
    ws.send(JSON.stringify({ type: 'join', code, name: g.name, avatar: g.avatar, gender: g.gender }));
    socks.push(ws);
    await sleep(350);
  }
  await sleep(900);
  await p.screenshot({ path: '/downloads/aq-6-room.png' });
  console.log('ROOM', JSON.stringify(await p.evaluate(() => AQ.S.online.seats.map(s => s && s.name))));
  // ابدأ اللعب وصوّر الطاولة أونلاين
  await p.click('[data-act="start-online"]');
  await sleep(1200);
  await p.evaluate(() => { let s = 4242; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; });
  for (let i = 0; i < 30; i++) {
    const st = await p.evaluate(() => ({ turn: AQ.S.game.turn, seat: AQ.S.online.seat, phase: AQ.S.game.phase, moves: (AQ.S.game.moves || []).map(m => m.tokenId), busy: AQ.S.busy }));
    if (st.turn === st.seat && !st.busy) {
      if (st.phase === 'roll') { await p.evaluate(() => AQ.doRoll()); await sleep(800); }
      else if (st.phase === 'move' && st.moves.length) { await p.evaluate(id => AQ.onToken(id), st.moves[0]); await sleep(700); }
    } else { await sleep(250); }
    if (i === 22) await p.screenshot({ path: '/downloads/aq-7-online-board.png' });
  }
  console.log('STATE', JSON.stringify(await p.evaluate(() => ({ turn: AQ.S.game.turn, out: AQ.S.game.players.map(x => x.tokens.filter(t => t.pos >= 0 && t.pos < 56).length) }))));
  await p.screenshot({ path: '/downloads/aq-7-online-board.png' });
  socks.forEach(s => s.close());
  await b.close();
  console.log('done');
})();
