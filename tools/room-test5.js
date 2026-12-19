const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = {};
  try {
    const mk = async (name) => {
      const p = await b.newPage();
      p.on('pageerror', e => console.log('PAGEERR-' + name, e.message));
      await p.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((n) => { AQ.S.players = [{ name: n, gender: 'm', avatar: null }]; }, name);
      return p;
    };
    const A = await mk('حسام');   // صاحب الغرفة
    await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(800);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(600);
    const C = await mk('نور');
    await C.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(600);
    out.joinerIsSpectator = await B.evaluate(() => AQ.S.online.seat === null);
    // بيختاروا مقاعدهم: مروان ١، حسام ٢
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(500);
    out.label = await A.evaluate(() => { const e = document.querySelector('.section-title span'); return e ? e.textContent : null; });
    // صاحب الغرفة يبدأ
    out.startClick = await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (!el) return 'no-btn'; el.click(); return 'clicked'; });
    await sleep(1400);
    out.startA = await A.evaluate(() => ({ view: AQ.S.view, players: AQ.S.game && AQ.S.game.players.length, pi: AQ.S.online.pi, turn: AQ.S.game && AQ.S.game.turn, host: AQ.S.online.host }));
    out.startB = await B.evaluate(() => ({ view: AQ.S.view, players: AQ.S.game && AQ.S.game.players.length, pi: AQ.S.online.pi, turn: AQ.S.game && AQ.S.game.turn, spec: AQ.S.online.spectator }));
    out.startC = await C.evaluate(() => ({ view: AQ.S.view, hasGame: !!AQ.S.game, spec: AQ.S.online.spectator }));
    // مروان (pi 0) يلعب
    const turnNow = await A.evaluate(() => AQ.S.game.turn);
    const mover = turnNow === 0 ? B : A;
    out.mover = turnNow === 0 ? 'B' : 'A';
    out.aPlay = await mover.evaluate(() => {
      const el = document.querySelector('.dt.playable');
      if (!el) return 'no-playable';
      el.click();
      return 'clicked';
    });
    await sleep(900);
    out.chainA = await A.evaluate(() => AQ.S.game.chain.length);
    out.chainC = await C.evaluate(() => AQ.S.game.chain.length);
    out.specView = await C.evaluate(() => ({ dts: document.querySelectorAll('.dt').length, backs: document.querySelectorAll('.dt.back').length }));
    // المتفرج يحاول يلعب
    await C.evaluate(() => AQ.act('onTile', [0]));
    await sleep(400);
    out.chainAfterSpecMove = await C.evaluate(() => AQ.S.game.chain.length);
    // المتفرج يحاول ياخد مكان في نص الدور
    await C.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, takeover: true, name: 'نور', gender: 'f' }));
    await sleep(500);
    out.midGameTakeoverSeat = await C.evaluate(() => AQ.S.online.seat);
    // نخلّي الدور يخلص
    await A.evaluate(() => { AQ.S.game.phase = 'over'; AQ.S.game.winner = 0; AQ.pushState(); });
    await sleep(700);
    await C.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, takeover: true, name: 'نور', gender: 'f' }));
    await sleep(700);
    out.afterRoundC = await C.evaluate(() => ({ seat: AQ.S.online.seat, spec: AQ.S.online.spectator }));
    out.afterRoundB = await B.evaluate(() => ({ seat: AQ.S.online.seat, spec: AQ.S.online.spectator }));
    console.log(JSON.stringify(out, null, 1));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
