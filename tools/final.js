const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((av) => localStorage.setItem('aq_friends', JSON.stringify([
    { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }])), AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = names[i] === 'نور' ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES);
  await sleep(600);
  await p.screenshot({ path: '/downloads/aq-1-home.png' });
  await p.evaluate(() => AQ.startLocal());
  await p.evaluate(() => { let s = 20241218; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; AQ.S.speed = 4; });
  for (let i = 0; i < 130; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, busy: AQ.S.busy, out: AQ.S.game.players.reduce((a, pl) => a + pl.tokens.filter(t => t.pos >= 0 && t.pos < 56).length, 0) }));
    if (st.out >= 8 && st.phase === 'roll' && !st.busy) break;
    if (st.phase === 'roll' && !st.busy) { await p.evaluate(() => AQ.doRoll()); await sleep(300); }
    else if (st.phase === 'move') {
      const id = await p.evaluate(() => { const sc = m => m.type === 'home' ? 300 : (m.type === 'exit' ? 200 : m.to); const ms = AQ.S.game.moves.slice().sort((a, b) => sc(b) - sc(a)); return ms.length ? ms[0].tokenId : null; });
      if (id) await p.evaluate(id => AQ.onToken(id), id);
      await sleep(320);
    } else await sleep(140);
  }
  console.log('BOARD', JSON.stringify(await p.evaluate(() => ({ out: AQ.S.game.players.map(x => x.tokens.filter(t => t.pos >= 0 && t.pos < 56).length), homes: AQ.S.game.players.map(x => x.tokens.filter(t => t.pos === 56).length) }))));
  await sleep(300);
  await p.screenshot({ path: '/downloads/aq-3-board.png' });
  await b.close();
})();
