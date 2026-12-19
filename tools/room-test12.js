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
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1600);
    out.hostView = await A.evaluate(() => ({ auth: AQ.S.online.auth, view: AQ.S.view, pi: AQ.S.online.pi,
      hands: AQ.S.game ? AQ.S.game.players.map(p => (p.tiles || []).filter(Boolean).length) : null,
      turn: AQ.S.game && AQ.S.game.turn }));
    out.guestView = await B.evaluate(() => ({ auth: AQ.S.online.auth, pi: AQ.S.online.pi,
      hands: AQ.S.game ? AQ.S.game.players.map(p => (p.tiles || []).filter(Boolean).length) : null }));
    // صاحب الدور يلعب
    const turn = out.hostView.turn;
    const mover = out.hostView.pi === turn ? A : B;
    out.moverIs = out.hostView.pi === turn ? 'host' : 'guest';
    out.play = await mover.evaluate(() => {
      const el = document.querySelector('.dt.playable');
      if (!el) return 'no-playable';
      el.click();
      return 'clicked';
    });
    await sleep(1000);
    out.afterHost = await A.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn }));
    out.afterGuest = await B.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn }));
    // اللي مش دوره يحاول
    const other = mover === A ? B : A;
    out.illegal = await other.evaluate(() => {
      const el = document.querySelector('.dt.playable, .dt[data-tile]');
      if (!el) return 'no-tile';
      el.click();
      return 'clicked';
    });
    await sleep(800);
    out.afterIllegal = await A.evaluate(() => ({ chain: AQ.S.game.chain.length }));
    console.log(JSON.stringify(out, null, 1));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
