const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
const OUT = '/downloads/';
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((av) => localStorage.setItem('aq_friends', JSON.stringify([
    { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }])), AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; }
    AQ.startLocal();
  }, AV, NAMES);
  // لعب حقيقي بالمحرك لحد الفوز (من غير أنيميشن عشان يخلص بسرعة)
  const res = await p.evaluate(() => {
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
    return { winner: st.winner, turns: n, homes: st.players.map(p => p.tokens.filter(t => t.pos === 56).length) };
  });
  console.log('WIN', JSON.stringify(res));
  await sleep(1200);
  await p.screenshot({ path: OUT + 'aq-4-win.png' });
  // شاشة الصوت
  await p.evaluate(() => { AQ.S.win = null; AQ.S.sheetMode = 'audio'; AQ.S.sheet = true; AQ.render(); });
  await sleep(600);
  await p.screenshot({ path: OUT + 'aq-5-sound.png' });
  // شاشة القواعد
  await p.evaluate(() => { AQ.S.sheetMode = 'rules'; AQ.S.sheet = true; AQ.renderSheet(); });
  await sleep(500);
  await p.screenshot({ path: OUT + 'aq-8-rules.png' });
  await b.close();
})();
