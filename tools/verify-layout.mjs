import assert from 'node:assert/strict';
import {verifySettings} from './verify-settings.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const app=path.resolve(process.argv[2]||'out/app'),work=fs.mkdtempSync(path.join(os.tmpdir(),'xmfilm-layout-'));
process.env.XMFILM_HOME=path.join(work,'home');
const {main,studio}=await import(pathToFileURL(path.join(app,'src/bridge.mjs')).href);
async function openEditor(dir){
  const log=console.log; console.log=()=>{};
  try {await main(['studio',dir]);} finally {console.log=log;}
}
const exists=(dir,name)=>fs.existsSync(path.join(dir,name));
function check(dir){
  assert.ok(exists(dir,'film.html'));assert.ok(exists(dir,'.xmfilm/id'));
  assert.ok(!exists(dir,'.openfilm'),'Old metadata path reappeared in '+dir);
}
try{
  const dir=path.join(work,'新工程');await main(['sample',dir]);
  await openEditor(dir);check(dir);
  const opened=await studio.openInStudio(dir,{fallback:0});
  await verifySettings(app,opened.url,opened.project.id);
  const id=fs.readFileSync(path.join(dir,'.xmfilm/id'),'utf8');
  await openEditor(dir);check(dir);assert.equal(fs.readFileSync(path.join(dir,'.xmfilm/id'),'utf8'),id);
  await main(['render',dir,path.join(work,'sample.mp4')]);check(dir);
  const legacy=path.join(work,'旧工程');await main(['sample',legacy]);
  fs.mkdirSync(path.join(legacy,'.openfilm/history'),{recursive:true});
  fs.writeFileSync(path.join(legacy,'.openfilm/history/example'),'saved-history');
  const board = '{"name":"已有画板","nodes":[],"edges":[]}\n';
  fs.writeFileSync(path.join(legacy,'.openfilm/canvas.json'),board);
  fs.writeFileSync(path.join(legacy,'.openfilm/id'),'previous-project-id');
  await main(['check',legacy]);await openEditor(legacy);check(legacy);
  assert.equal(fs.readFileSync(path.join(legacy,'.xmfilm/history/example'),'utf8'),'saved-history');
  assert.equal(fs.readFileSync(path.join(legacy,'.xmfilm/canvas.json'),'utf8'),board);
  assert.equal(fs.readFileSync(path.join(legacy,'.xmfilm/id'),'utf8').trim(),'previous-project-id');
  console.log('Passed project creation, reopen, render and legacy history migration.');
} finally {
  const run=await studio.running();
  if(run)await studio.post(run,'/api/quit',{whenIdle:true});
  for(let i=0;i<50 && await studio.running();i++)await new Promise(r=>setTimeout(r,100));
  if (!(await studio.running())) {
    try {
      await fs.promises.rm(work,{recursive:true,force:true,maxRetries:8,retryDelay:350});
    } catch (error) {
      // Windows can retain a browser handle briefly after Studio has exited.
      if (!['EPERM','EBUSY'].includes(error.code)) throw error;
      console.warn('A temporary test directory is still in use:', work);
    }
  }
}

