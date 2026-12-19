// فحص اللينك العام: الصفحة بتفتح + غرفة بتتعمل + اللعب بيمشي عبر الإنترنت
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL = process.env.URL;
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = {};
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      p.on('pageerror', e => { out.err = out.err || []; if (out.err.length < 3) out.err.push(n + ': ' + e.message); });
      await p.setViewport({ width: 400, height: 820, deviceScaleFactor: 1 });
      await p.goto(URL, { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const A = await mk('حسام');
    await sleep(1200);
    out.page = await A.evaluate(() => ({ table: !!document.querySelector('.cafe'), sw: !!navigator.serviceWorker, title: document.title }));
    await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(1500);
    const code = await A.evaluate(() => AQ.S.online.code);
    out.roomCode = code;
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(1200);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(600);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(2000);
    out.A = await A.evaluate(() => ({ view: AQ.S.view, auth: AQ.S.online.auth, hands: AQ.S.game && AQ.S.game.players.map(p => (p.tiles || []).filter(Boolean).length) }));
    out.B = await B.evaluate(() => ({ view: AQ.S.view, hands: AQ.S.game && AQ.S.game.players.map(p => (p.tiles || []).filter(Boolean).length) }));
    const turn = await A.evaluate(() => AQ.S.game && AQ.S.game.turn);
    const M = (await A.evaluate(() => AQ.S.online.pi)) === turn ? A : B;
    await M.evaluate(() => { const el = document.querySelector('.dt.playable'); if (el) el.click(); });
    await sleep(1200);
    out.afterA = await A.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn }));
    out.afterB = await B.evaluate(() => ({ chain: AQ.S.game.chain.length }));
    await A.screenshot({ path: '/downloads/public-1.png' });
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
