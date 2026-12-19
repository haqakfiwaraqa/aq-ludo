const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = {};
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      p.on('pageerror', e => console.log('PAGEERR-' + n, e.message));
      await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const A = await mk('حسام');
    await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(600);
    const C = await mk('نور');
    await C.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(600);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1300);
    out.handsB = await B.evaluate(() => AQ.S.game.players.map(p => p.tiles));
    out.handsC = await C.evaluate(() => AQ.S.game.players.map(p => p.tiles));
    await A.evaluate(() => { AQ.S.game.phase = 'over'; AQ.S.game.winner = 0; AQ.pushState(); });
    await sleep(600);
    await C.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, takeover: true, name: 'نور', gender: 'f' }));
    await sleep(700);
    out.sheetOnB = await B.evaluate(() => !!document.getElementById('swap-ask'));
    out.cSeatBefore = await C.evaluate(() => AQ.S.online.seat);
    await B.evaluate(() => { const el = document.querySelector('[data-act="swap-yes"]'); if (el) el.click(); });
    await sleep(900);
    out.cSeatAfter = await C.evaluate(() => AQ.S.online.seat);
    out.bSeatAfter = await B.evaluate(() => ({ seat: AQ.S.online.seat, spec: AQ.S.online.spectator }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
