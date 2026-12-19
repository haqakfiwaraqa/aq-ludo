const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  const out = await p.evaluate(() => {
    const CB = window.Cards;
    const res = { games: 0, rounds: 0, wins: [0, 0], redeals: 0, baloots: 0, kouts: 0, badTotal: 0, sample: null };
    for (let g = 0; g < 60; g++) {
      const st = CB.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      let guard = 0;
      while (st.phase !== 'over' && guard++ < 40) {
        // مزاد: أول واحد بيحكم لون عشوائي
        if (st.phase === 'bid') {
          const suit = Math.floor(Math.random()*4);
          const r = CB.bid(st, Math.random() < 0.15 ? null : suit);
          if (r && r.type === 'redeal') { res.redeals++; const f = CB.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}], {dealer: st.dealer}); f.teams = st.teams; f.round = st.round; Object.keys(f).forEach(k=>st[k]=f[k]); }
          continue;
        }
        if (st.phase === 'discard') { CB.autoDiscard(st); continue; }
        if (st.phase === 'play') {
          const legal = st.players[st.turn].hand.map((c,i)=>i).filter(i=>CB.legal(st,i));
          if (!legal.length) { res.stuck = (res.stuck||0)+1; break; }
          CB.playCard(st, legal[Math.floor(Math.random()*legal.length)]);
          if (st.phase === 'round-over' || st.phase === 'over') {
            const r = st.roundResult;
            res.rounds++;
            const total = r.bp + r.op + (r.contract ? 0 : 0);
            if (r.contract && total !== 120) res.badTotal++;
            if (r.baloot != null) res.baloots++;
            if (!r.contract) res.kouts++;
            if (!res.sample) res.sample = {bp:r.bp, op:r.op, bonus:r.bonus, add:r.add, contract:r.contract, baloot:r.baloot};
            if (st.phase === 'over') { res.wins[st.winTeam]++; break; }
            CB.newRound(st);
          }
          continue;
        }
        break;
      }
      res.games++;
    }
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
