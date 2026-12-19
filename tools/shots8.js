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
  await p.evaluate(() => { AQ.S.activeGame = 'shayeb'; window.Shayeb.start(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/sh-0-shuffle.png' });
  await sleep(1700);
  await p.screenshot({ path: '/downloads/sh-1-table.png' });

  let mid = false;
  for (let i = 0; i < 120; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, out: AQ.S.game.players.filter(p=>p.out).length,
      cards: document.querySelectorAll('.cc[data-scard]').length }));
    if (st.phase !== 'draw') break;
    if (st.cards) { await p.click('.cc[data-scard]'); await sleep(260); }
    else await sleep(200);
    if (st.out >= 1 && !mid) { await sleep(120); await p.screenshot({ path: '/downloads/sh-2-out.png' }); mid = true; }
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, rr: AQ.S.game.roundResult, totals: AQ.S.game.totals }));
  console.log('SHAYEB', JSON.stringify(info));
  await sleep(400);
  await p.screenshot({ path: '/downloads/sh-3-round.png' });
  await b.close();
})();
