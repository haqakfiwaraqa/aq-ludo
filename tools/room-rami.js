// رامي: إنزال صحيح، إنزال غلط، وجولة كاملة — جهازين منفصلين
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = { steps: 0, mismatch: 0, leaks: 0 };
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      p.on('pageerror', e => { out.err = out.err || []; if (out.err.length < 3) out.err.push(n + ': ' + e.message); });
      await p.setViewport({ width: 400, height: 820, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const A = await mk('حسام');
    await A.evaluate(() => { AQ.S.activeGame = 'rami'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'rami'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1600);
    const pages = [A, B];
    const hand = (i) => pages[i].evaluate(() => { const p = AQ.S.game.players[AQ.S.online.pi]; return p.hand.map((c, k) => ({ k, s: c.s, r: c.r })); });
    const meldsOf = async (i) => pages[i].evaluate(() => AQ.S.game.players.map(p => p.melds.length));
    const turnOf = () => A.evaluate(() => AQ.S.game.turn);
    const phaseOf = () => A.evaluate(() => AQ.S.game.phase);

    const tryMeld = async (idxs) => {
      const t = await turnOf();
      await pages[t].evaluate((list) => { list.forEach(k => { const c = document.querySelector('[data-rcard="' + k + '"]'); if (c) c.click(); }); }, idxs);
      await sleep(250);
      const btn = await pages[t].evaluate(() => !!document.querySelector('[data-act="r-meld"]'));
      if (!btn) return { ok: false, reason: 'no-button' };
      await pages[t].evaluate(() => { const b2 = document.querySelector('[data-act="r-meld"]'); if (b2) b2.click(); });
      await sleep(700);
      return { ok: true };
    };

    // نوصل لمرحلة الرمي عند صاحب الدور
    for (let i = 0; i < 40; i++) {
      const ph = await phaseOf();
      if (ph === 'discard') break;
      const t = await turnOf();
      await pages[t].evaluate(() => { const d = document.querySelector('[data-act="r-draw-stock"]'); if (d) d.click(); });
      await sleep(350);
    }
    out.reachedDiscard = (await phaseOf()) === 'discard';
    const t0 = await turnOf();
    const h0 = await hand(t0);
    out.handSize = h0.length;

    // (١) إنزال غلط: ٣ ورقات مش مجموعة ولا تسلسل
    const bad = [];
    for (const c of h0) {
      if (!bad.some(x => x.r === c.r || x.s === c.s)) bad.push(c);
      if (bad.length === 3) break;
    }
    if (bad.length === 3) {
      const before = await meldsOf(t0);
      await tryMeld(bad.map(c => c.k));
      out.invalidMeld = { before: before[t0], after: (await meldsOf(t0))[t0], handBefore: h0.length, handAfter: (await hand(t0)).length };
    }
    out.validMeld = 'search-in-loop';
    // (٣) كمّل الجولة لحد ما تخلص
    for (let step = 0; step < 700; step++) {
      const st = await A.evaluate(() => ({ ph: AQ.S.game.phase, t: AQ.S.game.turn }));
      if (st.ph === 'round-over' || st.ph === 'over') { out.roundEnd = st; break; }
      const t = st.t;
      if (st.ph === 'draw') {
        await pages[t].evaluate(() => { const d = document.querySelector('[data-act="r-draw-stock"]'); if (d) d.click(); });
      } else if (!out.validMeldDone) {
        const hh = await pages[t].evaluate(() => { const p = AQ.S.game.players[AQ.S.online.pi]; return p.hand.map((c, k) => ({ k, s: c.s, r: c.r })); });
        let good = null;
        const byRank = {};
        hh.forEach(c => { (byRank[c.r] = byRank[c.r] || []).push(c); });
        Object.keys(byRank).forEach(r => { if (!good && byRank[r].length >= 3) good = byRank[r].slice(0, 3); });
        if (!good) {
          const bySuit = {};
          hh.forEach(c => { (bySuit[c.s] = bySuit[c.s] || []).push(c); });
          Object.keys(bySuit).forEach(s2 => {
            if (good) return;
            const arr = bySuit[s2].slice().sort((a, b2) => a.r - b2.r);
            for (let i = 0; i + 2 < arr.length; i++) if (arr[i+1].r === arr[i].r + 1 && arr[i+2].r === arr[i].r + 2) { good = [arr[i], arr[i+1], arr[i+2]]; break; }
          });
        }
        if (good) {
          const before = await meldsOf(t);
          await tryMeld(good.map(c => c.k));
          const after = await meldsOf(t);
          out.validMeld = { before: before[t], after: after[t], cards: good.map(c => c.s + ':' + c.r), handBefore: hh.length, handAfter: (await pages[t].evaluate(() => AQ.S.game.players[AQ.S.online.pi].hand.length)) };
          out.validMeldDone = true;
        }
        await pages[t].evaluate(() => { const c = document.querySelector('[data-rcard]'); if (c) c.click(); });
        await sleep(90);
        await pages[t].evaluate(() => { const d = document.querySelector('[data-act="r-discard"]'); if (d) d.click(); });
      } else {
        const acted = await pages[t].evaluate(() => {
          const c = document.querySelector('[data-rcard]');
          if (c) { c.click(); return 'sel'; }
          return 'none';
        });
        if (acted === 'sel') {
          await sleep(90);
          await pages[t].evaluate(() => { const d = document.querySelector('[data-act="r-discard"]'); if (d) d.click(); });
        }
      }
      await sleep(90);
      const s1 = await A.evaluate(() => JSON.stringify({ p: AQ.S.game.phase, t: AQ.S.game.turn, h: AQ.S.game.players.map(x => x.hand.length) }));
      const s2 = await B.evaluate(() => JSON.stringify({ p: AQ.S.game.phase, t: AQ.S.game.turn, h: AQ.S.game.players.map(x => x.hand.length) }));
      if (s1 !== s2) out.mismatch++;
      out.steps++;
    }
    out.final = await A.evaluate(() => ({ phase: AQ.S.game.phase, hands: AQ.S.game.players.map(p => p.hand.length), melds: AQ.S.game.players.map(p => p.melds.length) }));
    out.finalB = await B.evaluate(() => ({ phase: AQ.S.game.phase }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
