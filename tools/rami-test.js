const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const R = window.Rami;
    const res = { rounds: 0, melds: 0, stuck: 0, games: 0, sample: null, outs: 0 };
    for (let g = 0; g < 25; g++) {
      const st = R.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      let guard = 0;
      while (guard++ < 1500) {
        if (st.phase === 'round-over' || st.phase === 'over') {
          res.rounds++; res.outs++;
          if (!res.sample) res.sample = st.roundResult;
          if (st.phase === 'over') res.games++;
          break;
        }
        if (st.phase === 'draw') { R.draw(st, false); continue; }
        if (st.phase === 'discard') {
          const me = st.players[st.turn];
          let done = false;
          for (let a = 0; a < me.hand.length && !done; a++)
            for (let bb = a+1; bb < me.hand.length && !done; bb++)
              for (let c = bb+1; c < me.hand.length && !done; c++) {
                if (R.meldKind([me.hand[a], me.hand[bb], me.hand[c]])) {
                  const r = R.meldCards(st, [a, bb, c]);
                  if (r) { res.melds++; done = true; }
                }
              }
          if (st.phase === 'discard') R.discardCard(st, st.players[st.turn].hand.length - 1);
          continue;
        }
        break;
      }
      if (guard >= 1500) res.stuck++;
    }
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
