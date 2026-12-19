const puppeteer = require('puppeteer-core');
(async () => {
  const b = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome', headless: 'new',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--font-render-hinting=none', '--force-color-profile=srgb']
  });
  const p = await b.newPage();
  await p.setViewport({ width: 440, height: 920, deviceScaleFactor: 2 });
  p.on('console', m => console.log('CONSOLE', m.type(), m.text()));
  p.on('pageerror', e => console.log('PAGEERROR', e.message));
  await p.goto('http://localhost:4173/', { waitUntil: 'networkidle0' });
  await p.evaluate(() => document.fonts.ready);
  await new Promise(r => setTimeout(r, 500));
  await p.screenshot({ path: '/downloads/aq-smoke-home.png' });
  // go to setup
  await p.click('[data-act="mode-local"]');
  await new Promise(r => setTimeout(r, 500));
  await p.screenshot({ path: '/downloads/aq-smoke-setup.png' });
  // start board
  await p.click('[data-act="start-local"]');
  await new Promise(r => setTimeout(r, 600));
  await p.screenshot({ path: '/downloads/aq-smoke-board.png' });
  const info = await p.evaluate(() => {
    const s = window.AQ.S;
    return { view: s.view, phase: s.game && s.game.phase, turn: s.game && s.game.turn, tokens: s.game && s.game.players[0].tokens };
  });
  console.log('STATE', JSON.stringify(info));
  await b.close();
})();
