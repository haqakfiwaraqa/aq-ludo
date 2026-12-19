const puppeteer = require('puppeteer-core');
const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const AV = JSON.parse(fs.readFileSync('assets/avatars.json', 'utf8'));
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', timeout: 20000,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required', '--force-color-profile=srgb', '--hide-scrollbars'] });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument((av) => localStorage.setItem('aq_friends', JSON.stringify([
    { name: 'مروان', avatar: av[1] }, { name: 'نور', avatar: av[2] }, { name: 'يوسف', avatar: av[3] }])), AV);
  await p.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => document.fonts.ready);
  await sleep(700);
  await p.screenshot({ path: '/downloads/aq-1-home.png' });
  const h = await p.evaluate(() => ({ scroll: document.querySelector('.screen').scrollHeight, client: document.querySelector('.screen').clientHeight }));
  console.log('H', JSON.stringify(h));
  await b.close();
})();
