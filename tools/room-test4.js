const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars'] });
  try {
    const A = await b.newPage(); A.on('pageerror', e => console.log('ERR-A', e.message)); await A.setViewport({ width: 400, height: 800 });
    await A.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(800);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await b.newPage(); B.on('pageerror', e => console.log('ERR-B', e.message)); await B.setViewport({ width: 400, height: 800 });
    await B.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(600);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(500);
    const hadBtn = await A.evaluate(() => !!document.querySelector('[data-act="start-online"]'));
    await A.evaluate(() => { AQ.act('start-online'); });
    console.log('hadBtn', hadBtn);
    await sleep(1200);
    // خلي الدور على صاحب المكان 0 وابعت الحالة
    await A.evaluate(() => { AQ.S.game.turn = 0; AQ.S.game.chain = []; AQ.pushState(); AQ.render(); });
    await sleep(600);
    const bTurn = await B.evaluate(() => AQ.S.game && AQ.S.game.turn);
    const dbg = await A.evaluate(() => {
      const st = AQ.S.game;
      const info = { mode: AQ.S.mode, seat: AQ.S.online && AQ.S.online.seat, spec: AQ.S.online && AQ.S.online.spectator,
        turn: st.turn, playable: document.querySelectorAll('.dt.playable').length };
      const el = document.querySelector('.dt.playable');
      if (el) el.click();
      info.after = AQ.S.game.chain.length; info.view = AQ.S.view; info.dts = document.querySelectorAll('.dt').length; info.html = (document.querySelector('.board')||document.body).className; info.head = document.body.innerHTML.slice(0,180).replace(/\s+/g,' ');
      return info;
    });
    console.log('DBG', JSON.stringify(dbg));
    await sleep(900);
    const aChain = await A.evaluate(() => AQ.S.game.chain.length);
    const bChain = await B.evaluate(() => AQ.S.game.chain.length);
    const bTurn2 = await B.evaluate(() => AQ.S.game.turn);
    console.log(JSON.stringify({ code, bTurn, aChain, bChain, bTurn2 }));
  } catch (e) { console.log('ERR', e.message); }
  await b.close();
})();
