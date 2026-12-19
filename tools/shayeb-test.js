const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const SH = window.Shayeb;
    const res = { rounds: 0, stuck: 0, loserHasShayeb: 0, placesOk: 0, sample: null };
    for (let g = 0; g < 40; g++) {
      const st = SH.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      let guard = 0;
      while (st.phase === 'draw' && guard++ < 400) {
        const src = SH.sourceOf(st, st.turn);
        if (src == null) break;
        SH.draw(st, 0);
      }
      if (st.roundResult) {
        res.rounds++;
        const places = st.roundResult.places.slice().sort();
        if (JSON.stringify(places) === JSON.stringify([1,2,3,4])) res.placesOk++;
        if (st.loser != null && st.players[st.loser].hand.some(c => SH.isShayeb(c))) res.loserHasShayeb++;
        if (!res.sample) res.sample = { places: st.roundResult.places, add: st.roundResult.add, loser: st.loser };
      } else res.stuck++;
    }
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
