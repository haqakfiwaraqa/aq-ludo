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
    await A.evaluate(() => { AQ.S.activeGame = 'backgammon'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'backgammon'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(500);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1300);
    out.A = await A.evaluate(() => ({ view: AQ.S.view, pi: AQ.S.online.pi, turn: AQ.S.game && AQ.S.game.turn, dice: AQ.S.game && AQ.S.game.dice }));
    out.B = await B.evaluate(() => ({ view: AQ.S.view, pi: AQ.S.online.pi, turn: AQ.S.game && AQ.S.game.turn }));
    const turnNow = out.A.turn;
    const R = out.A.pi === turnNow ? A : B;
    await R.evaluate(() => { const el = document.querySelector('[data-act="bg-roll"]'); if (el) el.click(); });
    await sleep(1200);
    out.afterA = await A.evaluate(() => ({ dice: AQ.S.game.dice, phase: AQ.S.game.phase, turn: AQ.S.game.turn }));
    out.afterB = await B.evaluate(() => ({ dice: AQ.S.game.dice, phase: AQ.S.game.phase, turn: AQ.S.game.turn }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
