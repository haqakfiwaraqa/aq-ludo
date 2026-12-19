const http=require('http'),fs=require('fs'),path=require('path');
const puppeteer=require('puppeteer-core');
const LIVE=process.env.LIVE||'';
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf'};
const srv=http.createServer((req,res)=>{let p=req.url.split('?')[0];if(p==='/')p='/index.html';const f=path.join(ROOT,p);fs.readFile(f,(e,b)=>{if(e){res.writeHead(404);return res.end('x');}res.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});res.end(b);});});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--autoplay-policy=no-user-gesture-required','--force-color-profile=srgb']});
  const p=await b.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push('pageerror: '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});
  await p.setViewport({width:412,height:900,deviceScaleFactor:2});
  await p.goto((process.env.LIVE||'http://localhost:4199/'),{waitUntil:'domcontentloaded'});
  await sleep(2200);
  const st=await p.evaluate(()=>({title:document.title, table:!!document.querySelector('.ahwa'), items:document.querySelectorAll('.titem').length, sound:!!window.SoundKit}));
  await p.screenshot({path:'/downloads/ahwa-live-table.png'});
  // صوت: نتأكد إن الميوت بيقفل الماستر والفوليوم شغال
  const snd=await p.evaluate(async()=>{
    AQ.unlock&&AQ.unlock();
    await new Promise(r=>setTimeout(r,400));
    const K=window.SoundKit;
    const on=K.master?K.master.gain.value:null;
    AQ.setMuted(true);
    await new Promise(r=>setTimeout(r,350));
    const muted={gain:K.master?+K.master.gain.value.toFixed(3):null, state:K.ctx&&K.ctx.state};
    AQ.setMuted(false); AQ.setVol(0.5);
    await new Promise(r=>setTimeout(r,350));
    const back={gain:K.master?+K.master.gain.value.toFixed(3):null, state:K.ctx&&K.ctx.state};
    return {ctx:K.ctx&&K.ctx.state, on:+on.toFixed(3), muted, back, ambStarted:!!K._ambStarted};
  });
  // نتأكد إن الألعاب لسه شغالة: نفتح دومينو ونبدأ
  const game=await p.evaluate(async()=>{
    AQ.S.players=[{name:'حسام',gender:'m',avatar:null}];
    AQ.S.activeGame='domino';
    try{ window.Domino.start(); }catch(e){ return 'start error: '+e.message; }
    await new Promise(r=>setTimeout(r,900));
    return {board:!!document.querySelector('#board, .dominoscreen, .screen'), tiles:document.querySelectorAll('.tile, .bone, .domino').length};
  });
  await p.evaluate(()=>{ AQ.backHome&&AQ.backHome(); });
  await sleep(800);
  await p.screenshot({path:'/downloads/ahwa-live-half.png'});
  console.log(JSON.stringify({st,snd,game,errs},null,1));
  await b.close();
})();
