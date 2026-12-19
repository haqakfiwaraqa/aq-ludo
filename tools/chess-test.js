const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const C = window.Chess;
    const res = { startMoves: null, games: [], illegal: 0 };
    const st = C.createGame();
    res.startMoves = C.legalMoves(st, 'w').length;   // لازم 20
    // مباريات كاملة: عشوائي ضد الكمبيوتر
    for (let g = 0; g < 6; g++) {
      const s2 = C.createGame();
      let guard = 0;
      while (s2.phase === 'play' && guard++ < 400) {
        const color = s2.turn;
        let mv;
        if (color === 'b') mv = C.bestMove(s2, 'b', 1);
        else { const ms = C.legalMoves(s2, 'w'); mv = ms[Math.floor(Math.random()*ms.length)]; }
        if (!mv) break;
        C.playMove(s2, mv);
      }
      res.games.push({ moves: s2.history.length, result: s2.result, winner: s2.winner, guard });
    }
    // اختبار كش مات سريع (سكولارز مات)
    const m = C.createGame();
    const seq = [[52,36],[12,28],[57,42],[3,39],[56,55],[39,53]];
    // f3 e5 g4 Qh4#
    const mvSeq = [];
    function find(s, from, to) { return C.legalMoves(s).filter(x=>x.from===from&&x.to===to)[0]; }
    const steps = [[52,36],[12,28],[53,37],[3,39],[56,55],[39,60]];
    for (const [f,t] of steps) { const mv = find(m, f, t); if (mv) C.playMove(m, mv); }
    res.scholars = { result: m.result, winner: m.winner };
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
