const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] });
  try {
    const A = await b.newPage(); await A.setViewport({ width: 440, height: 920, deviceScaleFactor: 1 });
    await A.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await A.evaluate(() => { AQ.S.players = [{ name: 'حسام', gender: 'm', avatar: null }]; AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await b.newPage(); await B.setViewport({ width: 390, height: 800, deviceScaleFactor: 1 });
    await B.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await B.evaluate((c) => { AQ.S.players = [{ name: 'مروان', gender: 'm', avatar: null }]; AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(500);
    await B.close();
    await sleep(300);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(800);
    await A.bringToFront(); await sleep(300); await A.screenshot({ path: '/downloads/room-1-seats.png', captureBeyondViewport: false });
    console.log('ok', code);
  } catch (e) { console.log('ERR', e.message); }
  await b.close();
})();
