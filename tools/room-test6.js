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
    await A.evaluate(() => { AQ.S.activeGame = 'chess'; AQ.connectOnline('create'); });
    await sleep(800);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'chess'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(500);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1200);
    out.A = await A.evaluate(() => ({ view: AQ.S.view, pi: AQ.S.online.pi, color: window.Chess && AQ.S.game && AQ.S.game.humanColor, turn: AQ.S.game && AQ.S.game.turn }));
    out.B = await B.evaluate(() => ({ view: AQ.S.view, pi: AQ.S.online.pi, turn: AQ.S.game && AQ.S.game.turn }));
    // الأبيض (pi 0 = مروان) يلعب e2-e4
    const white = out.A.pi === 0 ? A : B;
    const black = out.A.pi === 0 ? B : A;
    out.pre = await white.evaluate(() => ({ phase: AQ.S.game.phase, ai: AQ.S.game.aiThinking, sqs: document.querySelectorAll('.sq').length, p52: !!document.querySelector('.sq[data-sq=\"52\"]'), cls52: (document.querySelector('[data-sq=\"52\"]')||{}).className }));
    out.move = await white.evaluate(() => {
      const s1 = document.querySelector('.sq[data-sq="52"]');
      if (!s1) return 'no-sq';
      s1.click();
      return 'tapped:' + AQ.S.game.selected;
    });
    await sleep(300);
    out.sel = await white.evaluate(() => ({ sel: AQ.S.game.selected, mv: (AQ.S.game.moves||[]).length, my: window.Chess.myColor(), turn: AQ.S.game.turn, spec: AQ.S.online.spectator, seat: AQ.S.online.seat, host: AQ.S.online.host }));
    out.move2 = await white.evaluate(() => {
      const s2 = document.querySelector('.sq[data-sq="36"]');
      if (!s2) return 'no-sq';
      s2.click();
      return 'tapped';
    });
    await sleep(900);
    out.afterTap2 = await white.evaluate(() => ({ h: (AQ.S.game.history||[]).length, turn: AQ.S.game.turn }));
    out.whiteHistory = await white.evaluate(() => (AQ.S.game.history || AQ.S.game.moves || []).length);
    out.blackHistory = await black.evaluate(() => (AQ.S.game.history || AQ.S.game.moves || []).length);
    out.blackTurn = await black.evaluate(() => AQ.S.game.turn);
    console.log(JSON.stringify(out, null, 1));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
