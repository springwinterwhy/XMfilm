import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const exec = promisify(execFile);
const specs = {
  browser: {
    folder:'browsers', version:'chromium_headless_shell-1248', archive:'chrome-headless-shell-win64.zip',
    url:'https://storage.googleapis.com/chrome-for-testing-public/156.0.8078.4/win64/chrome-headless-shell-win64.zip',
    sha:'5af4c82cf4b351ec4bad4c71dcf938af14fccea8a0eb0d5c2a7b49ccc922698c',
    required:['chromium_headless_shell-1248/chrome-headless-shell-win64/chrome-headless-shell.exe']
  },
  media: {
    folder:'media-tools', version:'ffmpeg-9.0.2', archive:'ffmpeg-9.0.2-essentials_build.zip',
    url:'https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-9.0.2-essentials_build.zip',
    sha:'60f467265b1e312373dbcd92200c2618a74850f98d3d078e94296bb3fa2047ba',
    required:['ffmpeg.exe','ffprobe.exe']
  }
};
const ready=(dir,spec)=>spec.required.every(f=>fs.existsSync(path.join(dir,f)));
async function hash(file) {
  const digest=createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) digest.update(chunk);
  return digest.digest('hex');
}
export function componentPaths(app,home) {
  return Object.fromEntries(Object.entries(specs).map(([id,s])=>{
    const bundled=path.join(app,s.folder);
    return [id,ready(bundled,s)?bundled:path.join(home,'components',s.version,s.folder)];
  }));
}
async function prepare(id,dest) {
  const s=specs[id];
  if(ready(dest,s))return;
  const parent=path.dirname(dest);
  fs.mkdirSync(parent,{recursive:true});
  const tmp=fs.mkdtempSync(path.join(parent,'.install-'));
  try {
    let archive=path.join(tmp,s.archive);
    const cached=process.env.XMFILM_DOWNLOAD_CACHE && path.join(process.env.XMFILM_DOWNLOAD_CACHE,s.archive);
    if(cached && fs.existsSync(cached)) archive=cached;
    else {
      const exe=path.join(process.env.SystemRoot,'System32','curl.exe');
      try {
        await exec(exe,['--fail','--location','--silent','--show-error','--retry','2','--connect-timeout','25','--max-time','1800','--output',archive,s.url],{windowsHide:true});
      } catch {
        // Windows Internet Options may specify a proxy that curl does not use.
        const ps=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
        const cmd="$ErrorActionPreference='Stop'; [Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; (New-Object Net.WebClient).DownloadFile($env:XMFILM_COMPONENT_URL,$env:XMFILM_COMPONENT_TEMP)";
        await exec(ps,['-NoProfile','-NonInteractive','-Command',cmd],{windowsHide:true,timeout:1800000,env:{...process.env,XMFILM_COMPONENT_URL:s.url,XMFILM_COMPONENT_TEMP:archive}});
      }
    }
    if(await hash(archive)!==s.sha)throw Error(s.archive+' 校验失败');
    const unpack=path.join(tmp,'unpacked'),stage=path.join(tmp,'ready');
    fs.mkdirSync(unpack);fs.mkdirSync(stage);
    await exec(path.join(process.env.SystemRoot,'System32','tar.exe'),['-xf',archive,'-C',unpack],{windowsHide:true});
    if(id==='browser'){
      const rev=path.join(stage,s.version);
      fs.mkdirSync(rev);
      fs.renameSync(path.join(unpack,'chrome-headless-shell-win64'),path.join(rev,'chrome-headless-shell-win64'));
      fs.writeFileSync(path.join(rev,'INSTALLATION_COMPLETE'),'');
    }else{
      const upstream=path.join(unpack,'ffmpeg-9.0.2-essentials_build');
      for(const name of s.required)fs.renameSync(path.join(upstream,'bin',name),path.join(stage,name));
      for(const name of ['LICENSE','README.txt'])fs.copyFileSync(path.join(upstream,name),path.join(stage,name));
    }
    if(!ready(stage,s))throw Error('下载的组件不完整');
    try {fs.renameSync(stage,dest);} catch(error){if(!ready(dest,s))throw error;}
  } catch(e) {throw new Error('准备 '+s.version+' 失败。可以重新尝试，或提供已校验的离线组件。\n'+e.message);}
  finally {fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3});}
}
export async function ensureComponents(paths,ids=['media','browser']) {
  for(const id of ids)await prepare(id,paths[id]);
  return paths;
}
