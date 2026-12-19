const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((av) => localStorage.setItem('aq_friends', JSON.stringify([
    { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }])), AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names) => {
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = names[i] === 'نور' ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES);
  await sleep(500);
  await p.evaluate(() => { AQ.S.activeGame = 'chess'; window.Chess.start(); });
  await sleep(700);
  await p.screenshot({ path: '/downloads/ch-0-board.png' });

  // اختار قطعة عشان يبان التحديد
  await p.evaluate(() => { const e = document.querySelector('.sq[data-sq="52"]'); if (e) e.click(); });
  await sleep(400);
  await p.screenshot({ path: '/downloads/ch-1-select.png' });

  let mid = false;
  for (let i = 0; i < 40; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking, moves: AQ.S.game.history.length }));
    if (st.phase !== 'play') break;
    if (st.turn === 'w' && !st.thinking) {
      await p.evaluate(() => {
        const C = window.Chess, st = AQ.S.game;
        const mv = C.bestMove(st, 'w', 1);
        if (!mv) return;
        const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
        if (a) a.click();
        setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 120);
      });
      await sleep(900);
    } else await sleep(400);
    if (!mid && st.moves > 8) { await p.screenshot({ path: '/downloads/ch-2-play.png' }); mid = true; }
  }
  const info = await p.evaluate(() => ({ phase: AQ.S.game.phase, result: AQ.S.game.result, winner: AQ.S.game.winner, moves: AQ.S.game.history.length }));
  console.log('CHESS', JSON.stringify(info));
  await sleep(400);
  await p.screenshot({ path: '/downloads/ch-3-over.png' });
  await b.close();
})();
