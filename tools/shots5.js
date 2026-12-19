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

  await p.evaluate(() => { AQ.S.activeGame = 'tarnib'; window.Tarnib.start(); });
  await sleep(600);
  await p.screenshot({ path: '/downloads/tn-0-shuffle.png' });
  await sleep(1600);
  await p.evaluate(() => { AQ.S.bidNum = 8; });
  await sleep(200);
  await p.screenshot({ path: '/downloads/tn-1-bid.png' });
  await p.click('[data-act="t-bid"][data-suit="2"]');
  await sleep(450);
  for (let k = 0; k < 4; k++) {
    const ph = await p.evaluate(() => AQ.S.game.phase);
    if (ph !== 'bid') break;
    await p.click('[data-act="t-pass"]');
    await sleep(350);
  }
  await p.screenshot({ path: '/downloads/tn-2-play.png' });

  let mid = false;
  for (let i = 0; i < 140; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, trick: AQ.S.game.trick.length,
      playable: Array.from(document.querySelectorAll('.cc[data-tcard].playable')).map(e => +e.getAttribute('data-tcard')) }));
    if (st.phase !== 'play') break;
    if (st.playable.length) { await p.click('.cc[data-tcard].playable'); await sleep(200); }
    else await sleep(120);
    if (st.trick === 2 && !mid) { await sleep(120); await p.screenshot({ path: '/downloads/tn-3-mid.png' }); mid = true; }
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, tricks: AQ.S.game.tricksWon, rr: AQ.S.game.roundResult }));
  console.log('TARNIB', JSON.stringify(info));
  await sleep(400);
  await p.screenshot({ path: '/downloads/tn-4-round.png' });
  await b.close();
})();
