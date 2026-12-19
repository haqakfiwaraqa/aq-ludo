// لعبة كاملة (أو جولة كاملة) أونلاين بعملاء منفصلين: GAME=cards SEATS=4
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAME = process.env.GAME || 'cards';
const SEATS = +(process.env.SEATS || 4);
const MAX = +(process.env.MAX || 220);
const SEL = {
  cards:  { bid: ['[data-act="bid"]'], play: ['.playable[data-card]'] },
  tarnib: { bid: ['[data-act="t-bid"]', '[data-act="t-pass"]'], play: ['.playable[data-tcard]'] },
  tug:    { bid: [], play: ['.playable[data-ucard]', '[data-act="u-color"]'], draw: ['[data-act="u-draw"]'] },
  basra:  { bid: [], play: ['[data-bcard]'] },
  rami:   { bid: [], play: ['[data-rcard]', '[data-act="r-draw-stock"]', '[data-act="r-take"]', '[data-act="r-meld"]'] },
  shayeb: { bid: [], play: ['[data-scard]', '[data-act="s-pick"]'] }
}[GAME];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = { game: GAME, seats: SEATS, moves: 0, mismatch: 0, handLeaks: 0, acts: {} };
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      p.on('pageerror', e => { out.err = (out.err || []); if (out.err.length < 3) out.err.push(n + ': ' + e.message); });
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
    for (let i = 1; i < SEATS; i++) {
      const p = await mk(names[i]);
      await p.evaluate((c, g) => { AQ.S.activeGame = g; AQ.connectOnline('join', c); }, code, GAME);
      await sleep(500);
      pages.push(p);
    }
    for (let i = 1; i < SEATS; i++) {
      await pages[i].evaluate((s, n) => AQ.onlineSend({ type: 'claim', seat: s, name: n, gender: 'm' }), i, names[i]);
      await sleep(250);
    }
    // صاحب الغرفة يفضل في مقعده ٠ (اتعمل مع الغرفة)
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1800);
    out.start = await A.evaluate(() => ({ auth: AQ.S.online.auth, view: AQ.S.view, phase: AQ.S.game && AQ.S.game.phase, players: AQ.S.game && AQ.S.game.players.length }));
    // فحص إن كل واحد شايف ورقـه بس
    for (let i = 0; i < pages.length; i++) {
      const h = await pages[i].evaluate(() => (AQ.S.game.players || []).map(p => (p.hand || p.tiles || []).filter(Boolean).length));
      const mine = h[i] || 0, others = h.filter((x, j) => j !== i).reduce((a, x) => a + x, 0);
      if (mine === 0 || others > 0) out.handLeaks++;
      out['hands' + i] = h;
    }
    const phase0 = out.start.phase;
    for (let step = 0; step < MAX; step++) {
      const st = await A.evaluate(() => AQ.S.game ? { turn: AQ.S.game.turn, bid: AQ.S.game.bidTurn, phase: AQ.S.game.phase, n: (AQ.S.game.history || AQ.S.game.tricks || AQ.S.game.log || []).length } : null);
      if (!st) break;
      if (st.phase === 'over' || st.phase === 'round-over' || st.phase === 'done') { out.end = st; break; }
      const idx = (st.phase === 'bid' && st.bid != null) ? st.bid : st.turn;
      const M = pages[idx] || pages[0];
      const sel = (st.phase === 'bid' && SEL.bid.length) ? SEL.bid : SEL.play.concat(SEL.draw || []);
      const acted = await M.evaluate((cfg) => {
        const st = AQ.S.game;
        if (cfg.game === 'tarnib' && st.phase === 'bid') {
          const el = document.querySelector(st.bid ? '[data-act="t-pass"]' : '[data-act="t-bid"]');
          if (el) { el.click(); return st.bid ? 'pass' : 'bid'; }
        }
        if (cfg.game === 'rami' && st.phase === 'discard') {
          const md = document.querySelector('[data-act="r-discard"]');
          if (md) { md.click(); return 'discard'; }
          const c3 = document.querySelector('[data-rcard]');
          if (c3) { c3.click(); return 'select'; }
        }
        if (cfg.game === 'rami' && st.phase === 'draw') {
          const d = document.querySelector('[data-act="r-draw-stock"]') || document.querySelector('[data-act="r-take"]');
          if (d) { d.click(); return 'draw'; }
        }
        if (cfg.game === 'shayeb' && document.querySelector('[data-scard]')) {
          const c2 = document.querySelector('[data-scard]'); c2.click(); return 'pick';
        }
        if (cfg.game === 'tug' && document.querySelector('[data-act="u-color"]')) {
          const c = document.querySelector('[data-act="u-color"]'); c.click(); return 'color';
        }
        for (const s of cfg.list) { const el = document.querySelector(s); if (el) { el.click(); return s; } }
        return 'none';
      }, { game: GAME, list: sel });
      out.acts[acted] = (out.acts[acted] || 0) + 1;
      if (acted === 'none') { out.stuck = st; break; }
      if (GAME === 'rami' && out.moves < 3) out['pick' + out.moves] = await M.evaluate(() => ({ pick: AQ.S.pick, phase: AQ.S.game.phase, btn: !!document.querySelector('[data-act="r-discard"]') }));
      await sleep(320);
      const snaps = [];
      for (const p of pages) snaps.push(await p.evaluate(() => ({ t: AQ.S.game.turn, b: AQ.S.game.bidTurn, ph: AQ.S.game.phase, c: (AQ.S.game.chain || []).length, tr: (AQ.S.game.tricks || []).length })));
      const key = JSON.stringify(snaps[0]);
      if (snaps.some(s => JSON.stringify(s) !== key)) out.mismatch++;
      out.moves++;
    }
    out.final = await A.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
