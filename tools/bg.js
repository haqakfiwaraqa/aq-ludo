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
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = names[i] === 'نور' ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES);
  await p.evaluate(() => { AQ.S.activeGame = 'backgammon'; window.Backgammon.start(); });
  await sleep(500);
  await p.evaluate(() => { let s = 777; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; });
  await p.click('[data-act="bg-roll"]');
  await sleep(400);
  await p.screenshot({ path: '/downloads/bg-1-board.png' });
  // لعب تلقائي كامل للتأكد من القواعد
  const res = await p.evaluate(() => {
    const B = window.Backgammon, st = AQ.S.game;
    let guard = 0, moves = 0;
    while (!st.winner && guard++ < 20000) {
      if (st.phase === 'roll') B.roll(st, Math.random);
      else if (st.phase === 'move') {
        let done = false;
        if (st.bar[st.turn] > 0) { const ms = B.barMoves(st, st.turn); if (ms.length) { B.apply(st, -1, ms[0].to, ms[0].die, true); done = true; moves++; } }
        if (!done) {
          for (let i = 0; i < 24; i++) {
            if (st.points[i].p === st.turn && st.points[i].n > 0) {
              const ms = B.movesFrom(st, st.turn, i);
              if (ms.length) { B.apply(st, i, ms[0].to, ms[0].die, false); done = true; moves++; break; }
            }
          }
        }
        if (!done) B.endTurn(st);
      }
    }
    return { winner: st.winner, off: st.off, result: st.result, guard, moves, turn: st.turn };
  });
  console.log('GAME', JSON.stringify(res));
  await p.evaluate(() => { AQ.S.win = { winner: AQ.S.game.players[AQ.S.game.winner] }; AQ.render(); });
  await sleep(600);
  await p.screenshot({ path: '/downloads/bg-2-win.png' });
  console.log('ERRORS', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})();
