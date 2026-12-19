// متفرج في غرفة كوتشينة: بيشوف من غير أوراق، ومش بيلعب، وبيستقبل التحديثات
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAME = process.env.GAME || 'cards';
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
    await A.evaluate((g) => { AQ.S.activeGame = g; AQ.connectOnline('create'); }, GAME);
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const pages = [A];
    for (let i = 1; i < 4; i++) {
      const p = await mk(names[i]);
      await p.evaluate((c, g) => { AQ.S.activeGame = g; AQ.connectOnline('join', c); }, code, GAME);
      await sleep(450);
      pages.push(p);
    }
    for (let i = 1; i < 4; i++) { await pages[i].evaluate((s, n) => AQ.onlineSend({ type: 'claim', seat: s, name: n }), i, names[i]); await sleep(200); }
    const S = await mk('سلمى');
    await S.evaluate((c, g) => { AQ.S.activeGame = g; AQ.connectOnline('join', c); }, code, GAME);
    await sleep(600);
    out.spectatorSeat = await S.evaluate(() => AQ.S.online.seat);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1600);
    out.specView = await S.evaluate(() => ({
      spec: AQ.S.online.spectator, view: AQ.S.view,
      hands: (AQ.S.game.players || []).map(p => (p.hand || []).filter(Boolean).length),
      faces: document.querySelectorAll('.cc[data-card], .cc[data-tcard], .cc[data-ucard]').length
    }));
    // المتفرج يحاول يلعب
    const before = await A.evaluate(() => JSON.stringify({ t: AQ.S.game.turn, b: AQ.S.game.bidTurn, h: AQ.S.game.players.map(p => (p.hand||[]).length) }));
    await S.evaluate(() => { const el = document.querySelector('[data-act="bid"]'); if (el) el.click(); });
    await sleep(500);
    const after = await A.evaluate(() => JSON.stringify({ t: AQ.S.game.turn, b: AQ.S.game.bidTurn, h: AQ.S.game.players.map(p => (p.hand||[]).length) }));
    out.spectatorBlocked = before === after;
    // اللعب يتقدّم والمتفرج بيشوف
    await pages[0].evaluate(() => { const el = document.querySelector('[data-act="bid"]'); if (el) el.click(); });
    await sleep(700);
    const step = await pages[0].evaluate(() => AQ.S.game.phase);
    if (step === 'play') {
      const t = await A.evaluate(() => AQ.S.game.turn);
      await pages[t].evaluate(() => { const c = document.querySelector('.playable[data-card]') || document.querySelector('[data-card]'); if (c) c.click(); });
      await sleep(800);
    }
    out.specSeesProgress = await S.evaluate(() => ({ phase: AQ.S.game.phase, hands: (AQ.S.game.players || []).map(p => (p.hand || []).filter(Boolean).length) }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
