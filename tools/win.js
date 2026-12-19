const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  console.log('launch');
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  console.log('page');
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  console.log('goto');
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded', timeout: 15000 });
  await sleep(800);
  console.log('eval');
  const res = await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; }
    AQ.startLocal();
    const E = window.LudoEngine, st = AQ.S.game;
    let n = 0;
    while (!st.winner && n < 5000) {
      n++;
      E.roll(st, Math.random);
      if (st.phase === 'move' && st.moves.length) {
        const ms = st.moves.slice().sort((a, b) => b.to - a.to);
        E.applyMove(st, ms[0].tokenId, Math.random);
      }
    }
    AQ.S.win = null;
    AQ.finishGame();
    return { winner: st.winner, turns: n, homes: st.players.map(x => x.tokens.filter(t => t.pos === 56).length) };
  }, AV, NAMES);
  console.log('WIN', JSON.stringify(res));
  await sleep(1500);
  await p.screenshot({ path: '/downloads/aq-4-win.png' });
  console.log('shot1');
  await p.evaluate(() => { AQ.S.win = null; AQ.S.sheetMode = 'audio'; AQ.S.sheet = true; AQ.render(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/aq-5-sound.png' });
  console.log('shot2');
  await b.close();
  console.log('done');
})();
