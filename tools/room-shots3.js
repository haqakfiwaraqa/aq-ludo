const puppeteer = require('puppeteer-core');
const WebSocket = require('ws');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb'] });
  try {
    const A = await b.newPage();
    await A.setViewport({ width: 430, height: 900, deviceScaleFactor: 1 });
    await A.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await A.evaluate(() => { AQ.S.players = [{ name: 'حسام', gender: 'm', avatar: null }]; AQ.S.activeGame = 'chess'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const ws = new WebSocket('ws://localhost:4173/ws');
    await new Promise(r => ws.on('open', r));
    ws.send(JSON.stringify({ type: 'join', code, name: 'مروان', gender: 'm' }));
    await sleep(350);
    ws.send(JSON.stringify({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 2, name: 'حسام', gender: 'm' }));
    await sleep(700);
    await A.screenshot({ path: '/downloads/room-2-seats.png' });
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1300);
    const pi = await A.evaluate(() => AQ.S.online.pi);
    // مروان (pi 0) هو الأبيض — لو حسام أبيض نلعب من الصفحة
    if (pi !== 0) {
      await A.evaluate(() => { document.querySelector('.sq[data-sq="52"]').click(); });
      await sleep(250);
      await A.evaluate(() => { document.querySelector('.sq[data-sq="36"]').click(); });
    } else {
      ws.send(JSON.stringify({ type: 'gmove', payload: { method: 'applyMove', args: [52, 36] } }));
    }
    await sleep(1100);
    const st = await A.evaluate(() => ({ h: (AQ.S.game.history || []).length, turn: AQ.S.game.turn, pi: AQ.S.online.pi }));
    await A.bringToFront();
    await sleep(300);
    await A.screenshot({ path: '/downloads/room-3-chess.png' });
    console.log('ok', JSON.stringify(st));
    ws.close();
  } catch (e) { console.log('ERR', e.message); }
  await b.close();
})();
