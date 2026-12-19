const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  async function mk(i, url, dsf) {
    const p = await b.newPage();
    await p.setViewport({ width: 440, height: 920, deviceScaleFactor: dsf });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.evaluate((av, nm) => {
      AQ.S.players[0].name = nm; AQ.S.players[0].avatar = av;
      AQ.S.players[0].gender = (nm === 'نور') ? 'f' : 'm';
      AQ.render();
    }, AV[i], NAMES[i]);
    return p;
  }
  const host = await mk(0, 'http://localhost:4173/', 2);
  await host.click('[data-act="mode-room"]');
  await sleep(800);
  const code = await host.evaluate(() => AQ.S.online && AQ.S.online.code);
  console.log('CODE', code);
  const guests = [];
  for (let i = 1; i <= 3; i++) {
    const g = await mk(i, 'http://localhost:4173/?code=' + code, 1);
    await g.evaluate(() => document.querySelector('[data-act="mode-room"]').click());
    await sleep(450);
    guests.push(g);
  }
  await sleep(800);
  await host.screenshot({ path: '/downloads/aq-6-room.png' });
  console.log('ROOM', JSON.stringify(await host.evaluate(() => AQ.S.online.seats.map(s => s && s.name))));
  await host.evaluate(() => document.querySelector('[data-act="start-online"]').click());
  await sleep(1200);
  const all = [host, ...guests];
  for (let t = 0; t < 14; t++) {
    for (const pg of all) {
      const st = await pg.evaluate(() => ({ turn: AQ.S.game && AQ.S.game.turn, seat: AQ.S.online && AQ.S.online.seat, phase: AQ.S.game && AQ.S.game.phase, moves: (AQ.S.game && AQ.S.game.moves || []).map(m => m.tokenId), busy: AQ.S.busy }));
      if (st.turn === st.seat && !st.busy) {
        if (st.phase === 'roll') { await pg.evaluate(() => AQ.doRoll()); await sleep(780); }
        else if (st.phase === 'move' && st.moves.length) { await pg.evaluate(id => AQ.onToken(id), st.moves[0]); await sleep(650); }
      }
    }
  }
  console.log('STATE', JSON.stringify(await host.evaluate(() => ({ turn: AQ.S.game.turn, out: AQ.S.game.players.map(p => p.tokens.filter(t => t.pos >= 0 && t.pos < 56).length) }))));
  await host.screenshot({ path: '/downloads/aq-7-online-board.png' });
  console.log('done');
  await b.close();
})();
