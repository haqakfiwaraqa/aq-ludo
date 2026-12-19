const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });
  async function page(name, i, dpr) {
    const p = await b.newPage();
    p.on('pageerror', e => console.log('PAGEERR', name, e.message));
    await p.setViewport({ width: 440, height: 920, deviceScaleFactor: dpr || 1 });
    await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await p.evaluate((n, av, idx) => { AQ.S.players[0].name = n; AQ.S.players[0].avatar = av[idx]; AQ.render(); }, name, AV, i);
    return p;
  }
  const A = await page('حسام', 0, 2);
  await A.evaluate(() => { AQ.S.activeGame = 'chess'; AQ.connectOnline('create'); });
  await sleep(900);
  const code = await A.evaluate(() => AQ.S.online.code);
  const B = await page('مروان', 1, 2);
  await B.evaluate((c) => { AQ.S.activeGame = 'chess'; AQ.connectOnline('join', c); }, code);
  await sleep(700);
  await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: AQ.S.players[0].name, avatar: AQ.S.players[0].avatar, gender: 'm' }));
  await sleep(500);
  const C = await page('نور', 2, 2);
  await C.evaluate((c) => { AQ.S.activeGame = 'chess'; AQ.connectOnline('join', c); }, code);
  await sleep(800);
  await A.screenshot({ path: '/downloads/room-1-seats.png' });

  await A.evaluate(() => { const e = document.querySelector('[data-act="start-online"]'); if (e) e.click(); });
  await sleep(1400);
  // A (أبيض) يلعب e2-e4
  await A.evaluate(() => {
    const e1 = document.querySelector('.sq[data-sq="52"]'); if (e1) e1.click();
    setTimeout(() => { const e2 = document.querySelector('.sq[data-sq="36"]'); if (e2) e2.click(); }, 200);
  });
  await sleep(1200);
  const aBoard = await A.evaluate(() => AQ.S.game.board[36] && AQ.S.game.board[36].t);
  const bBoard = await B.evaluate(() => AQ.S.game && AQ.S.game.board[36] && AQ.S.game.board[36].t);
  const cBoard = await C.evaluate(() => AQ.S.game && AQ.S.game.board[36] && AQ.S.game.board[36].t);
  console.log(JSON.stringify({ code, aBoard, bBoard, cBoard, cSpec: await C.evaluate(() => AQ.S.online.spectator) }));
  await B.screenshot({ path: '/downloads/room-2-guest.png' });
  await C.screenshot({ path: '/downloads/room-3-watch.png' });
  await b.close();
})();
