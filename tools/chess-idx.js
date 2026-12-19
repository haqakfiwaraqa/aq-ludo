const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 430, height: 900 });
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  const r = await p.evaluate(() => {
    AQ.S.players = [{ name: 'حسام', gender: 'm' }];
    AQ.S.mode = 'local'; window.Chess.start(); window.Chess.pickColor('w');
    const st = AQ.S.game;
    const keys = Object.keys(st);
    const sq = Array.from(document.querySelectorAll('.sq')).slice(0, 3).map(e => e.getAttribute('data-sq'));
    return { keys, sq, turn: st.turn, firstRow: document.querySelector('.board8') ? 'yes' : 'no' };
  });
  console.log(JSON.stringify(r));
  // جرّب ٥٢ ثم ٣٦
  const r2 = await p.evaluate(() => {
    document.querySelector('.sq[data-sq="52"]').click();
    document.querySelector('.sq[data-sq="36"]').click();
    const st = AQ.S.game;
    return { h: (st.history||[]).length, turn: st.turn, mv: (st.moves||[]).length };
  });
  console.log('52->36', JSON.stringify(r2));
  await b.close();
})();
