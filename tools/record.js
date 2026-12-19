const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
const NAMES = ['حسام', 'مروان', 'نور', 'يوسف'];
const DIR = '/tmp/frames';

(async () => {
  fs.rmSync(DIR, { recursive: true, force: true });
  fs.mkdirSync(DIR, { recursive: true });
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required',
      '--force-color-profile=srgb', '--hide-scrollbars', '--mute-audio'] });
  const p = await b.newPage();
  await p.setViewport({ width: 880, height: 1920, deviceScaleFactor: 1 });
  await p.evaluateOnNewDocument(() => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = 'body{align-items:flex-start!important;justify-content:flex-start!important;overflow:hidden}.phone{transform:scale(2);transform-origin:top left}'; document.head.appendChild(st); }); });
  await p.evaluateOnNewDocument((av) => {
    localStorage.setItem('aq_friends', JSON.stringify([
      { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }]));
  }, AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);

  // كاميرا الشاشة
  const client = await p.target().createCDPSession();
  const frames = [];
  let t0 = Date.now();
  client.on('Page.screencastFrame', async (f) => {
    const ts = (Date.now() - t0) / 1000;
    frames.push({ ts, data: f.data });
    try { await client.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { }
  });
  await client.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: 880, maxHeight: 1832, everyNthFrame: 1 });

  // عدّاد المؤثرات
  await p.evaluate((av, names) => {
    window.__sfx = [];
    window.__t0 = performance.now();
    const orig = AQ.sfx;
    AQ.sfx = function (n) { window.__sfx.push({ name: n, t: (performance.now() - window.__t0) / 1000 }); orig(n); };
    for (let i = 0; i < 4; i++) { AQ.S.players[i].name = names[i]; AQ.S.players[i].avatar = av[i]; AQ.S.players[i].gender = (names[i] === 'نور') ? 'f' : 'm'; }
    AQ.render();
  }, AV, NAMES);
  await sleep(300);

  // ---- المشهد ١: الرئيسية ----
  await sleep(2400);
  // ---- المشهد ٢: اللاعيبة ----
  await p.click('[data-act="mode-local"]');
  await sleep(2300);
  // ---- المشهد ٣: الطاولة ----
  await p.click('[data-act="start-local"]');
  await p.evaluate(() => {
    let s = 987654;
    AQ.S.rng = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    AQ.S.speed = 1.7;
  });
  await sleep(1600);

  const tPlay = Date.now();
  while (Date.now() - tPlay < 34000) {
    const st = await p.evaluate(() => ({ phase: AQ.S.game.phase, moves: (AQ.S.game.moves || []).map(m => m.tokenId), winner: AQ.S.game.winner, busy: AQ.S.busy }));
    if (st.winner) break;
    if (st.busy) { await sleep(120); continue; }
    if (st.phase === 'roll') {
      await p.evaluate(() => { const el = document.querySelector('[data-act="roll"]'); if (el && !el.disabled) el.click(); });
      await sleep(900);
    } else if (st.phase === 'move' && st.moves.length) {
      const id = await p.evaluate(() => {
        const ms = AQ.S.game.moves.slice().sort((a, b) => {
          const sc = m => m.type === 'home' ? 300 : (m.type === 'exit' ? 200 : m.to);
          return sc(b) - sc(a);
        });
        return ms[0].tokenId;
      });
      const pos = await p.evaluate((id) => {
        const el = document.querySelector('.tk[data-tk="' + id + '"]');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }, id);
      if (pos) await p.mouse.click(pos.x, pos.y);
      await sleep(780);
    } else await sleep(150);
  }

  // ---- المشهد ٤: الفوز (نكمّل اللعبة بسرعة على نفس الطاولة) ----
  await p.evaluate(() => {
    const E = window.LudoEngine, st = AQ.S.game;
    let n = 0;
    while (!st.winner && n < 5000) {
      n++;
      E.roll(st, Math.random);
      if (st.phase === 'move' && st.moves.length) {
        const ms = st.moves.slice().sort((a, b) => b.to - a.to);
        E.applyMove(st, ms[0].tokenId, Math.random);
      }
    }
    AQ.S.win = null;
    AQ.finishGame();
    AQ.sfx('win');
  });
  await sleep(6000);

  await client.send('Page.stopScreencast');
  const total = (Date.now() - t0) / 1000;
  const sfx = await p.evaluate(() => window.__sfx);
  const winInfo = await p.evaluate(() => ({ winner: AQ.S.win && AQ.S.win.winner.name, order: AQ.S.win && AQ.S.win.order.map(p => p.name) }));

  // صوت أوفلاين بنفس المؤثرات
  const wav = await p.evaluate(async (sfx, dur) => {
    const b64 = await window.SoundKit.renderTimeline(sfx, dur);
    return b64;
  }, sfx, Math.ceil(total) + 1);
  fs.writeFileSync('/tmp/video-audio.wav', Buffer.from(wav, 'base64'));

  frames.forEach((f, i) => fs.writeFileSync(path.join(DIR, String(i).padStart(5, '0') + '.jpg'), Buffer.from(f.data, 'base64')));
  fs.writeFileSync('/tmp/frames.json', JSON.stringify(frames.map(f => f.ts)));
  console.log(JSON.stringify({ frames: frames.length, total: total.toFixed(1), sfx: sfx.length, win: winInfo, lastTs: frames[frames.length - 1].ts }));
  await b.close();
})();
