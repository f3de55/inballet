import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire('/tmp/inballet-audit/package.json');
const { chromium } = require('playwright');
const axe = require.resolve('axe-core/axe.min.js');
const base='http://127.0.0.1:8080';
for(let i=0;;i++){
 try{if((await fetch(base+'/')).ok)break;}catch{}
 if(i===79)throw Error('server non risponde');
 await new Promise(r=>setTimeout(r,250));
}
const sitemap=await (await fetch(base+'/sitemap.xml')).text();
const routes=[...new Set(['/',...Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g),m=>new URL(m[1]).pathname)])];
const http=await Promise.all(routes.map(async p=>({p,status:(await fetch(base+p)).status})));
console.log('HTTP',JSON.stringify(http));
assert.ok(http.every(x=>x.status===200));
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const results=[];
for(const [width,height] of [[390,844],[1440,900]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
 for(const p of ['/','/contatti','/corsi','/danza-classica','/documenti','/spettacoli-eventi','/chi-siamo','/login']){
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+p,{waitUntil:'networkidle',timeout:30000});
  await page.addScriptTag({path:axe});
  const result=await page.evaluate(async()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,violations:(await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.slice(0,4).map(n=>n.target)}))}));
  results.push({p,width,errors,...result});
  await page.close();
 }
 await context.close();
}
console.log('BROWSER',JSON.stringify(results));
await browser.close();
