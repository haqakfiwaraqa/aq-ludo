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
  await p.screenshot({ path: '/downloads/scene-home.png' });
  // ليدو
  await p.evaluate(() => { AQ.S.activeGame = 'ludo'; AQ.startLocal(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/scene-ludo.png' });
  // دومينو
  await p.evaluate(() => { AQ.S.activeGame = 'domino'; window.Domino.start(); });
  await sleep(600);
  for (let i = 0; i < 12; i++) {
    const st = await p.evaluate(() => ({ playable: Array.from(document.querySelectorAll('.dt.playable')).map(e => +e.getAttribute('data-tile')), pending: AQ.S.pendingTile }));
    if (st.pending != null) { await p.click('[data-act="side"][data-side="right"]'); await sleep(200); continue; }
    if (st.playable.length) { await p.click('.dt.playable[data-tile="' + st.playable[0] + '"]'); await sleep(200); }
  }
  await sleep(400);
  await p.screenshot({ path: '/downloads/scene-domino.png' });
  await b.close();
  console.log('done');
})();
