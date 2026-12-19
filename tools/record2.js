const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
const GAME = process.argv[2] || 'domino';
const DIR = '/tmp/fr-' + GAME;
const SECS = +(process.argv[3] || 22);

(async () => {
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.mkdirSync(DIR, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
      '--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 540, height: 1128, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument((av) => {
    localStorage.setItem('aq_friends', JSON.stringify([
      { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }]));
  }, AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate((av, names, game) => {
    window.__sfx = [];
    window.__t0 = performance.now();
    const orig = AQ.sfx;
    AQ.sfx = function (n) { window.__sfx.push({ name: n, t: (performance.now() - window.__t0) / 1000 }); orig(n); };
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = names[i] === 'نور' ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES, GAME);
  await sleep(1200);

  const client = await p.target().createCDPSession();
  const frames = [];
  let t0 = Date.now();
  client.on('Page.screencastFrame', async (f) => {
    frames.push({ ts: (Date.now() - t0) / 1000, data: f.data });
    try { await client.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { }
  });
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 540, maxHeight: 1128, everyNthFrame: 1 });

  // ابدأ اللعبة
  await p.evaluate((game) => { AQ.S.activeGame = game; if (game === 'tarnib' || game === 'cards' || game === 'basra' || game === 'rami' || game === 'shayeb' || game === 'tug' || game === 'chess') { const G = game === 'tarnib' ? window.Tarnib : game === 'basra' ? window.Basra : game === 'rami' ? window.Rami : game === 'shayeb' ? window.Shayeb : game === 'tug' ? window.Tug : game === 'chess' ? window.Chess : window.Cards; G.start(); } else AQ.go('setup'); }, GAME);
  await sleep(1600);
  await p.evaluate(() => { let s = 909090; AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; AQ.S.speed = 1.8; });
  await p.evaluate(() => { const el = document.querySelector('[data-act="start-active"]'); if (el) el.click(); });
  await sleep(2200);

  const tPlay = Date.now();
  while (Date.now() - tPlay < SECS * 1000) {
    if (GAME === 'domino') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pending: AQ.S.pendingTile,
        playable: Array.from(document.querySelectorAll('.dt.playable')).map(e => +e.getAttribute('data-tile')) }));
      if (st.pending != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="side"][data-side="right"]'); if (e) e.click(); }); await sleep(500); continue; }
      if (st.playable.length) { await p.evaluate((i) => document.querySelector('.dt.playable[data-tile="' + i + '"]').click(), st.playable[0]); await sleep(900); }
      else await sleep(250);
      if (st.phase !== 'play') break;
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.pick != null) {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); });
        await sleep(700);
      } else if (st.phase === 'play' && st.ok.length) {
        await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]);
        await sleep(650);
      } else if (st.phase === 'play') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); });
        await sleep(550);
      } else await sleep(250);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase === 'draw' && st.cards) {
        await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); });
        await sleep(600);
      } else await sleep(240);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.pick != null) {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); });
        await sleep(700);
      } else if (st.phase === 'play' && st.ok.length) {
        await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]);
        await sleep(650);
      } else if (st.phase === 'play') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); });
        await sleep(550);
      } else await sleep(250);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
    for (let i = 0; i < 160; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase !== 'draw') break;
      if (st.cards) { await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); }); await sleep(300); }
      else await sleep(180);
    }
    await sleep(2000);
  } else if (GAME === 'rami') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase }));
      if (st.phase === 'draw') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="r-draw-stock"]'); if (e) e.click(); });
        await sleep(500);
      } else if (st.phase === 'discard') {
        const melded = await p.evaluate(() => {
          const R = window.Rami, st = AQ.S.game, me = st.players[st.turn];
          for (let a = 0; a < me.hand.length; a++)
            for (let b = a+1; b < me.hand.length; b++)
              for (let c = b+1; c < me.hand.length; c++)
                if (R.meldKind([me.hand[a], me.hand[b], me.hand[c]])) {
                  AQ.S.pick = [a, b, c]; AQ.render();
                  const el = document.querySelector('[data-act="r-meld"]');
                  if (el) { el.click(); return true; }
                }
          return false;
        });
        await sleep(melded ? 900 : 200);
        await p.evaluate(() => { const st = AQ.S.game; if (st.phase === 'discard') window.Rami.discard(st.players[st.turn].hand.length - 1); });
        await sleep(450);
      } else await sleep(220);
    } else if (GAME === 'basra') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase,
        hand: AQ.S.game.players[AQ.S.game.turn].hand.length }));
      if (st.phase === 'play' && st.hand) {
        await p.evaluate(() => {
          const B = window.Basra, st = AQ.S.game, me = st.players[st.turn];
          let best = 0, bestCap = -1;
          me.hand.forEach((c, i) => { const n = B.capturable(st, c).length; if (n > bestCap) { bestCap = n; best = i; } });
          const el = document.querySelector('.cc[data-bcard="' + best + '"]');
          if (el) el.click();
        });
        await sleep(620);
      } else await sleep(220);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.pick != null) {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); });
        await sleep(700);
      } else if (st.phase === 'play' && st.ok.length) {
        await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]);
        await sleep(650);
      } else if (st.phase === 'play') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); });
        await sleep(550);
      } else await sleep(250);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase === 'draw' && st.cards) {
        await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); });
        await sleep(600);
      } else await sleep(240);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.pick != null) {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); });
        await sleep(700);
      } else if (st.phase === 'play' && st.ok.length) {
        await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]);
        await sleep(650);
      } else if (st.phase === 'play') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); });
        await sleep(550);
      } else await sleep(250);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
    for (let i = 0; i < 160; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase !== 'draw') break;
      if (st.cards) { await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); }); await sleep(300); }
      else await sleep(180);
    }
    await sleep(2000);
  } else if (GAME === 'rami') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase }));
      if (st.phase === 'draw') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="r-draw-stock"]'); if (e) e.click(); });
        await sleep(500);
      } else if (st.phase === 'discard') {
        const melded = await p.evaluate(() => {
          const R = window.Rami, st = AQ.S.game, me = st.players[st.turn];
          for (let a = 0; a < me.hand.length; a++)
            for (let b = a+1; b < me.hand.length; b++)
              for (let c = b+1; c < me.hand.length; c++)
                if (R.meldKind([me.hand[a], me.hand[b], me.hand[c]])) {
                  AQ.S.pick = [a, b, c]; AQ.render();
                  const el = document.querySelector('[data-act="r-meld"]');
                  if (el) { el.click(); return true; }
                }
          return false;
        });
        await sleep(melded ? 900 : 200);
        await p.evaluate(() => { const st = AQ.S.game; if (st.phase === 'discard') window.Rami.discard(st.players[st.turn].hand.length - 1); });
        await sleep(450);
      } else await sleep(220);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.pick != null) {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); });
        await sleep(700);
      } else if (st.phase === 'play' && st.ok.length) {
        await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]);
        await sleep(650);
      } else if (st.phase === 'play') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); });
        await sleep(550);
      } else await sleep(250);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase === 'draw' && st.cards) {
        await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); });
        await sleep(600);
      } else await sleep(240);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.pick != null) {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); });
        await sleep(700);
      } else if (st.phase === 'play' && st.ok.length) {
        await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]);
        await sleep(650);
      } else if (st.phase === 'play') {
        await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); });
        await sleep(550);
      } else await sleep(250);
    } else if (GAME === 'chess') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase === 'play' && st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 220);
        });
        await sleep(1100);
      } else await sleep(320);
    } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
    for (let i = 0; i < 160; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase !== 'draw') break;
      if (st.cards) { await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); }); await sleep(300); }
      else await sleep(180);
    }
    await sleep(2000);
  } else if (GAME === 'rami') {
    for (let i = 0; i < 90; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase }));
      if (st.phase === 'draw') { await p.evaluate(() => { const e = document.querySelector('[data-act="r-draw-stock"]'); if (e) e.click(); }); await sleep(260); }
      else if (st.phase === 'discard') { await p.evaluate(() => { const st = AQ.S.game; if (st.phase === 'discard') window.Rami.discard(st.players[st.turn].hand.length - 1); }); await sleep(220); }
      else break;
    }
    await sleep(2200);
  } else if (GAME === 'basra') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, hand: AQ.S.game.players[AQ.S.game.turn].hand.length }));
      if (st.phase !== 'play' || !st.hand) break;
      await p.evaluate(() => {
        const B = window.Basra, st = AQ.S.game, me = st.players[st.turn];
        let best = 0, bestCap = -1;
        me.hand.forEach((c, i) => { const n = B.capturable(st, c).length; if (n > bestCap) { bestCap = n; best = i; } });
        const el = document.querySelector('.cc[data-bcard="' + best + '"]');
        if (el) el.click();
      });
      await sleep(380);
    }
    await sleep(2200);
  } else if (GAME === 'tarnib') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, bid: !!AQ.S.game.bid,
        playable: Array.from(document.querySelectorAll('.cc[data-tcard].playable')).map(e => +e.getAttribute('data-tcard')) }));
      if (st.phase === 'bid') {
        if (!st.bid) {
          await p.evaluate(() => { AQ.S.bidNum = 8; AQ.render(); });
          await sleep(300);
          await p.evaluate(() => { const e = document.querySelector('[data-act="t-bid"][data-suit="2"]'); if (e) e.click(); });
          await sleep(900);
        } else {
          await p.evaluate(() => { const e = document.querySelector('[data-act="t-pass"]'); if (e) e.click(); });
          await sleep(700);
        }
      } else if (st.playable.length) {
        await p.evaluate(() => document.querySelector('.cc[data-tcard].playable').click());
        await sleep(650);
      } else await sleep(250);
    } else if (GAME === 'cards') {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase,
        playable: Array.from(document.querySelectorAll('.cc[data-card].playable')).map(e => +e.getAttribute('data-card')) }));
      if (st.phase === 'bid') {
        const suits = [0, 1, 2, 3];
        const s2 = await p.evaluate(() => AQ.S.game.share ? AQ.S.game.share.s : 0);
        await p.evaluate((su) => { const el = document.querySelector('[data-act="bid"][data-choice="hokm"][data-suit="' + su + '"]'); if (el) el.click(); }, suits.includes(s2) ? s2 : 0);
        await sleep(1200);
      } else if (st.playable.length) {
        await p.evaluate(() => document.querySelector('.cc[data-card].playable').click());
        await sleep(750);
      } else await sleep(250);
    } else {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, bar: AQ.S.game.bar[AQ.S.game.turn] }));
      if (st.phase === 'roll') { await p.evaluate(() => { const e = document.querySelector('[data-act="bg-roll"]'); if (e && !e.disabled) e.click(); }); await sleep(900); }
      else if (st.phase === 'move') {
        const mv = await p.evaluate(() => {
          const B = window.Backgammon, st = AQ.S.game;
          if (st.bar[st.turn] > 0) return { bar: true };
          for (let i = 0; i < 24; i++) {
            if (st.points[i].p === st.turn && st.points[i].n > 0) {
              const ms = B.movesFrom(st, st.turn, i);
              if (ms.length) return { from: i, to: ms[0].to };
            }
          }
          return {};
        });
        if (mv.bar) { await p.evaluate(() => window.Backgammon.onBar(AQ.S.game.turn)); await sleep(700); }
        else if (mv.from != null) {
          await p.evaluate((f) => window.Backgammon.onPoint(f), mv.from); await sleep(600);
          if (mv.to >= 0) { await p.evaluate((to) => window.Backgammon.onPoint(to), mv.to); await sleep(800); }
        } else await sleep(300);
      } else await sleep(200);
    }
  }
  // نهاية الجولة/الفوز
  if (GAME === 'domino') {
    await p.evaluate(() => { const st = AQ.S.game; if (st.phase === 'play') { AQ.S.speed = 6; } });
    await sleep(2500);
  } else if (GAME === 'chess') {
    for (let i = 0; i < 30; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, turn: AQ.S.game.turn, thinking: AQ.S.game.aiThinking }));
      if (st.phase !== 'play') break;
      if (st.turn === 'w' && !st.thinking) {
        await p.evaluate(() => {
          const C = window.Chess, st = AQ.S.game;
          const mv = C.bestMove(st, 'w', 1);
          if (!mv) return;
          const a = document.querySelector('.sq[data-sq="' + mv.from + '"]');
          if (a) a.click();
          setTimeout(() => { const b2 = document.querySelector('.sq[data-sq="' + mv.to + '"]'); if (b2) b2.click(); }, 200);
        });
        await sleep(900);
      } else await sleep(320);
    }
    await sleep(1500);
  } else if (GAME === 'tug') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, pick: AQ.S.pick,
        ok: Array.from(document.querySelectorAll('.uc[data-ucard].playable')).map(e => +e.getAttribute('data-ucard')) }));
      if (st.phase !== 'play') break;
      if (st.pick != null) { await p.evaluate(() => { const e = document.querySelector('[data-act="u-color"][data-color="1"]'); if (e) e.click(); }); await sleep(320); }
      else if (st.ok.length) { await p.evaluate((i) => { const e = document.querySelector('.uc[data-ucard="' + i + '"]'); if (e) e.click(); }, st.ok[0]); await sleep(330); }
      else { await p.evaluate(() => { const e = document.querySelector('[data-act="u-draw"]'); if (e) e.click(); }); await sleep(300); }
    }
    await sleep(2000);
  } else if (GAME === 'shayeb') {
    for (let i = 0; i < 160; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('.cc[data-scard]').length }));
      if (st.phase !== 'draw') break;
      if (st.cards) { await p.evaluate(() => { const e = document.querySelector('.cc[data-scard]'); if (e) e.click(); }); await sleep(300); }
      else await sleep(180);
    }
    await sleep(2000);
  } else if (GAME === 'rami') {
    for (let i = 0; i < 90; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase }));
      if (st.phase === 'draw') { await p.evaluate(() => { const e = document.querySelector('[data-act="r-draw-stock"]'); if (e) e.click(); }); await sleep(260); }
      else if (st.phase === 'discard') { await p.evaluate(() => { const st = AQ.S.game; if (st.phase === 'discard') window.Rami.discard(st.players[st.turn].hand.length - 1); }); await sleep(220); }
      else break;
    }
    await sleep(2200);
  } else if (GAME === 'basra') {
    for (let i = 0; i < 120; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, hand: AQ.S.game.players[AQ.S.game.turn].hand.length }));
      if (st.phase !== 'play' || !st.hand) break;
      await p.evaluate(() => {
        const B = window.Basra, st = AQ.S.game, me = st.players[st.turn];
        let best = 0, bestCap = -1;
        me.hand.forEach((c, i) => { const n = B.capturable(st, c).length; if (n > bestCap) { bestCap = n; best = i; } });
        const el = document.querySelector('.cc[data-bcard="' + best + '"]');
        if (el) el.click();
      });
      await sleep(380);
    }
    await sleep(2200);
  } else if (GAME === 'tarnib') {
    for (let i = 0; i < 80; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase,
        playable: Array.from(document.querySelectorAll('.cc[data-tcard].playable')).map(e => +e.getAttribute('data-tcard')) }));
      if (st.phase !== 'play') break;
      if (st.playable.length) { await p.evaluate(() => document.querySelector('.cc[data-tcard].playable').click()); await sleep(430); }
      else await sleep(200);
    }
    await sleep(2000);
  } else if (GAME === 'cards') {
    for (let i = 0; i < 40; i++) {
      const st = await p.evaluate(() => ({ phase: AQ.S.game.phase,
        playable: Array.from(document.querySelectorAll('.cc[data-card].playable')).map(e => +e.getAttribute('data-card')) }));
      if (st.phase !== 'play') break;
      if (st.playable.length) { await p.evaluate(() => document.querySelector('.cc[data-card].playable').click()); await sleep(500); }
      else await sleep(200);
    }
    await sleep(2000);
  } else {
    await p.evaluate(() => {
      const B = window.Backgammon, st = AQ.S.game; let g = 0;
      while (!st.winner && g++ < 20000) {
        if (st.phase === 'roll') B.roll(st, Math.random);
        else if (st.phase === 'move') {
          let done = false;
          if (st.bar[st.turn] > 0) { const ms = B.barMoves(st, st.turn); if (ms.length) { B.apply(st, -1, ms[0].to, ms[0].die, true); done = true; } }
          if (!done) for (let i = 0; i < 24; i++) { if (st.points[i].p === st.turn && st.points[i].n > 0) { const ms = B.movesFrom(st, st.turn, i); if (ms.length) { B.apply(st, i, ms[0].to, ms[0].die, false); done = true; break; } } }
          if (!done) B.endTurn(st);
        }
      }
      AQ.S.win = { winner: st.players[st.winner] }; AQ.sfx('win'); AQ.render();
    });
    await sleep(3500);
  }

  await client.send('Page.stopScreencast');
  const total = (Date.now() - t0) / 1000;
  const sfx = await p.evaluate(() => window.__sfx);
  const wav = await p.evaluate(async (sfx, dur) => await window.SoundKit.renderTimeline(sfx, dur), sfx, Math.ceil(total) + 1);
  fs.writeFileSync('/tmp/audio-' + GAME + '.wav', Buffer.from(wav, 'base64'));
  frames.forEach((f, i) => fs.writeFileSync(path.join(DIR, String(i).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64')));
  fs.writeFileSync('/tmp/fr-' + GAME + '.json', JSON.stringify(frames.map(f => f.ts)));
  console.log(JSON.stringify({ game: GAME, frames: frames.length, total: total.toFixed(1), sfx: sfx.length }));
  await b.close();
})();
