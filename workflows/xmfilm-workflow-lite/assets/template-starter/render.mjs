import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {validate} from './scene.mjs';
const root=process.cwd(),runtime=path.resolve(process.env.VIDEO_WORKFLOW_RUNTIME||root),require=createRequire(path.join(runtime,'package.json'));
const raw=JSON.parse(fs.readFileSync('video.config.json','utf8')), c=validate(raw);
fs.mkdirSync('out',{recursive:true});
if(raw.engine==='remotion'){
 const {bundle}=await import(pathToFileURL(require.resolve('@remotion/bundler')).href);
 const {selectComposition,renderMedia,renderStill}=await import(pathToFileURL(require.resolve('@remotion/renderer')).href);
 const serveUrl=await bundle({entryPoint:path.join(root,'Root.jsx'),publicDir:path.join(root,'public'),webpackOverride:cfg=>({...cfg,resolve:{...cfg.resolve,modules:[path.join(runtime,'node_modules'),...(cfg.resolve?.modules||[])]}})});
 const browserExecutable=process.env.VIDEO_WORKFLOW_BROWSER||undefined;
 const composition=await selectComposition({serveUrl,id:'WorkflowTemplate',browserExecutable});
 await renderMedia({serveUrl,composition,codec:'h264',outputLocation:path.join(root,'out/video.mp4'),browserExecutable,concurrency:2});
 await renderStill({serveUrl,composition,frame:Math.min(composition.durationInFrames-1,Math.round(composition.durationInFrames*.78)),output:path.join(root,'out/cover.png'),browserExecutable});
} else if(raw.engine==='hyperframes'){
 await import('./build.mjs');
 const pkg=require.resolve('hyperframes/package.json'),meta=JSON.parse(fs.readFileSync(pkg,'utf8'));
 const cli=path.resolve(path.dirname(pkg),typeof meta.bin==='string'?meta.bin:meta.bin.hyperframes);
 const run=args=>{const r=spawnSync(process.execPath,[cli,...args],{cwd:root,stdio:'inherit',windowsHide:true,env:{...process.env,HYPERFRAMES_NO_TELEMETRY:'1',NODE_DISABLE_COMPILE_CACHE:'1'}});if(r.error)throw r.error;if(r.status!==0)throw Error(`HyperFrames failed (${r.status})`);};
 run(['render','.','--output','out/video.mp4','--fps',String(c.fps),'--workers','2','--no-browser-gpu']);
} else throw Error('engine must be remotion or hyperframes');
console.log('Rendered out/video.mp4');
