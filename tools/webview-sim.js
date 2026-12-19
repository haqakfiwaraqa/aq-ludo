// محاكاة WebView: نفتح التطبيق من file:// زي ما الـAPK بيعمل
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files', '--hide-scrollbars',
           '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.setViewport({ width: 412, height: 900, deviceScaleFactor: 1 });
  const url = 'file://' + process.env.HOME + '/ludo/android/app/assets/www/index.html';
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await sleep(1800);
  const st = await p.evaluate(() => ({ hasTable: !!document.querySelector('.cafe'), games: document.querySelectorAll('[data-act="open-game"], .gtile').length, title: document.title }));
  await p.screenshot({ path: '/downloads/android-1-webview.png' });
  // نفتح لعبة ونتأكد إن اللعب بيشتغل من غير سيرفر
  await p.evaluate(() => { AQ.S.players = [{ name: 'حسام', gender: 'm', avatar: null }]; AQ.S.activeGame = 'domino'; window.Domino.start(); });
  await sleep(1500);
  const st2 = await p.evaluate(() => ({ view: AQ.S.view, phase: AQ.S.game && AQ.S.game.phase, tiles: document.querySelectorAll('.dt[data-tile]').length }));
  await p.screenshot({ path: '/downloads/android-2-domino.png' });
  console.log(JSON.stringify({ st, st2, errs: errs.slice(0, 4) }));
  await b.close();
})();
