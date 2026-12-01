import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import postcss from 'postcss';
const files=execFileSync('git',['ls-files','-z']).toString().split('\0').filter(Boolean);
const candidates=[];
for(const p of files.filter(p=>p.startsWith('src/')&&p.endsWith('.css'))){
 const root=postcss.parse(fs.readFileSync(p,'utf8'),{from:p});
 const fingerprint=r=>JSON.stringify(r.nodes.map(n=>[n.type,n.prop,n.value,n.important]));
 const eligible=r=>r?.type==='rule'&&r.nodes.length&&r.nodes.every(n=>n.type==='decl');
 let count=0;
 function visit(parent){
   for(let i=0;i<parent.nodes.length;i++){
     const a=parent.nodes[i],b=parent.nodes[i+1];
     if(a.type==='atrule'&&a.nodes)visit(a);
     if(!eligible(a)||!eligible(b)||a.parent.name?.endsWith('keyframes'))continue;
     // Merge identical declarations only where adjacent in the same cascade context.
     if(fingerprint(a)===fingerprint(b)&&!/(::-(?:webkit|moz|ms)|:has\(|:is\(|:where\(|:focus-visible|:focus-within)/.test(a.selector+','+b.selector)){
       candidates.push({p,line:a.source.start.line,a:a.selector,b:b.selector,kind:'identical',saved:b.nodes.length+2});count++;
     } else if(a.selector===b.selector){
       candidates.push({p,line:a.source.start.line,a:a.selector,kind:'adjacent',saved:2});count++;
     }
   }
 }
 visit(root);
}
console.log('CSS_MERGE',JSON.stringify(candidates));
console.log('INVENTARIO',JSON.stringify({files:files.length,source:files.filter(x=>x.startsWith('src/')&&!x.startsWith('src/assets/')).length}));
