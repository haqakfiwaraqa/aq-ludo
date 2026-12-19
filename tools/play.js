const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb'] });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  await p.click('[data-act="mode-local"]'); await sleep(400);
  await p.click('[data-act="start-local"]'); await sleep(500);
  for (let i = 0; i < 45; i++) {
    const st = await p.evaluate(() => ({ phase: window.AQ.S.game.phase, moves: (window.AQ.S.game.moves||[]).map(m=>m.tokenId), winner: window.AQ.S.game.winner, busy: window.AQ.S.busy }));
    if (st.winner) break;
    if (st.phase === 'roll') {
      await p.click('[data-act="roll"]');
      await sleep(780);
    } else if (st.phase === 'move' && st.moves.length) {
      const id = st.moves[Math.floor(Math.random() * st.moves.length)];
      const pos = await p.evaluate((id) => {
        const el = document.querySelector('.tk[data-tk="' + id + '"]');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }, id);
      if (pos) await p.mouse.click(pos.x, pos.y);
      await sleep(560);
    } else { await sleep(300); }
  }
  const info = await p.evaluate(() => {
    const g = window.AQ.S.game;
    return { phase: g.phase, winner: g.winner, turn: g.turn,
      homes: g.players.map(pl => pl.tokens.filter(t => t.pos === 56).length),
      log: (window.AQ.S.log || []).slice(0, 4) };
  });
  console.log('INFO', JSON.stringify(info));
  await p.screenshot({ path: '/downloads/aq-test-mid.png' });
  console.log('ERRORS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
})();
