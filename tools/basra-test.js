const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const B = window.Basra;
    const res = { rounds: 0, totalCards: [], basras: 0, stuck: 0, wins: 0, sample: null };
    for (let g = 0; g < 40; g++) {
      const st = B.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      let guard = 0;
      while (st.phase === 'play' && guard++ < 500) {
        const me = st.players[st.turn];
        if (!me.hand.length) { res.stuck++; break; }
        // لعب جشع: لو يقدر يصيد يصيد، وإلا يرمي أقل ورقة
        let best = 0, bestCap = -1;
        me.hand.forEach((c, i) => { const n = B.capturable(st, c).length; if (n > bestCap) { bestCap = n; best = i; } });
        B.playCard(st, best);
      }
      if (st.roundResult) {
        res.rounds++;
        const total = st.roundResult.counts.reduce((a,b)=>a+b,0);
        res.totalCards.push(total);
        res.basras += st.roundResult.basras.reduce((a,b)=>a+b,0);
        if (!res.sample) res.sample = { counts: st.roundResult.counts, add: st.roundResult.add, basras: st.roundResult.basras };
      }
      if (st.phase === 'over') res.wins++;
    }
    res.totalRange = [Math.min.apply(null, res.totalCards), Math.max.apply(null, res.totalCards)];
    delete res.totalCards;
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
