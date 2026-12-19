const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  async function mk(i, url) {
    const p = await b.newPage();
    await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate((av, nm, i) => {
      AQ.S.players[0].name = nm; AQ.S.players[0].avatar = av;
      AQ.S.players[0].gender = (nm === 'نور') ? 'f' : 'm';
    }, AV[i], NAMES[i], i);
    return p;
  }
  const host = await mk(0, 'http://localhost:4173/');
  await host.click('[data-act="mode-room"]');
  await sleep(800);
  const code = await host.evaluate(() => AQ.S.online && AQ.S.online.code);
  console.log('CODE', code);
  const guests = [];
  for (let i = 1; i <= 3; i++) {
    const g = await mk(i, 'http://localhost:4173/?code=' + code);
    await g.click('[data-act="mode-room"]');
    await sleep(500);
    guests.push(g);
  }
  await sleep(700);
  await host.screenshot({ path: '/downloads/aq-6-room.png' });
  console.log('ROOM', JSON.stringify(await host.evaluate(() => AQ.S.online.seats.map(s => s && s.name))));
  await host.click('[data-act="start-online"]');
  await sleep(1000);
  const all = [host, ...guests];
  for (let t = 0; t < 40; t++) {
    let acted = false;
    for (const pg of all) {
      const st = await pg.evaluate(() => ({ turn: AQ.S.game && AQ.S.game.turn, seat: AQ.S.online && AQ.S.online.seat, phase: AQ.S.game && AQ.S.game.phase, moves: (AQ.S.game && AQ.S.game.moves || []).map(m => m.tokenId), busy: AQ.S.busy }));
      if (st.turn === st.seat && !st.busy) {
        if (st.phase === 'roll') { await pg.evaluate(() => AQ.doRoll()); acted = true; await sleep(760); }
        else if (st.phase === 'move' && st.moves.length) { await pg.evaluate(id => AQ.onToken(id), st.moves[0]); acted = true; await sleep(620); }
      }
    }
    if (!acted) await sleep(250);
  }
  console.log('STATE', JSON.stringify(await host.evaluate(() => ({ turn: AQ.S.game.turn, out: AQ.S.game.players.map(p => p.tokens.filter(t => t.pos >= 0 && t.pos < 56).length) }))));
  await host.screenshot({ path: '/downloads/aq-7-online-board.png' });
  await b.close();
  console.log('done');
})();
