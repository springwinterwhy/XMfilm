import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {componentPaths,ensureComponents} from './components.mjs';

export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pkg=path.join(root,'runtime/node_modules/openfilm');
const local=process.env.XMFILM_HOME || path.join(process.env.LOCALAPPDATA || os.homedir(),'XMfilm');
const workHome=path.join(local,'studio');
const components=componentPaths(root,local);
Object.assign(process.env,{
  OPENFILM_HOME:workHome,OPENFILM_SHARED_HOME:workHome,OPENFILM_LIBRARY:path.join(local,'library'),
  OPENFILM_SKILLS:path.join(local,'skills'),OPENFILM_NO_UPDATE_CHECK:'1',OPENFILM_NO_BROWSER:'1',
  PLAYWRIGHT_BROWSERS_PATH:components.browser,
  PATH:[path.join(root,'runtime'),components.media,path.join(os.homedir(),'ffmpeg','bin'),process.env.PATH].join(path.delimiter)
});
const load=file=>import(pathToFileURL(path.join(pkg,file)).href);
export const {library}=await load('studio/plugin-command.mjs');
export const film=await library('film');
export const studio=await load('studio/client.mjs');
const say=o=>console.log(JSON.stringify(o));
const fail=m=>{throw new Error(m)};
async function read(dir){
  const doc=await film.readProjectFilm(dir);
  if(doc.problems.length)fail(doc.problems.join('\n'));
  return doc;
}
function backup(dir,doc){
  const folder=path.join(dir,'.xmfilm','workflow-backups');fs.mkdirSync(folder,{recursive:true});
  const file=path.join(folder,Date.now()+'-'+randomUUID()+'-film.html');fs.writeFileSync(file,doc.text,{flag:'wx'});return file;
}
function tool(name,args){
  const result=spawnSync(name,args,{encoding:'utf8',windowsHide:true});
  if(result.error || result.status!==0)fail(name+' 执行失败 '+(result.error?.message||result.stderr));
  return result.stdout;
}
async function importAudio(dir,file,atText,role,key){
  const at=Number(atText??0);
  if(!Number.isFinite(at)||at<0)fail('音轨起点必须为非负秒数');
  const before=await read(dir);
  if(key){
    const existing=before.value.tracks.flatMap(t=>t.clips).find(c=>c.attrs?.['data-xm-source']===key);
    if(existing){say({clip:existing.id,asset:existing.src,reused:true,revision:before.rev});return;}
  }
  const meta=JSON.parse(tool('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]));
  if(!meta.streams.some(s=>s.codec_type==='audio') || meta.streams.some(s=>s.codec_type==='video' && !s.disposition?.attached_pic))fail('请选择声音文件');
  const duration=Number(meta.format.duration);
  if(!(duration>0 && Number.isFinite(duration)))fail('无法读取声音时长');
  const ext=path.extname(file).toLowerCase();
  if(!['.wav','.mp3','.aac','.flac','.m4a','.ogg','.opus','.aiff','.aif'].includes(ext))fail('请选择 WAV、MP3 或其他支持的声音格式');
  const label=['bgm','sfx','voice'].includes(role)?role:'bgm';
  const assets=path.join(dir,'assets','audio');fs.mkdirSync(assets,{recursive:true});
  const tmp=path.join(assets,'.import-'+randomUUID());
  fs.copyFileSync(file,tmp,fs.constants.COPYFILE_EXCL);
  try {
    const hash=createHash('sha256');for await(const chunk of fs.createReadStream(tmp))hash.update(chunk);
    const stem=path.basename(file,ext).replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,42) || 'audio';
    const dest=path.join(assets,label+'-'+stem+'-'+hash.digest('hex').slice(0,24)+ext);
    try{fs.linkSync(tmp,dest);}catch(e){if(e.code!=='EEXIST')throw e;}
    const src=path.relative(dir,dest).split(path.sep).join('/');
    const id=label+'-'+randomUUID().slice(0,12);
    const save=backup(dir,before);
    const after=await film.editProjectFilm(dir,before.rev,[{op:'insert',newTrack:before.value.tracks.length,at,
      newTrackAttrs:{title:label.toUpperCase()}, clip:{id,src,time:[0,duration],attrs:{title:path.basename(file),...(key?{'data-xm-source':key}:{})}}}]);
    say({clip:id,asset:src,duration,at,role:label,revision:after.rev,backup:save});
  }finally{fs.rmSync(tmp,{force:true});}
}
export async function main([action,input,...args]){
  if(action==='components')return say(await ensureComponents(components));
  if(action==='stop'){
    const run=await studio.running();if(run){await studio.post(run,'/api/quit',{});}return;
  }
  if(!input)fail('请选择工程目录或 film.html');
  const absolute=path.resolve(input);
  const dir=path.basename(absolute).toLowerCase()==='film.html'?path.dirname(absolute):absolute;
  if(action==='create'||action==='sample'){
    if(fs.existsSync(dir)&&fs.readdirSync(dir).length)fail('新工程需要空文件夹');
    fs.mkdirSync(dir,{recursive:true});
    if(action==='sample')fs.cpSync(path.join(root,'sample'),dir,{recursive:true,errorOnExist:true,force:false});
    else fs.writeFileSync(path.join(dir,'film.html'),'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=1920, height=1080"><title>XMfilm</title></head><body><section></section></body></html>',{flag:'wx'});
    say({project:dir});return;
  }
  if(!fs.existsSync(path.join(dir,'film.html')))fail('找不到 film.html');
  const {settleEarlierDir,projectParts}=await load('src/project-folder.mjs');
  settleEarlierDir(dir);
  for(const folder of projectParts()){
    const parts=path.join(dir,folder);
    if(!fs.statSync(parts,{throwIfNoEntry:false})?.isDirectory())continue;
    for(const entry of fs.readdirSync(parts,{withFileTypes:true})){
      if(entry.isDirectory() && fs.existsSync(path.join(parts,entry.name,'film.html')))settleEarlierDir(path.join(parts,entry.name));
    }
  }
  if(['studio','render','seek-check'].includes(action))await ensureComponents(components);
  if(action==='import-audio')await ensureComponents(components,['media']);
  if(action==='studio'){
    const opened=await studio.openInStudio(dir,{fallback:0});
    console.log(opened.url);return;
  }
  if(action==='import-audio')return importAudio(dir,path.resolve(args[0]),args[1],args[2],args[3]);
  const doc=await read(dir);
  if(action==='check'){
    const clips=doc.value.tracks.flatMap(t=>t.clips);const missing=[];
    for(const c of clips){
      if(/^(data|https?|blob):/i.test(c.src))continue;
      const src=c.src.split(/[?#]/)[0];let decoded;try{decoded=decodeURIComponent(src);}catch{decoded=src;}
      if(!fs.existsSync(path.resolve(dir,src))&&!fs.existsSync(path.resolve(dir,decoded)))missing.push(c.id);
    }
    if(missing.length)fail('找不到素材 '+missing.join(', '));
    return say({native_film:true,version:'0.5.3',tracks:doc.value.tracks.length,clips:clips.length,revision:doc.rev,media_render_verified:false});
  }
  if(action==='edit'){
    const ops=JSON.parse(fs.readFileSync(path.resolve(args[0]),'utf8'));const save=backup(dir,doc);
    const after=await film.editProjectFilm(dir,doc.rev,ops);return say({edited:true,revision:after.rev,backup:save});
  }
  const drawing=await film.drawing();
  if(action==='render'){
    const out=path.resolve(args[0]||path.join(dir,'export.mp4'));
    const workers=Number(process.env.OPENFILM_WORKERS||1);if(!Number.isInteger(workers)||workers<1||workers>4)fail('并行数须为 1 至 4');
    const target=args[1]?[dir,args[1]]:[dir];await drawing.render(target,{out,fps:30,workers,hardware:false});return;
  }
  if(action==='seek-check'){
    const opened=await drawing.open(dir),times=[1,5,1,0,5],hashes=[];
    try{for(const t of times){await opened.film.seek(t);hashes.push(createHash('sha256').update(await opened.film.capture()).digest('hex'));}}finally{await opened.close();}
    const passed=hashes[0]===hashes[2]&&hashes[1]===hashes[4];say({times,hashes,passed});if(!passed)process.exitCode=1;return;
  }
  fail('未知操作 '+action);
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
}
