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
  await sleep(400);
  await p.click('[data-game="domino"]');
  await sleep(500);
  await p.screenshot({ path: '/downloads/do-0-setup.png' });
  await p.click('[data-act="start-active"]');
  await sleep(600);
  let shots = 0;
  for (let i = 0; i < 40; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, chain: AQ.S.game.chain.length,
      playable: Array.from(document.querySelectorAll('.dt.playable')).map(e => +e.getAttribute('data-tile')), pending: AQ.S.pendingTile }));
    if (st.pending != null) { await p.click('[data-act="side"][data-side="right"]'); await sleep(250); continue; }
    if (st.playable.length) {
      await p.click('.dt.playable[data-tile="' + st.playable[0] + '"]');
      await sleep(280);
    } else if (st.phase === 'play') await sleep(200);
    if (st.chain >= 8 && shots === 0) { await sleep(250); await p.screenshot({ path: '/downloads/do-1-board.png' }); shots++; }
    if (st.phase !== 'play') break;
  }
  const st2 = await p.evaluate(() => ({ phase: AQ.S.game.phase, chain: AQ.S.game.chain.length, scores: AQ.S.game.scores, rr: AQ.S.game.roundResult, win: !!AQ.S.win }));
  console.log('STATE', JSON.stringify(st2));
  if (st2.phase !== 'play') { await sleep(400); await p.screenshot({ path: '/downloads/do-2-round.png' }); }
  if (!shots) await p.screenshot({ path: '/downloads/do-1-board.png' });
  console.log('ERRORS', JSON.stringify(errs.slice(0, 5)));
  await b.close();
})();
