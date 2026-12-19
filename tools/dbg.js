const puppeteer=require('puppeteer-core');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-dev-shm-usage','--hide-scrollbars','--force-color-profile=srgb']});
  const p=await b.newPage();
  await p.setViewport({width:412,height:900,deviceScaleFactor:2});
  await p.goto(process.env.U,{waitUntil:'domcontentloaded'});
  await sleep(2500);
  const info=await p.evaluate(()=>{
    const ts=document.querySelector('.tablescreen');
    const sc=document.querySelector('.tscene');
    const cs=ts?getComputedStyle(ts):null;
    return {vw:innerWidth, vh:innerHeight, dpr:devicePixelRatio,
      meta:(document.querySelector('meta[name=viewport]')||{}).content,
      docH:document.documentElement.scrollHeight, bodyH:document.body.scrollHeight,
      ts:ts?{cls:ts.className,h:ts.offsetHeight,w:ts.offsetWidth,pos:cs.position,ovf:cs.overflow}:null,
      sc:sc?{h:sc.offsetHeight,w:sc.offsetWidth}:null,
      scrollY:scrollY, active:document.activeElement&&document.activeElement.className};
  });
  console.log(JSON.stringify(info,null,1));
  await p.screenshot({path:'/downloads/dbg-full.png',fullPage:true});
  await b.close();
})();
