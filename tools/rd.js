const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const R = window.Rami;
    const st = R.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
    const log = [];
    for (let i = 0; i < 60; i++) {
      const me = st.players[st.turn];
      const dr = R.draw(st, false);
      const disc = R.discardCard(st, Math.max(0, me.hand.length - 1));
      if (i < 6 || i % 10 === 0) log.push(i + ' phase=' + st.phase + ' turn=' + st.turn + ' hand=' + me.hand.length + ' stock=' + st.stock.length + ' discard=' + st.discard.length + ' draw=' + (dr && dr.type) + ' disc=' + (disc && disc.type));
      if (st.phase === 'round-over' || st.phase === 'over') { log.push('END at ' + i); break; }
    }
    log.push('final hands=' + st.players.map(p=>p.hand.length).join(',') + ' stock=' + st.stock.length);
    return log;
  });
  console.log(out.join('\n'));
  await b.close();
})();
