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
      await p.setViewport({ width: 400, height: 820, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const A = await mk('حسام');
    await A.evaluate(() => { AQ.S.activeGame = 'tarnib'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان'); await B.evaluate((c) => { AQ.S.activeGame='tarnib'; AQ.connectOnline('join', c); }, code); await sleep(500);
    const C = await mk('نور'); await C.evaluate((c) => { AQ.S.activeGame='tarnib'; AQ.connectOnline('join', c); }, code); await sleep(500);
    const D = await mk('يوسف'); await D.evaluate((c) => { AQ.S.activeGame='tarnib'; AQ.connectOnline('join', c); }, code); await sleep(500);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان' })); await sleep(250);
    await C.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'نور', gender: 'f' })); await sleep(250);
    await D.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 3, name: 'يوسف' })); await sleep(250);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1500);
    out.A = await A.evaluate(() => ({ view: AQ.S.view, pi: AQ.S.online.pi, players: AQ.S.game && AQ.S.game.players.length, hands: AQ.S.game && AQ.S.game.players.map(p => p.hand ? p.hand.filter(Boolean).length : null) }));
    out.C = await C.evaluate(() => ({ pi: AQ.S.online.pi, hands: AQ.S.game && AQ.S.game.players.map(p => p.hand ? p.hand.filter(Boolean).length : null), view: AQ.S.view }));
    // الدور على مين؟
    const turn = await A.evaluate(() => AQ.S.game && (AQ.S.game.bidTurn != null ? AQ.S.game.bidTurn : AQ.S.game.turn));
    out.turn = turn;
    const players = [A, B, C, D];
    const idx = await A.evaluate(() => AQ.S.game.players.length);
    // صاحب الدور يلعب/يزايد
    const M = players[turn];
    out.act = await M.evaluate(() => {
      const el = document.querySelector('[data-act="t-bid"], [data-act="t-pass"], .cc[data-tcard]');
      if (!el) return 'none';
      el.click();
      return (el.getAttribute('data-act') || 'card') + ':' + (el.getAttribute('data-suit') || '');
    });
    await sleep(900);
    await sleep(600);
    const turn2 = await A.evaluate(() => AQ.S.game.phase === 'play' ? AQ.S.game.turn : -1);
    if (turn2 >= 0) {
      const players2 = [A, B, C, D];
      out.play2 = await players2[turn2].evaluate(() => { const c = document.querySelector('.cc[data-tcard]'); if (!c) return 'none'; c.click(); return 'clicked'; });
      await sleep(900);
    }
    out.after = await A.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, bidTurn: AQ.S.game.bidTurn, tricks: (AQ.S.game.tricks||[]).length }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
