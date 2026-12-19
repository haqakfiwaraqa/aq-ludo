const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({ width: 430, height: 900 });
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const games = ['domino','cards','tarnib','rami','shayeb','tug','basra'];
  const res = await p.evaluate((games) => {
    const out = {};
    games.forEach(g => {
      try {
        AQ.S.players = [{name:'أ',gender:'m'},{name:'ب',gender:'m'},{name:'ج',gender:'m'},{name:'د',gender:'m'}];
        AQ.S.activeGame = g; AQ.S.mode = 'online';
        AQ.S.online = { seat: 0, pi: 0, spectator: false, host: false };
        const M = window[{domino:'Domino',cards:'Cards',tarnib:'Tarnib',rami:'Rami',shayeb:'Shayeb',tug:'Tug',basra:'Basra'}[g]];
        AQ.S.mode = 'local';
        M.start();
        AQ.S.mode = 'online';
        const st = AQ.S.game;
        st.players.forEach((pl, i) => {
          if (i === 0) return;
          if (pl.hand) pl.hand = pl.hand.map(() => null);
          if (pl.tiles) pl.tiles = pl.tiles.map(() => null);
        });
        var hid = ['stock','deck','talon'];
        if (g === 'domino') hid.push('pile');
        hid.forEach(k => { if (Array.isArray(st[k])) st[k] = st[k].map(() => null); });
        AQ.S.view = 'board';
        AQ.render();
        out[g] = 'ok';
      } catch (e) { out[g] = 'ERR ' + e.message + ' @ ' + (e.stack||'').split('\n')[1]; }
    });
    return out;
  }, games);
  console.log(JSON.stringify(res, null, 1), 'pageerrors:', errs.length ? errs.slice(0,3) : 'none');
  await b.close();
})();
