const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((av) => localStorage.setItem('aq_friends', JSON.stringify([
    { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }])), AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = names[i] === 'نور' ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES);
  await sleep(700);
  await p.screenshot({ path: '/downloads/table-1-home.png' });

  await p.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.go('setup'); });
  await sleep(500);
  await p.screenshot({ path: '/downloads/do-0-setup.png' });
  await p.click('[data-act="start-active"]');
  await sleep(500);
  await p.evaluate(() => { let s = 20250101; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; });
  let shot = 0;
  for (let i = 0; i < 45; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, chain: AQ.S.game.chain.length,
      playable: Array.from(document.querySelectorAll('.dt.playable')).map(e => +e.getAttribute('data-tile')), pending: AQ.S.pendingTile }));
    if (st.pending != null) { await p.click('[data-act="side"][data-side="right"]'); await sleep(220); continue; }
    if (st.playable.length) { await p.click('.dt.playable[data-tile="' + st.playable[0] + '"]'); await sleep(230); }
    else if (st.phase === 'play') await sleep(150);
    if (st.chain >= 10 && shot === 0) { await sleep(250); await p.screenshot({ path: '/downloads/do-1-board.png' }); shot++; }
    if (st.phase !== 'play') break;
  }
  const d1 = await p.evaluate(() => ({ phase: AQ.S.game.phase, scores: AQ.S.game.scores, rr: AQ.S.game.roundResult }));
  console.log('DOMINO', JSON.stringify(d1));
  if (d1.phase !== 'play') { await sleep(400); await p.screenshot({ path: '/downloads/do-2-round.png' }); }

  await p.evaluate(() => { AQ.S.activeGame = 'backgammon'; window.Backgammon.start(); });
  await sleep(500);
  await p.evaluate(() => { let s = 4242; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; });
  await p.click('[data-act="bg-roll"]');
  await sleep(500);
  await p.screenshot({ path: '/downloads/bg-1-board.png' });
  for (let i = 0; i < 8; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn }));
    if (st.phase === 'roll') { await p.click('[data-act="bg-roll"]'); await sleep(450); continue; }
    const pts = await p.evaluate(() => {
      const B = window.Backgammon, st = AQ.S.game;
      if (st.bar[st.turn] > 0) return { bar: true };
      for (let i = 0; i < 24; i++) {
        if (st.points[i].p === st.turn && st.points[i].n > 0) {
          const ms = B.movesFrom(st, st.turn, i);
          if (ms.length) return { from: i, to: ms[0].to };
        }
      }
      return {};
    });
    if (pts.bar) { await p.evaluate(() => window.Backgammon.onBar(AQ.S.game.turn)); await sleep(300); }
    else if (pts.from != null) {
      await p.evaluate((f) => window.Backgammon.onPoint(f), pts.from); await sleep(280);
      if (pts.to >= 0) { await p.evaluate((to) => window.Backgammon.onPoint(to), pts.to); await sleep(320); }
    } else { await sleep(250); }
  }
  await sleep(400);
  await p.screenshot({ path: '/downloads/bg-2-play.png' });
  await p.evaluate(() => {
    const B = window.Backgammon, st = AQ.S.game;
    let g = 0;
    while (!st.winner && g++ < 20000) {
      if (st.phase === 'roll') B.roll(st, Math.random);
      else if (st.phase === 'move') {
        let done = false;
        if (st.bar[st.turn] > 0) { const ms = B.barMoves(st, st.turn); if (ms.length) { B.apply(st, -1, ms[0].to, ms[0].die, true); done = true; } }
        if (!done) for (let i = 0; i < 24; i++) { if (st.points[i].p === st.turn && st.points[i].n > 0) { const ms = B.movesFrom(st, st.turn, i); if (ms.length) { B.apply(st, i, ms[0].to, ms[0].die, false); done = true; break; } } }
        if (!done) B.endTurn(st);
      }
    }
    AQ.S.win = { winner: st.players[st.winner] };
    AQ.render();
  });
  await sleep(700);
  await p.screenshot({ path: '/downloads/bg-3-win.png' });
  console.log('done');
  await b.close();
})();
