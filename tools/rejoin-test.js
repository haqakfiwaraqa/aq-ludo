// reconnect: لاعب يقطع الاتصال في نص اللعب ويرجع بنفس مقعده
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const out = {};
  try {
    const mk = async (n) => {
      const p = await b.newPage();
      p.on('pageerror', e => { out.err = out.err || []; if (out.err.length < 3) out.err.push(n + ': ' + e.message); });
      await p.setViewport({ width: 400, height: 820, deviceScaleFactor: 1 });
      await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
      await p.evaluate((x) => { AQ.S.players = [{ name: x, gender: 'm', avatar: null }]; }, n);
      return p;
    };
    const A = await mk('حسام');
    await A.evaluate(() => { AQ.S.activeGame = 'domino'; AQ.connectOnline('create'); });
    await sleep(900);
    const code = await A.evaluate(() => AQ.S.online.code);
    const B = await mk('مروان');
    await B.evaluate((c) => { AQ.S.activeGame = 'domino'; AQ.connectOnline('join', c); }, code);
    await sleep(700);
    await B.evaluate(() => AQ.onlineSend({ type: 'claim', seat: 1, name: 'مروان', gender: 'm' }));
    await sleep(400);
    await A.evaluate(() => { const el = document.querySelector('[data-act="start-online"]'); if (el) el.click(); });
    await sleep(1600);
    out.started = await A.evaluate(() => ({ auth: AQ.S.online.auth, turn: AQ.S.game.turn, code: AQ.S.online.code }));
    // B يقطع الاتصال ويرجع
    const tok = await B.evaluate(() => AQ.S.online.token);
    await B.evaluate(() => { AQ.S.online.ws.close(); });
    await sleep(800);
    out.afterDrop = await A.evaluate(() => ({ seats: AQ.S.online.seats.map(x => x && x.name) }));
    // رجوع يدوي بنفس التوكن
    const back = await B.evaluate((args) => new Promise(res => {
      const w = new WebSocket('ws://' + location.host + '/ws');
      w.onopen = () => w.send(JSON.stringify({ type: 'rejoin', code: args.code, token: args.token }));
      w.onmessage = ev => {
        const m = JSON.parse(ev.data);
        if (m.type === 'gstate') { AQ.S.game = m.state; AQ.S.online.seat = m.seat; AQ.S.online.ws = w; AQ.S.online.auth = !!m.auth; AQ.S.mode = 'online'; S2 = m.seat; res({ seat: m.seat, hands: m.state.players.map(p => (p.tiles || []).filter(Boolean).length), auth: !!m.auth }); }
        if (m.type === 'error') res({ error: m.message });
      };
      setTimeout(() => res({ timeout: true }), 4000);
      var S2 = null;
    }), { code: out.started.code, token: tok });
    out.rejoined = back;
    // اللعب يكمل: النقلة من صاحب الدور توصل للاتنين
    const turn = await A.evaluate(() => AQ.S.game.turn);
    const M = turn === 0 ? A : B;
    out.moverIs = turn === 0 ? 'host' : 'rejoined';
    await M.evaluate(() => { const el = document.querySelector('.dt.playable'); if (el) el.click(); });
    await sleep(900);
    out.afterMove = await A.evaluate(() => ({ chain: AQ.S.game.chain.length, turn: AQ.S.game.turn }));
    out.afterMoveB = await B.evaluate(() => ({ chain: AQ.S.game.chain.length }));
    console.log(JSON.stringify(out));
  } catch (e) { console.log('ERR', e.message, JSON.stringify(out)); }
  await b.close();
})();
