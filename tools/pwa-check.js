// فحص الـPWA: مانيفست + service worker + إن اللعبة بتشتغل من الكاش لما النت يقطع
const puppeteer = require('puppeteer-core');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.setViewport({ width: 412, height: 900, deviceScaleFactor: 1 });
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
  await sleep(1500);
  const m = await p.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    const res = link ? await fetch(link.href) : null;
    const man = res ? await res.json() : null;
    const reg = await navigator.serviceWorker.getRegistration();
    return { hasManifest: !!man, name: man && man.name, display: man && man.display, sw: !!reg, swState: reg && (reg.active ? 'active' : 'installing') };
  });
  // من غير نت: نعيد التحميل مع قطع الشبكة
  await p.setOfflineMode(true);
  await p.reload({ waitUntil: 'domcontentloaded' }).catch(e => errs.push('reload: ' + e.message));
  await sleep(1200);
  const off = await p.evaluate(() => ({ table: !!document.querySelector('.cafe'), title: document.title }));
  await p.setOfflineMode(false);
  console.log(JSON.stringify({ m, off, errs: errs.slice(0, 3) }));
  await b.close();
})();
