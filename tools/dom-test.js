const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const out = await p.evaluate(() => {
    const D = window.Domino;
    const res = { games: 0, rounds: 0, outs: 0, blocked: 0, draws: 0, pile4: null, stuck: 0 };
    for (let g = 0; g < 60; g++) {
      const st = D.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
      if (g === 0) res.pile4 = st.pile.length;
      let guard = 0;
      while (st.phase === 'play' && guard++ < 400) {
        const moves = D.moves(st);
        if (!moves.length) {
          if (st.pile.length) { const r = D.draw(st); res.draws++; if (!r) { res.stuck++; break; } }
          else { res.stuck++; break; }
          continue;
        }
        D.play(st, moves[0].i, moves[0].side);
      }
      res.games++;
      if (st.roundResult) { res.rounds++; if (st.roundResult.how === 'out') res.outs++; else res.blocked++; }
    }
    // اختبار الكوم: ٣ لاعيبة على نفس المحرك
    const st2 = D.createGame([{name:'أ'},{name:'ب'},{name:'ج'},{name:'د'}]);
    st2.pile = [[0,1],[2,3],[4,5],[6,6]].map(x=>x.slice());
    st2.players[0].tiles = [[1,1]];
    st2.players[1].tiles = [[1,2]];
    st2.players[2].tiles = [[2,2]];
    st2.players[3].tiles = [[3,3]];
    st2.chain = [[1,1]];
    st2.turn = 1; st2.needDraw = false;
    const adv = D.advance(st2);
    const dr = st2.needDraw ? D.draw(st2) : null;
    res.pileTest = { adv: adv, needDraw: st2.needDraw, draw: dr && dr.type, pileLeft: st2.pile.length, hand: st2.players[st2.turn].tiles.length };
    return res;
  });
  console.log(JSON.stringify(out));
  await b.close();
})();
