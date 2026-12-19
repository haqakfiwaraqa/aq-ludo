const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const CB = window.Cards; const log = [];
    const st = CB.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
    CB.bid(st, 0); CB.autoDiscard(st);
    log.push('start hands=' + st.players.map(x=>x.hand.length).join(',') + ' trump=' + st.trump + ' buyer=' + st.buyer);
    let n = 0;
    while (st.phase === 'play' && n++ < 60) {
      const me = st.players[st.turn];
      const legal = me.hand.map((c,i)=>i).filter(i=>CB.legal(st,i));
      if (!legal.length) { log.push('STUCK turn=' + st.turn + ' trick=' + st.trick.length + ' hands=' + st.players.map(x=>x.hand.length).join(',')); break; }
      const before = st.trick.length;
      CB.playCard(st, legal[0]);
      if (st.trick.length === 0 && before === 3) log.push('trick done, tricksWon=' + st.tricksWon.join(',') + ' hands=' + st.players.map(x=>x.hand.length).join(','));
    }
    log.push('end phase=' + st.phase + ' hands=' + st.players.map(x=>x.hand.length).join(',') + ' tricksWon=' + st.tricksWon.join(',') + ' points=' + st.points.join(','));
    log.push('rr=' + JSON.stringify(st.roundResult));
    return log;
  });
  console.log(out.join('\n'));
  await b.close();
})();
