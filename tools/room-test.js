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
    await p.evaluate((n, av, idx) => {
      AQ.S.players[0].name = n; AQ.S.players[0].avatar = av[idx];
      AQ.render();
    }, name, AV, i);
    return p;
  }
  const A = await page('حسام', 0);
  await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
  await sleep(900);
  const code = await A.evaluate(() => AQ.S.online && AQ.S.online.code);
  console.log('code', code);

  const B = await page('مروان', 1);
  await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
  await sleep(800);
  await B.evaluate(() => { AQ.onlineSend({ type: 'claim', seat: 1, name: AQ.S.players[0].name, avatar: AQ.S.players[0].avatar, gender: 'm' }); });
  await sleep(600);

  const C = await page('نور', 2);
  await C.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
  await sleep(800);
  const seatC = await C.evaluate(() => AQ.S.online.seat);
  const seats = await A.evaluate(() => AQ.S.online.seats.map(s => s && s.name));
  const watch = await A.evaluate(() => AQ.S.online.watching);
  console.log('A seats', JSON.stringify(seats), 'watching', JSON.stringify(watch), 'C seat', seatC);

  // ابدأ
  await A.evaluate(() => { const e = document.querySelector('[data-act="start-online"]'); if (e) e.click(); });
  await sleep(1500);
  const aG = await A.evaluate(() => !!AQ.S.game);
  const bG = await B.evaluate(() => !!AQ.S.game && AQ.S.game.players.map(p => p.tiles.length));
  const cG = await C.evaluate(() => ({ game: !!AQ.S.game, spec: AQ.S.online.spectator }));
  console.log('after start', JSON.stringify({ aG, bG, cG }));

  // لعب من A (الدور؟)
  const turn0 = await A.evaluate(() => AQ.S.game.turn);
  const before = await A.evaluate(() => AQ.S.game.chain.length);
  await A.evaluate(() => {
    const st = AQ.S.game;
    const t = st.players[st.turn].tiles;
    const el = document.querySelector('.dt.playable[data-tile="0"]');
    if (el) el.click();
  });
  await sleep(900);
  const afterB = await B.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn }));
  console.log('move', JSON.stringify({ turn0, before, afterB }));

  // المتفرج بيحاول يلعب
  await C.evaluate(() => { const e = document.querySelector('.dt.playable'); if (e) e.click(); });
  await sleep(500);
  const afterC = await A.evaluate(() => AQ.S.game.chain.length);
  console.log('spectator blocked', afterC === afterB.chain);
  await b.close();
})();
