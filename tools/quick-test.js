// «العب مع ناس» لغير الليدو: جهازين يدخلوا الطابور ويلعبوا
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAME = process.env.GAME || 'domino';
const SEATS = +(process.env.SEATS || 2);
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = { game: GAME };
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      p.on('pageerror', e => { out.err = out.err || []; if (out.err.length < 3) out.err.push(n + ': ' + e.message); });
      await p.setViewport({ width: 400, height: 820, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const names = ['حسام', 'مروان', 'نور', 'يوسف'];
    const A = await mk(names[0]);
    await A.evaluate((g) => { AQ.S.activeGame = g; AQ.S.mode = 'online'; AQ.S.online = { quick: true, seats: [] }; AQ.connectQuick(); }, GAME);
    await sleep(600);
    out.afterA = await A.evaluate(() => ({ queue: AQ.S.online.queueSize, seat: AQ.S.online.seat }));
    let B = A;
    for (let i = 1; i < SEATS; i++) {
      const p = await mk(names[i]);
      await p.evaluate((g) => { AQ.S.activeGame = g; AQ.S.mode = 'online'; AQ.S.online = { quick: true, seats: [] }; AQ.connectQuick(); }, GAME);
      if (i === 1) B = p;
      await sleep(600);
    }
    await sleep(1500);
    out.A = await A.evaluate(() => ({ view: AQ.S.view, auth: AQ.S.online.auth, seat: AQ.S.online.seat, code: AQ.S.online.code, phase: AQ.S.game && AQ.S.game.phase, hands: AQ.S.game && AQ.S.game.players.map(p => (p.hand || p.tiles || []).filter(Boolean).length) }));
    out.B = await B.evaluate(() => ({ view: AQ.S.view, auth: AQ.S.online.auth, seat: AQ.S.online.seat, code: AQ.S.online.code, hands: AQ.S.game && AQ.S.game.players.map(p => (p.hand || p.tiles || []).filter(Boolean).length) }));
    // نقلة من صاحب الدور
    const turn = await A.evaluate(() => AQ.S.game && (AQ.S.game.turn));
    const M = (out.A.seat === turn) ? A : B;
    const acted = await M.evaluate(() => {
      const st = AQ.S.game;
      if (st.phase === 'bid') { const el = document.querySelector('[data-act="bid"]'); if (el) { el.click(); return 'bid'; } }
      const t = document.querySelector('.playable[data-card]') || document.querySelector('.dt.playable') || document.querySelector('[data-ucard]');
      if (t) { t.click(); return 'card'; }
      return 'none';
    });
    await sleep(900);
    out.acted = acted;
    await sleep(1500);
    out.afterA = await A.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, chain: (AQ.S.game.chain||[]).length, bidTurn: AQ.S.game.bidTurn }));
    out.afterB = await B.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, bidTurn: AQ.S.game.bidTurn }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
