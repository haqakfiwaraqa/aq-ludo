const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((av) => localStorage.setItem('aq_friends', JSON.stringify([
    { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }])), AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = names[i] === 'نور' ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES);
  await sleep(500);
  await p.evaluate(() => { AQ.S.activeGame = 'basra'; window.Basra.start(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/bs-0-shuffle.png' });
  await sleep(1600);
  await p.screenshot({ path: '/downloads/bs-1-table.png' });

  let mid = false, cap = false;
  for (let i = 0; i < 200; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, table: AQ.S.game.table.length,
      hand: AQ.S.game.players[AQ.S.game.turn].hand.length }));
    if (st.phase !== 'play') break;
    const picked = await p.evaluate(() => {
      const B = window.Basra, st = AQ.S.game, me = st.players[st.turn];
      let best = 0, bestCap = -1;
      me.hand.forEach((c, i) => { const n = B.capturable(st, c).length; if (n > bestCap) { bestCap = n; best = i; } });
      const el = document.querySelector('.cc[data-bcard="' + best + '"]');
      if (el) el.click();
      return bestCap;
    });
    await sleep(260);
    if (!mid && st.table >= 3) { await p.screenshot({ path: '/downloads/bs-2-table.png' }); mid = true; }
    if (!cap && picked >= 2) { await sleep(150); await p.screenshot({ path: '/downloads/bs-3-capture.png' }); cap = true; }
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, rr: AQ.S.game.roundResult, scores: AQ.S.game.scores }));
  console.log('BASRA', JSON.stringify(info));
  await sleep(400);
  await p.screenshot({ path: '/downloads/bs-4-round.png' });
  await b.close();
})();
