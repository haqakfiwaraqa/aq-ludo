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
  await sleep(600);

  await p.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.go('setup'); });
  await sleep(400);
  await p.evaluate(() => { let s = 20250101; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; });
  await p.click('[data-act="start-active"]');
  await sleep(700);
  await p.screenshot({ path: '/downloads/do-3-shuffle.png' });
  await sleep(1500);

  let shot = 0;
  for (let i = 0; i < 60; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, chain: AQ.S.game.chain.length,
      playable: Array.from(document.querySelectorAll('.dt.playable')).map(e => +e.getAttribute('data-tile')) }));
    if (st.playable.length) { await p.click('.dt.playable[data-tile="' + st.playable[0] + '"]'); await sleep(200); }
    else if (st.phase === 'play') await sleep(140);
    if (st.chain >= 9 && shot === 0) { await sleep(220); await p.screenshot({ path: '/downloads/do-1-board.png' }); shot++; }
    if (st.phase !== 'play') break;
  }

  await p.evaluate(() => {
    const st = AQ.S.game;
    st.phase = 'play'; st.needDraw = true;
    st.pile = [[0,1],[2,3],[4,4],[5,6]];
    AQ.render();
  });
  await sleep(350);
  await p.screenshot({ path: '/downloads/do-4-draw.png' });

  await p.evaluate(() => { AQ.S.activeGame = 'cards'; window.Cards.start(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/cd-0-shuffle.png' });
  await sleep(1500);
  await p.screenshot({ path: '/downloads/cd-1-bid.png' });

  await p.evaluate(() => { const el = document.querySelector('[data-act="bid"][data-suit="0"]'); if (el) el.click(); });
  await sleep(500);
  await p.screenshot({ path: '/downloads/cd-2-discard.png' });
  await p.click('[data-act="auto-discard"]');
  await sleep(500);
  await p.screenshot({ path: '/downloads/cd-3-play.png' });

  for (let i = 0; i < 16; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase,
      playable: Array.from(document.querySelectorAll('.cc[data-card].playable')).map(e => +e.getAttribute('data-card')) }));
    if (st.phase !== 'play') break;
    if (st.playable.length) { await p.click('.cc[data-card].playable'); await sleep(320); }
    else await sleep(200);
    if (i === 4) await p.screenshot({ path: '/downloads/cd-4-trick.png' });
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, points: AQ.S.game.points, tricks: AQ.S.game.tricksWon, trump: AQ.S.game.trump, rr: AQ.S.game.roundResult }));
  console.log('CARDS', JSON.stringify(info));
  await p.screenshot({ path: '/downloads/cd-5-late.png' });
  await b.close();
})();
