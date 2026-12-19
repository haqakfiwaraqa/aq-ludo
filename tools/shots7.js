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
  await p.evaluate(() => { AQ.S.activeGame = 'rami'; window.Rami.start(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/rm-0-shuffle.png' });
  await sleep(1700);
  await p.screenshot({ path: '/downloads/rm-1-table.png' });

  let melded = false, mid = false;
  for (let i = 0; i < 60; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, stock: AQ.S.game.stock.length,
      hand: AQ.S.game.players[AQ.S.game.turn].hand.length }));
    if (st.phase !== 'draw' && st.phase !== 'discard') break;
    if (st.phase === 'draw') { await p.click('[data-act="r-draw-stock"]'); await sleep(280); continue; }
    const did = await p.evaluate(() => {
      const R = window.Rami, st = AQ.S.game, me = st.players[st.turn];
      for (let a = 0; a < me.hand.length; a++)
        for (let b = a+1; b < me.hand.length; b++)
          for (let c = b+1; c < me.hand.length; c++) {
            if (R.meldKind([me.hand[a], me.hand[b], me.hand[c]])) {
              AQ.S.pick = [a, b, c]; AQ.render();
              const el = document.querySelector('[data-act="r-meld"]');
              if (el) { el.click(); return true; }
            }
          }
      return false;
    });
    await sleep(320);
    if (did && !melded) { await sleep(150); await p.screenshot({ path: '/downloads/rm-2-meld.png' }); melded = true; }
    await p.evaluate(() => { const st = AQ.S.game; window.Rami.discard(st.players[st.turn].hand.length - 1); });
    await sleep(240);
    if (melded && !mid) { await sleep(100); await p.screenshot({ path: '/downloads/rm-3-play.png' }); mid = true; }
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, totals: AQ.S.game.totals, rr: AQ.S.game.roundResult }));
  console.log('RAMI', JSON.stringify(info));
  await sleep(400);
  await p.screenshot({ path: '/downloads/rm-4-round.png' });
  await b.close();
})();
