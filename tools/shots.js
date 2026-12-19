const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
const OUT = '/downloads/';

(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars']
  });

  async function newPage() {
    const p = await b.newPage();
    await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
    await p.evaluateOnNewDocument((av, names) => {
      localStorage.setItem('aq_friends', JSON.stringify([
        { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }
      ]));
      window.__AV = av; window.__NAMES = names;
    }, AV, NAMES);
    await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate((av, names) => {
      for (let i = 0; i < 4; i++) { window.AQ.S.players[i].name = names[i]; window.AQ.S.players[i].avatar = av[i]; }
    }, AV, NAMES);
    await sleep(350);
    return p;
  }

  // ---------- 1) الرئيسية ----------
  let p = await newPage();
  await p.evaluate(() => window.AQ.render());
  await sleep(500);
  await p.screenshot({ path: OUT + 'aq-1-home.png' });

  // ---------- 2) اللاعيبة ----------
  await p.click('[data-act="mode-local"]');
  await sleep(600);
  await p.screenshot({ path: OUT + 'aq-2-players.png' });

  // ---------- 3) الطاولة وسط اللعب ----------
  await p.click('[data-act="start-local"]');
  await sleep(500);
  // بذرة نرد بتخلي اللعبة تمشي حلو
  await p.evaluate(() => {
    let s = 12345;
    window.AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    window.AQ.S.speed = 2.2;
  });
  let shot = false;
  for (let i = 0; i < 90; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, moves: (AQ.S.game.moves || []).map(m => m.tokenId), winner: AQ.S.game.winner, busy: AQ.S.busy, out: AQ.S.game.players.reduce((a, pl) => a + pl.tokens.filter(t => t.pos >= 0 && t.pos < 56).length, 0) }));
    if (st.winner) break;
    if (!shot && st.out >= 6 && st.phase === 'move') {
      await sleep(200);
      await p.screenshot({ path: OUT + 'aq-3-board.png' });
      shot = true;
    }
    if (st.phase === 'roll') { await p.evaluate(() => AQ.doRoll()); await sleep(420); }
    else if (st.phase === 'move' && st.moves.length) {
      const id = st.moves[Math.floor(Math.random() * st.moves.length)];
      await p.evaluate(id => AQ.onToken(id), id);
      await sleep(420);
    } else await sleep(160);
  }
  const mid = await p.evaluate(() => ({ out: AQ.S.game.players.map(pl => pl.tokens.filter(t => t.pos >= 0 && t.pos < 56).length), homes: AQ.S.game.players.map(pl => pl.tokens.filter(t => t.pos === 56).length) }));
  console.log('MID', JSON.stringify(mid), 'shot?', shot);
  if (!shot) await p.screenshot({ path: OUT + 'aq-3-board.png' });

  // ---------- 4) الفوز ----------
  for (let i = 0; i < 400; i++) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, moves: (AQ.S.game.moves || []).map(m => m.tokenId), winner: AQ.S.game.winner }));
    if (st.winner) break;
    if (st.phase === 'roll') { await p.evaluate(() => AQ.doRoll()); await sleep(120); }
    else if (st.phase === 'move' && st.moves.length) {
      const id = await p.evaluate(() => {
        const st = AQ.S.game, ms = st.moves.slice().sort((a, b) => b.to - a.to);
        return ms[0].tokenId;
      });
      await p.evaluate(id => AQ.onToken(id), id);
      await sleep(140);
    } else await sleep(80);
  }
  await sleep(900);
  const win = await p.evaluate(() => ({ winner: AQ.S.game.winner, win: !!AQ.S.win }));
  console.log('WIN', JSON.stringify(win));
  await p.screenshot({ path: OUT + 'aq-4-win.png' });

  // ---------- 5) شاشة الصوت ----------
  await p.evaluate(() => { AQ.S.win = null; AQ.S.sheetMode = 'audio'; AQ.S.sheet = true; AQ.renderSheet(); });
  await sleep(500);
  await p.screenshot({ path: OUT + 'aq-5-sound.png' });
  await p.close();

  // ---------- 6) الغرفة بكود (٤ موبايلات) ----------
  const host = await newPage();
  await host.evaluate(() => AQ.render());
  await host.click('[data-act="mode-room"]');
  await sleep(900);
  const code = await host.evaluate(() => AQ.S.online && AQ.S.online.code);
  console.log('CODE', code);
  const guests = [];
  for (let i = 1; i <= 3; i++) {
    const g = await b.newPage();
    await g.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
    await g.evaluateOnNewDocument(() => localStorage.setItem('aq_friends', '[]'));
    await g.goto('http://localhost:4173/?code=' + code, { waitUntil: 'networkidle0' });
    await g.evaluate(() => document.fonts.ready);
    await g.evaluate((av, nm, i) => { window.AQ.S.players[0].name = nm; window.AQ.S.players[0].avatar = av; window.AQ.S.players[0].gender = i === 2 ? 'f' : 'm'; }, AV[i], NAMES[i], i);
    await g.click('[data-act="mode-room"]');
    await sleep(700);
    guests.push(g);
  }
  await sleep(600);
  await host.screenshot({ path: OUT + 'aq-6-room.png' });
  const roomState = await host.evaluate(() => ({ code: AQ.S.online.code, seats: AQ.S.online.seats.map(s => s && s.name) }));
  console.log('ROOM', JSON.stringify(roomState));

  // ابدأ اللعب + كم دور أونلاين حقيقي
  await host.click('[data-act="start-online"]');
  await sleep(1200);
  const all = [host, ...guests];
  for (let t = 0; t < 24; t++) {
    let acted = false;
    for (const pg of all) {
      const st = await pg.evaluate(() => ({ turn: AQ.S.game && AQ.S.game.turn, seat: AQ.S.online && AQ.S.online.seat, phase: AQ.S.game && AQ.S.game.phase, moves: (AQ.S.game && AQ.S.game.moves || []).map(m => m.tokenId) }));
      if (st.turn === st.seat) {
        if (st.phase === 'roll') { await pg.evaluate(() => AQ.doRoll()); acted = true; await sleep(900); }
        else if (st.phase === 'move' && st.moves.length) { await pg.evaluate(id => AQ.onToken(id), st.moves[0]); acted = true; await sleep(700); }
      }
    }
    if (!acted) await sleep(400);
  }
  const onlineMid = await host.evaluate(() => ({ phase: AQ.S.game.phase, out: AQ.S.game.players.map(pl => pl.tokens.filter(t => t.pos >= 0 && t.pos < 56).length) }));
  console.log('ONLINE', JSON.stringify(onlineMid));
  await host.screenshot({ path: OUT + 'aq-7-online-board.png' });
  await b.close();
})();
