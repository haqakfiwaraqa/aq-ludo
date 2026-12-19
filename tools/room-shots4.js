const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb'] });
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const A = await mk('حسام');
    await A.evaluate(() => { AQ.S.activeGame = 'chess'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'chess'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(500);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1400);
    const aPi = await A.evaluate(() => AQ.S.online.pi);
    const W = aPi === 0 ? A : B;
    await W.evaluate(() => { document.querySelector('.sq[data-sq="52"]').click(); });
    await sleep(250);
    await W.evaluate(() => { document.querySelector('.sq[data-sq="36"]').click(); });
    await sleep(900);
    const st = await A.evaluate(() => ({ h: (AQ.S.game.history || []).length, turn: AQ.S.game.turn, status: (document.querySelector('.roundtag')||{}).textContent }));
    await B.close();
    await sleep(500);
    await A.bringToFront();
    await sleep(300);
    await A.screenshot({ path: '/downloads/room-3-chess.png' });
    console.log('ok', JSON.stringify(st));
  } catch (e) { console.log('ERR', e.message); }
  await b.close();
})();
