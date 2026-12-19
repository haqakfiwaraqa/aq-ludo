const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const U = window.Tug;
    const res = { games: 0, wins: 0, stuck: 0, plays: 0, draws: 0, specials: {} };
    for (let g = 0; g < 60; g++) {
      const st = U.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      let guard = 0;
      while (st.phase === 'play' && guard++ < 1200) {
        const me = st.players[st.turn];
        const ok = me.hand.map((c,i)=>({c,i})).filter(o=>U.playable(st,o.c));
        if (ok.length) {
          const pick = ok[Math.floor(Math.random()*ok.length)];
          const r = U.playCard(st, pick.i, pick.c.c == null ? Math.floor(Math.random()*4) : null);
          res.plays++;
          if (r && r.card && r.card.kind) res.specials[r.card.kind] = (res.specials[r.card.kind]||0)+1;
          if (st.phase === 'over') { res.wins++; break; }
        } else {
          U.drawTurn(st); res.draws++;
        }
      }
      if (st.phase !== 'over') res.stuck++;
      res.games++;
    }
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
