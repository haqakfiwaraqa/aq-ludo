const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const C = window.Chess;
    const st = C.createGame();
    const steps = [[52,36],[12,28],[61,34],[1,18],[59,31],[6,21],[31,13]]; // e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7#
    const log = [];
    for (const [f,t] of steps) {
      const mv = C.legalMoves(st).filter(x=>x.from===f&&x.to===t)[0];
      if (!mv) { log.push('no move ' + f + '->' + t); break; }
      C.playMove(st, mv);
      log.push(st.turn + ' ' + (st.result || 'ok'));
    }
    return { log, result: st.result, winner: st.winner };
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
