import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire('/tmp/inballet-audit/package.json');
const {chromium}=require('playwright');
const axe=require.resolve('axe-core/axe.min.js');
const ports=[8081,8080];
const origin=p=>'http://127.0.0.1:'+p;
for(const port of ports)for(let i=0;;i++){
 try{if((await fetch(origin(port)+'/')).ok)break;}catch{}
 if(i===100)throw Error('server non risponde '+port);
 await new Promise(r=>setTimeout(r,250));
}
const sitemap=await(await fetch(origin(8080)+'/sitemap.xml')).text();
const routes=[...new Set(['/',...Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g),m=>new URL(m[1]).pathname)])];
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const results=[];
for(const [width,height] of [[390,844],[1440,900]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
 for(const p of routes.filter(p=>['/classi-integrate','/collaborazioni-scuole','/formazione-insegnanti','/progetto-noiconvoi','/sportello-psicologico','/sostenitori'].includes(p))){
  const pair=[];
  for(const port of ports){
   const page=await context.newPage();const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto(origin(port)+p,{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>document.fonts.ready);
   await page.locator('.intro-split img').evaluateAll(async imgs=>{for(const img of imgs){img.loading='eager';await img.decode().catch(()=>{});}});
   await page.locator('main').waitFor();
   const snapshot=await page.locator('main').evaluate(el=>{
     const norm=s=>s.replace(/\s+/g,' ').trim();
     return {
       text:norm(el.innerText),
       headings:[...el.querySelectorAll('h1,h2,h3,h4')].map(e=>[e.tagName,norm(e.innerText)]),
       links:[...el.querySelectorAll('a[href]')].map(e=>[e.getAttribute('href'),norm(e.innerText)]),
       images:[...el.querySelectorAll('img')].map(e=>[e.getAttribute('alt'),e.getAttribute('sizes')]),
       intro:[...el.querySelectorAll('.intro-split,.intro-split-visual,.voce,.voci-griglia,.fasi-lista,.info-lista')].map(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return [e.className,Math.round(r.width),Math.round(r.height),s.display,s.color,s.backgroundColor]}),
       overflow:document.documentElement.scrollWidth>innerWidth+1
     };
   });
   pair.push({status:response.status(),errors,snapshot});
   if(port===8080&&['/','/contatti','/classi-integrate','/progetto-noiconvoi','/spettacoli-eventi','/documenti'].includes(p)){
     await page.addScriptTag({path:axe});pair.at(-1).violations=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>v.id));
   }
   await page.close();
  }
  const [a,b]=pair;
  const differences=Object.keys(a.snapshot).filter(k=>JSON.stringify(a.snapshot[k])!==JSON.stringify(b.snapshot[k]));
  results.push({p,width,status:b.status,errors:b.errors,differences,violations:b.violations??[],...(differences.includes('intro')?{before:a.snapshot.intro,after:b.snapshot.intro}:{})});
 }
 await context.close();
}
console.log('PAGINE',JSON.stringify(results));
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(origin(8080)+'/login');
await page.locator('#password').fill('isolated-test-only');
await Promise.all([page.waitForURL(/\/dashboard/),page.locator('.login-btn').click()]);
const modals=[['documenti','documento','Documento','docTitolo'],['insegnanti','insegnante','Insegnante','insNome'],['eventi','evento','Evento','titolo']];
const admin=[];
for(const [sezione,tipo,nome,campo] of modals){
 await page.goto(origin(8080)+'/dashboard?s='+sezione,{waitUntil:'networkidle'});
 await page.locator('#modal'+nome).waitFor({state:'attached'});
 const nuovo=page.locator('[data-nuovo-'+tipo+']').first();
 await nuovo.click();
 const modal=page.locator('#modal'+nome);
 await modal.waitFor({state:'visible'});
 await page.locator('#'+campo).fill('Verifica modifica');
 await modal.locator('[data-chiudi-'+tipo+']').last().click();
 await page.locator('#dlgConferma').waitFor({state:'visible'});
 await page.locator('#confermaNo').click();
 assert.ok(await modal.isVisible());
 await modal.locator('[data-chiudi-'+tipo+']').last().click();
 await page.locator('#confermaOk').click();
 await modal.waitFor({state:'hidden'});
 admin.push(sezione);
}
console.log('DASHBOARD',JSON.stringify({admin,errors}));
await browser.close();
assert.ok(results.every(x=>x.status===200&&x.errors.length===0&&!x.differences.includes('overflow')));
assert.equal(errors.length,0);
