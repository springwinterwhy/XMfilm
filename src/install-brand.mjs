import fs from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../runtime/node_modules/openfilm/studio/ui/dist/assets');
const target=path.join(root,'top-bar-nQNVvuiB.js');
let js=fs.readFileSync(target,'utf8');
const start=js.indexOf('function iu({size:t=18}){'),end=js.indexOf('const Cy=ot("AppWindow"',start);
if(start<0||end<0)throw Error('Unexpected OpenFilm top bar build');
js=js.slice(0,start)+'function iu({size:t=18}){return e.jsx("img",{alt:"XMfilm",src:"/assets/xmfilm-logo.png",width:t,height:t,style:{width:Math.max(24,t),height:Math.max(24,t),objectFit:"contain"},className:"block shrink-0"})}'+js.slice(end);
fs.writeFileSync(target,js);
for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.js'))){
 const p=path.join(root,file),s=fs.readFileSync(p,'utf8');
 const next=s.replaceAll('OpenFilm 菜单','XMfilm 菜单').replaceAll('OpenFilm menu','XMfilm menu');
 if(next!==s)fs.writeFileSync(p,next);
}
// Studio serves its JS with immutable caching. Remap imports from already-cached
// modules so an existing browser profile loads the updated toolbar on its next visit.
const index=path.join(root,'../index.html');
const toolbar='/assets/'+path.basename(target);
const revision=createHash('sha256').update(fs.readFileSync(target)).digest('hex').slice(0,12);
const versioned=toolbar+'?xmfilm='+revision;
let html=fs.readFileSync(index,'utf8');
html=html.replace(/(<script type="importmap">)([\s\S]*?)(<\/script>)/,(_,open,json,close)=>{
  const map=JSON.parse(json);
  map.imports[toolbar]=versioned;
  return open+JSON.stringify(map)+close;
});
html=html.replace(/href="\/assets\/top-bar-nQNVvuiB\.js(?:\?[^"]*)?"/g,'href="'+versioned+'"');
fs.writeFileSync(index,html);
