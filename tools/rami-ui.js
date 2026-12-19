const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox','--disable-dev-shm-usage'] });
  const p = await b.newPage();
  await p.setViewport({ width: 430, height: 900 });
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => { AQ.S.players = [{name:'أ',gender:'m'},{name:'ب',gender:'m'}]; AQ.S.mode='local'; window.Rami.start(); });
  await sleep(500);
  const r1 = await p.evaluate(() => ({ phase: AQ.S.game.phase, cards: document.querySelectorAll('[data-rcard]').length }));
  const r2 = await p.evaluate(() => { const c = document.querySelector('[data-rcard]'); if (c) c.click(); return { pick: AQ.S.pick, phase: AQ.S.game.phase }; });
  await sleep(300);
  const r3 = await p.evaluate(() => ({ pick: AQ.S.pick, btn: !!document.querySelector('[data-act="r-discard"]') }));
  console.log(JSON.stringify({ r1, r2, r3 }));
  await b.close();
})();
