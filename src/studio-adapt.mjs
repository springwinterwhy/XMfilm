import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const target=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../runtime/node_modules/openfilm/studio/server/server.mjs');
let text=fs.readFileSync(target,'utf8');
function replace(from,to){
 if(text.includes(to))return;
 if(text.split(from).length!==2)throw Error('Unexpected Studio build');
 text=text.replace(from,()=>to);
}
// A timeline can embed a sibling timeline from the same project. Include only actual
// timeline documents from the existing authorized project listing.
replace('pages: listing.pages.filter((p) => keep(p.path))',
  "pages: listing.pages.filter((p) => keep(p.path) || (folder.startsWith('timelines/') && /^timelines\\/[^/]+\\/film\\.html$/i.test(p.path)))");
// Preserve ongoing exports and transfers when the browser closes. Allow time for reloads.
replace('  return studio;',[
'  let xmSeen = false, xmIdle = Date.now(), xmChecking = false;',
'  const xmTimer = setInterval(async () => {',
'    if (closing) { clearInterval(xmTimer); return; }',
'    if (stays || xmChecking) return;',
'    if (editorPages.size || streamSockets.size || making || fetches.busy() || sharesRunning()) { xmSeen = true; xmIdle = Date.now(); return; }',
'    if (Date.now() - xmIdle < (xmSeen ? 25000 : 180000)) return;',
'    xmChecking = true;',
'    try {',
'      if (await busyInPlugins()) { xmIdle = Date.now(); return; }',
'      if (!editorPages.size && !streamSockets.size && !making && !closing) {clearInterval(xmTimer); await (onQuit ?? (() => studio.close()))();}',
'    } catch { xmIdle = Date.now(); } finally { xmChecking = false; }',
'  }, 1000);',
'  xmTimer.unref();',
'  return studio;'].join('\n'));
// The standalone distribution is updated as a whole so its editor and render code stay paired.
replace("if (stays || FROM_SOURCE) return json(res, 409, { error: 'this Studio does not update itself', code: stays ? 'app' : 'source' });",
        "return json(res, 409, { error: '请通过 XMfilm 交付包更新本应用', code: 'app' });");
fs.writeFileSync(target,text);
const fetchFile=path.join(path.dirname(target),'fetch-repo.mjs');
let fetchSource=fs.readFileSync(fetchFile,'utf8');
const stop='    stopAll() { for (const { control } of jobs.values()) control.abort(); },';
if(!fetchSource.includes('    busy() {')){
 if(!fetchSource.includes(stop))throw Error('Unexpected fetch service');
 fs.writeFileSync(fetchFile,fetchSource.replace(stop,"    busy() { return [...jobs.values()].some(({job}) => job.state === 'running'); },\n"+stop));
}
