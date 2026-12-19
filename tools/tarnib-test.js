const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const T = window.Tarnib;
    const res = { rounds: 0, redeals: 0, oks: 0, fails: 0, badTricks: 0, wins: [0,0], sample: null, stuck: 0, outOfCall: 0 };
    for (let g = 0; g < 80; g++) {
      const st = T.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      let guard = 0;
      while (st.phase !== 'over' && guard++ < 400) {
        if (st.phase === 'bid') {
          if (st.outOfCall.some(x=>x)) res.outOfCall++;
          // طلب معقول: ٧ أو ٨ عشوائي
          const num = 7 + Math.floor(Math.random()*2);
          const suit = Math.floor(Math.random()*5);
          const r = T.canBid(st, num, suit) ? T.bid(st, num, suit) : T.bid(st, null);
          if (r && r.type === 'redeal') { res.redeals++; const f = T.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}], {dealer: st.dealer}); f.teams = st.teams; f.round = st.round; Object.keys(f).forEach(k=>st[k]=f[k]); }
          continue;
        }
        if (st.phase === 'play') {
          const legal = st.players[st.turn].hand.map((c,i)=>i).filter(i=>T.legal(st,i));
          if (!legal.length) { res.stuck++; break; }
          T.playCard(st, legal[Math.floor(Math.random()*legal.length)]);
          if (st.phase === 'round-over' || st.phase === 'over') {
            const r = st.roundResult;
            res.rounds++;
            if (r.ok) res.oks++; else res.fails++;
            if (r.made + r.opp !== 13) res.badTricks++;
            if (!res.sample) res.sample = { bid: r.bid, trump: r.trump, made: r.made, opp: r.opp, ok: r.ok, add: r.add };
            if (st.phase === 'over') { res.wins[st.winTeam]++; break; }
            T.newRound(st);
          }
          continue;
        }
        break;
      }
    }
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
