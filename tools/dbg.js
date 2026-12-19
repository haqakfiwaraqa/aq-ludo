const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const CB = window.Cards; const log = [];
    const st = CB.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
    log.push('phase=' + st.phase + ' bidTurn=' + st.bidTurn + ' hands=' + st.players.map(p=>p.hand.length).join(',') + ' dead=' + st.dead.length);
    log.push('bid=' + JSON.stringify(CB.bid(st, 0)));
    log.push('after bid phase=' + st.phase + ' hands=' + st.players.map(p=>p.hand.length).join(','));
    log.push('discard=' + JSON.stringify(CB.autoDiscard(st)));
    log.push('phase=' + st.phase + ' hands=' + st.players.map(p=>p.hand.length).join(','));
    let n = 0;
    while (st.phase === 'play' && n++ < 40) {
      const legal = st.players[st.turn].hand.map((c,i)=>i).filter(i=>CB.legal(st,i));
      if (!legal.length) { log.push('stuck turn=' + st.turn); break; }
      const r = CB.playCard(st, legal[0]);
      log.push('play t=' + st.turn + ' r=' + (r && r.type) + ' phase=' + st.phase);
    }
    log.push('end phase=' + st.phase + ' rr=' + JSON.stringify(st.roundResult));
    return log;
  });
  console.log(out.join('\n'));
  await b.close();
})();
