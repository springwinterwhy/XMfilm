import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Apply only to this pinned upstream release. Match the literal folder segment,
// not OpenFilm's package name, plugin manifest keys, URLs, or user-home setting.
const app=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const base=path.join(app,'runtime/node_modules/openfilm');
if(JSON.parse(fs.readFileSync(path.join(base,'package.json'),'utf8')).version!=='0.5.3')throw Error('Review project layout for this upstream version');
const now='.xmfilm';
function translate(text){
  return text.replace(/(["'\x60])\.openfilm(?=\/|["'\x60])/g,(all,quote,at)=>{
    return text.slice(Math.max(0,at-20),at).includes('homedir()')?all:quote+now;
  }).replaceAll('\\.openfilm\\/','\\.xmfilm\\/');
}
function adapt(file){
  const before=fs.readFileSync(file,'utf8'),rel=path.relative(base,file).split(path.sep).join('/');
  if(rel==='src/project-folder.mjs' && before.includes('/* XMfilm project layout */'))return;
  let text=translate(before);
  if(rel==='src/project-folder.mjs'){
    const start=text.indexOf('/** Studio\'s folder in a project before OpenFilm 0.5.');
    const end=text.indexOf('/** @type {Map<string, string[]>}',start);
    if(start<0||end<=start)throw Error('Project folder layout changed');
    text=text.slice(0,start)+[
      '/* XMfilm project layout */',
      'export function settleEarlierDir(dir) {',
      '  const to=join(dir,PROJECT_DIR);',
      '  if(existsSync(to))return;',
      "  for(const name of ['.openfilm','.film']){",
      '    const from=join(dir,name);',
      '    let info;try{info=lstatSync(from,{throwIfNoEntry:false});}catch(e){if(e.code==="ENOTDIR")return;throw e;}',
      '    if(!info?.isDirectory() || info.isSymbolicLink())continue;',
      '    try{renameSync(from,to);}catch(e){if(!existsSync(to))throw e;}',
      '    return;',
      '  }',
      '}','',
    ].join('\n')+text.slice(end);
  }
  if(rel==='studio/server/projects.mjs'){
    text=text.replace('for (const r of state.recent) settleEarlierDir(r.path);','/* Migrate the selected project when it is opened. */');
  }
  if(rel==='plugins/film/server/community-film.mjs' && !text.includes('XMfilm legacy metadata')){
    const at="  return parts[0] === '.xmfilm' ? shared.has(path) : true;";
    if(!text.includes(at))throw Error('Community project filter changed');
    text=text.replace(at,"  /* XMfilm legacy metadata stays private, including nested old projects. */\n  if(parts.includes('.'+'openfilm') || parts.includes('.film'))return false;\n"+at);
  }
  if(text!==before)fs.writeFileSync(file,text);
}
function walk(dir){
  for(const item of fs.readdirSync(dir,{withFileTypes:true})){
    const file=path.join(dir,item.name);
    if(item.isDirectory())walk(file);
    else if(item.isFile() && /\.(?:mjs|js|json|ts|tsx)$/.test(item.name))adapt(file);
  }
}
for(const folder of ['src','plugins','studio','bin'])walk(path.join(base,folder));
// Invalidate the previous canvas module in existing browser profiles as well.
const dist=path.join(base,'studio/ui/dist'),index=path.join(dist,'index.html');
const canvas='/assets/workbench-canvas-D2rOjPiu.js',current=canvas+'?xmfilm=project-layout-1';
let html=fs.readFileSync(index,'utf8').replace(/(<script type="importmap">)([\s\S]*?)(<\/script>)/,(_,open,json,close)=>{
  const map=JSON.parse(json);
  for(const key of Object.keys(map.imports))if(map.imports[key]===canvas)map.imports[key]=current;
  map.imports[canvas]=current;
  return open+JSON.stringify(map)+close;
});
html=html.replace('href="'+canvas+'"','href="'+current+'"')
  .replace(/src="\/assets\/xmfilm\.js(?:\?[^"]*)?"/g,'src="/assets/xmfilm.js?xmfilm=project-layout-1"');
fs.writeFileSync(index,html);


