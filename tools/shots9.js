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
  await p.evaluate(() => { AQ.S.activeGame = 'tug'; window.Tug.start(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/ug-0-shuffle.png' });
  await sleep(1700);
  await p.screenshot({ path: '/downloads/ug-1-table.png' });

  let colorShot = false, mid = false;
  for (let i = 0; i < 90; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
      ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')),
      wild: AQ.S.game.players[AQ.S.game.turn].hand.map((c,i)=>c.kind?i:-1).filter(i=>i>=0) }));
    if (st.phase !== 'play') break;
    if (st.pick != null && !colorShot) { await sleep(150); await p.screenshot({ path: '/downloads/ug-2-color.png' }); colorShot = true; await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="2"]'); if (e) e.click(); }); await sleep(300); continue; }
    if (st.ok.length) {
      const wildIdx = st.ok.filter(i => st.wild.indexOf(i) >= 0)[0];
      const idx = (wildIdx != null && !colorShot) ? wildIdx : st.ok[0];
      await p.evaluate((ix) => { const e = document.querySelector('.uc[data-ucard="' + ix + '"]'); if (e) e.click(); }, idx); await sleep(300);
    } else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    if (!mid && i > 6 && st.pick == null) { await p.screenshot({ path: '/downloads/ug-3-play.png' }); mid = true; }
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, winner: AQ.S.game.winner }));
  console.log('TUG', JSON.stringify(info));
  await sleep(300);
  await p.screenshot({ path: '/downloads/ug-4-win.png' });
  await b.close();
})();
