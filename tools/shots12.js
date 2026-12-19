const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });
  try {
    const p = await b.newPage();
    await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
    await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate((av) => { AQ.S.players[0].name = 'حسام'; AQ.S.players[0].avatar = av[0]; AQ.render(); }, AV);
    await sleep(400);
    await p.evaluate(() => { AQ.S.activeGame = 'chess'; window.Chess.start(); });
    await sleep(500);
    await p.screenshot({ path: '/downloads/ch-4-pick.png' });

    // غرفة: الأصحاب يختاروا مقاعد والمتفرجين
    const A = p;
    await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await b.newPage();
    await B.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
    await B.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await B.evaluate((c) => { AQ.S.players[0].name = 'مروان'; AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(600);
    await A.evaluate(() => { const e = document.querySelector('[data-act="claim-seat"][data-seat="2"]'); if (e) e.click(); });
    await sleep(500);
    await A.screenshot({ path: '/downloads/room-1-seats.png' });
    console.log('ROOM', code);
  } catch (e) { console.log('ERR', e.message); }
  await b.close();
})();
