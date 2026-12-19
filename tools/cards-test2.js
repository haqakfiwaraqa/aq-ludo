const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const CB = window.Cards;
    const RANKS = ['7','8','9','J','Q','K','10','A'];
    const VAL = {'7':0,'8':0,'9':0,'J':2,'Q':3,'K':4,'10':10,'A':11};
    const res = { rounds: 0, kouts: 0, baloots: 0, badTotal: 0, scores: [], tricksSum: [] };
    for (let g = 0; g < 200; g++) {
      const st = CB.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      // أفضل حكم: اللون اللي فيه أعلى قيمة
      let best = 0, bestV = -1;
      for (let s = 0; s < 4; s++) {
        let v = st.players[st.bidTurn].hand.filter(c=>c.s===s).reduce((a,c)=>a+VAL[RANKS[c.r]] + 3, 0);
        if (v > bestV) { bestV = v; best = s; }
      }
      CB.bid(st, best);
      CB.autoDiscard(st);
      let guard = 0;
      while (st.phase === 'play' && guard++ < 100) {
        const me = st.players[st.turn];
        const legal = me.hand.map((c,i)=>i).filter(i=>CB.legal(st,i));
        // لعب جشع: كسب اللفة لو ينفع
        let pick = legal[0];
        if (st.trick.length) {
          const led = st.trick[0].c.s;
          let bestPow = -1, bestIsTrump = false;
          st.trick.forEach(t => { const tr = t.c.s === st.trump; if (tr && !bestIsTrump) { bestIsTrump = true; bestPow = t.c.r; } else if (tr === bestIsTrump && t.c.s === (bestIsTrump ? st.trump : led) && t.c.r > bestPow) bestPow = t.c.r; });
          const winners = legal.filter(i => { const c = me.hand[i]; return (c.s === st.trump && !bestIsTrump) || (c.s === st.trump && bestIsTrump && c.r > bestPow) || (!bestIsTrump && c.s === led && c.r > bestPow); });
          pick = winners.length ? winners.sort((a,b)=>me.hand[a].r-me.hand[b].r)[0] : legal.sort((a,b)=>(me.hand[a].s===st.trump?1:0)-(me.hand[b].s===st.trump?1:0) || VAL[RANKS[me.hand[a].r]]-VAL[RANKS[me.hand[b].r]])[0];
        }
        CB.playCard(st, pick);
      }
      const r = st.roundResult;
      if (!r) { res.stuck = (res.stuck||0)+1; continue; }
      res.rounds++;
      if (!r.contract) res.kouts++;
      if (r.baloot != null) res.balooots = (res.baloots = (res.baloots||0)+1);
      if (r.contract && (r.bp + r.op) !== 120) res.badTotal++;
      res.scores.push(r.contract ? r.bp : -1);
      res.tricksSum.push(r.tricks.reduce((a,b)=>a+b,0));
    }
    const sc = res.scores.filter(x=>x>=0);
    res.avgBuyer = sc.length ? Math.round(sc.reduce((a,b)=>a+b,0)/sc.length) : 0;
    res.koutPct = Math.round(100*res.kouts/res.rounds);
    res.tricksOk = res.tricksSum.every(x=>x===8);
    delete res.scores; delete res.tricksSum;
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
