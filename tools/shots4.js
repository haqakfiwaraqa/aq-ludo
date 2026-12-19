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

  // ---------- دومينو: جولة كاملة ----------
  await p.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.go('setup'); });
  await sleep(300);
  await p.evaluate(() => { let s = 771; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; });
  await p.click('[data-act="start-active"]');
  await sleep(2000);
  let pickerShot = false, boardShot = false;
  for (let i = 0; i < 90; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, chain: AQ.S.game.chain.length, pending: AQ.S.pendingTile,
      playable: Array.from(document.querySelectorAll('.dt.playable')).map(e => +e.getAttribute('data-tile')) }));
    if (st.pending != null) {
      if (!pickerShot) { await sleep(200); await p.screenshot({ path: '/downloads/do-5-picker.png' }); pickerShot = true; }
      await p.click('[data-act="side"][data-side="right"]'); await sleep(160); continue;
    }
    if (st.playable.length) { await p.click('.dt.playable[data-tile="' + st.playable[0] + '"]'); await sleep(170); }
    else await sleep(120);
    if (st.chain >= 12 && !boardShot) { await sleep(200); await p.screenshot({ path: '/downloads/do-1-board.png' }); boardShot = true; }
    if (st.phase !== 'play') break;
  }
  const d = await p.evaluate(() => ({ phase: AQ.S.game.phase, scores: AQ.S.game.scores, rr: AQ.S.game.roundResult }));
  console.log('DOMINO', JSON.stringify(d));
  await sleep(400);
  await p.screenshot({ path: '/downloads/do-2-round.png' });

  // ---------- كوتشينة: جولة كاملة ----------
  await p.evaluate(() => { AQ.S.activeGame = 'cards'; window.Cards.start(); });
  await sleep(2000);
  await p.screenshot({ path: '/downloads/cd-1-bid.png' });
  await p.click('[data-act="bid"][data-choice="hokm"][data-suit="1"]');
  await sleep(500);
  let midShot = false;
  for (let i = 0; i < 80; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, trick: AQ.S.game.trick.length,
      playable: Array.from(document.querySelectorAll('.cc[data-card].playable')).map(e => +e.getAttribute('data-card')) }));
    if (st.phase !== 'play') break;
    if (st.playable.length) { await p.click('.cc[data-card].playable'); await sleep(230); }
    else await sleep(150);
    if (st.trick === 2 && !midShot) { await sleep(120); await p.screenshot({ path: '/downloads/cd-4-trick.png' }); midShot = true; }
  }
  const c = await p.evaluate(() => ({ phase: AQ.S.game.phase, points: AQ.S.game.points, tricks: AQ.S.game.tricksWon, rr: AQ.S.game.roundResult }));
  console.log('CARDS', JSON.stringify(c));
  await sleep(500);
  await p.screenshot({ path: '/downloads/cd-6-round.png' });
  await b.close();
})();
