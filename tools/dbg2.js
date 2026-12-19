const http=require('http'),fs=require('fs'),path=require('path');
const puppeteer=require('puppeteer-core');
const ROOT=process.env.HOME+'/ludo/public';
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.ttf':'font/ttf'};
const srv=http.createServer((q,r)=>{let p=q.url.split('?')[0];if(p==='/')p='/index.html';const f=path.join(ROOT,p);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end('x');}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});r.end(b);});});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await new Promise(r=>srv.listen(4201,r));
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars']});
  const p=await b.newPage();
  await p.setViewport({width:412,height:900,deviceScaleFactor:2});
  await p.goto('http://localhost:4201/',{waitUntil:'domcontentloaded'});
  await sleep(2500);
  const info=await p.evaluate(()=>{
    const ts=document.querySelector('.tablescreen'), sc=document.querySelector('.tscene');
    const home=document.querySelector('.screen.active')||document.querySelector('.screen');
    return {docH:document.documentElement.scrollHeight, screens:[...document.querySelectorAll('.screen')].map(s=>({c:s.className,h:s.offsetHeight})),
      ts:ts?{h:ts.offsetHeight,w:ts.offsetWidth}:null, sc:sc?{h:sc.offsetHeight,w:sc.offsetWidth}:null};
  });
  console.log(JSON.stringify(info));
  await p.screenshot({path:'/downloads/dbg-local.png'});
  await b.close(); srv.close();
})();
