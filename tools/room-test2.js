const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars'] });
  async function page(name, i) {
    const p = await b.newPage();
    p.on('pageerror', e => console.log('PAGEERR', name, e.message));
    await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 1 });
    await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
    await p.evaluate((n, av, idx) => { AQ.S.players[0].name = n; AQ.S.players[0].avatar = av[idx]; AQ.render(); }, name, AV, i);
    return p;
  }
  const A = await page('حسام', 0);
  await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
  await sleep(900);
  const code = await A.evaluate(() => AQ.S.online.code);

  const B = await page('مروان', 1);
  await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
  await sleep(700);
  const bSeatBefore = await B.evaluate(() => AQ.S.online.seat);
  await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: AQ.S.players[0].name, avatar: AQ.S.players[0].avatar, gender: 'm' }));
  await sleep(500);
  const bSeatAfter = await B.evaluate(() => AQ.S.online.seat);

  const C = await page('نور', 2);
  await C.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
  await sleep(700);
  const cSeat = await C.evaluate(() => AQ.S.online.seat);
  const seats = await A.evaluate(() => AQ.S.online.seats.map(s => s && s.name));
  const watching = await A.evaluate(() => AQ.S.online.watching);
  console.log(JSON.stringify({ code, bSeatBefore, bSeatAfter, cSeat, seats, watching }));

  await A.evaluate(() => { const e = document.querySelector('[data-act="start-online"]'); if (e) e.click(); });
  await sleep(1600);
  const turn = await A.evaluate(() => AQ.S.game && AQ.S.game.turn);
  const seatOfTurn = turn;
  const who = seatOfTurn === 0 ? A : (seatOfTurn === 1 ? B : C);
  const before = await A.evaluate(() => AQ.S.game.chain.length);
  await who.evaluate(() => {
    const st = AQ.S.game;
    const idx = st.players[st.turn].tiles.map((c, i) => i).filter(i => {
      const D = window.Domino, e = D.ends(st);
      const t = st.players[st.turn].tiles[i];
      if (!e) return true;
      return t[0] === e.left || t[1] === e.left || t[0] === e.right || t[1] === e.right;
    })[0];
    const el = document.querySelector('.dt.playable[data-tile="' + idx + '"]');
    if (el) el.click();
  });
  await sleep(900);
  const afterA = await A.evaluate(() => AQ.S.game.chain.length);
  const afterB2 = await B.evaluate(() => AQ.S.game.chain.length);
  const afterC = await C.evaluate(() => AQ.S.game.chain.length);
  console.log(JSON.stringify({ turn, before, afterA, afterB2, afterC }));

  // متفرج ياخد مكان لاعب بعد ما الجولة تخلص
  await C.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, takeover: true, name: 'نور', gender: 'f' }));
  await sleep(700);
  const bLost = await B.evaluate(() => ({ seat: AQ.S.online.seat, spec: AQ.S.online.spectator }));
  const cNow = await C.evaluate(() => AQ.S.online.seat);
  console.log(JSON.stringify({ bLost, cNow }));
  await b.close();
})();
