// دومينو لعب اتنين: جولات كاملة من جهازين منفصلين، مع فحص التزامن كل نقلة
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = { moves: 0, mismatch: 0, rounds: 0 };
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
    const pages = { 0: B, 1: A };  // pi 0 = مروان (مقعد ١)، pi 1 = حسام (مقعد ٢)
    out.start = await A.evaluate(() => ({ auth: AQ.S.online.auth, turn: AQ.S.game && AQ.S.game.turn, players: AQ.S.game && AQ.S.game.players.length }));
    for (let i = 0; i < 160; i++) {
      if (i < 3) out['step' + i] = null;
      const st = await A.evaluate(() => AQ.S.game ? { turn: AQ.S.game.turn, phase: AQ.S.game.phase, chain: AQ.S.game.chain.length, round: AQ.S.game.round, winner: AQ.S.game.winner } : null);
      if (!st) break;
      if (st.phase !== 'play') {
        out.rounds++;
        out['roundEnd' + out.rounds] = st;
        if (out.rounds >= 3) break;
        // نبدأ جولة جديدة من صاحب الغرفة
        await A.evaluate(() => { const el = document.querySelector('[data-act="next-round"]'); if (el) el.click(); else AQ.act('nextRound'); });
        await sleep(2200);
        continue;
      }
      const M = pages[st.turn];
      if (!M) { out.noPage = st.turn; break; }
      const acted = await M.evaluate(() => {
        const pick = document.querySelector('[data-act="side"]');
        if (pick) { pick.click(); return 'side'; }
        const t = document.querySelector('.dt.playable');
        if (t) { t.click(); return 'tile'; }
        const d = document.querySelector('[data-act="draw"]');
        if (d) { d.click(); return 'draw'; }
        return 'none';
      });
      if (i < 3) out['step' + i] = { turn: st.turn, acted };
      if (acted === 'none') { out.stuck = st; break; }
      await sleep(420);
      const a2 = await A.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn, phase: AQ.S.game.phase }));
      const b2 = await B.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn, phase: AQ.S.game.phase }));
      if (a2.chain !== b2.chain || a2.turn !== b2.turn) out.mismatch++;
      out.moves++;
    }
    out.final = await A.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn, phase: AQ.S.game.phase, round: AQ.S.game.round, winner: AQ.S.game.winner }));
    out.finalB = await B.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn, phase: AQ.S.game.phase }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
