"""Create an editable scene using the visual selection exported by the offline picker."""
import argparse
from html import escape
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from engine import configure
from xmfilm import installation

ROOT = Path(__file__).resolve().parents[1]
STARTER = ROOT/'assets/template-starter'
FIELDS = {'brand','title','subtitle','width','height','duration','labels','categories','values',
          'lineValues','barLabel','lineLabel','lineUnit','source','features','cta'}
TITLES = {'decision-tree':'从想法到成片','nyt-graph':'一组数据的变化','product-promo':'产品功能一览'}


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def configuration(selection, custom, portrait):
    catalog = read(ROOT/'assets/presets.json')
    if not isinstance(selection,dict) or selection.get('format')!='xmfilm-workflow-lite/1':
        raise ValueError('请使用本精简版选择页保存的方案')
    chosen={}
    for field,group in [('style','styles'),('effect','effects'),('animation','animations')]:
        chosen[field]=next((item for item in catalog[group] if item['id']==selection.get(field)),None)
        if not chosen[field]:
            raise ValueError('无效的选项：'+field)
    if not isinstance(custom,dict) or set(custom)-FIELDS:
        raise ValueError('内容配置包含未支持的字段，请参见使用说明')
    template=chosen['animation']['id']
    theme=chosen['style']['theme']
    return {'width':720 if portrait else 1280,'height':1280 if portrait else 720,'fps':30,
            'duration':{'decision-tree':10,'nyt-graph':15,'product-promo':20}[template],
            'title':TITLES[template],**custom,'template':template,'style':chosen['style']['id'],
            'effect':chosen['effect']['id'],'accent':theme['accent'],'theme':theme}


def check_scene(folder, config):
    # Validate against the same scene code used by all renderers.
    local_node=shutil.which('node') if config.get('engine')!='xmfilm' else None
    node=local_node or installation()/'runtime/node.exe'
    expression="import fs from 'node:fs';import {scene} from './scene.mjs';scene(JSON.parse(fs.readFileSync('video.config.json','utf8')))"
    subprocess.run([node,'--input-type=module','-e',expression],cwd=folder,check=True)


def native_scene(folder, config):
    code=(folder/'scene.mjs').read_text(encoding='utf-8')
    shared='\n'.join(s.removeprefix('export ') for s in code.splitlines())
    value=json.dumps(config,ensure_ascii=False).replace('<',r'\u003c')
    return ('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'
            'html,body,main{width:100%;height:100%;margin:0;overflow:hidden}svg{display:block}</style>'
            '<main id="art"></main><script>\n'+shared+'\nconst config='+value+';\n'
            'const art=document.getElementById("art");window.film={width:config.width,height:config.height,'
            'duration:config.duration,frame(t){art.innerHTML=markup(config,t)}};window.film.frame(0);'
            '</script></html>\n')


def create(target, selection, custom, portrait, engine):
    if target.exists():
        raise ValueError('目标已存在，请使用新目录')
    config=configuration(selection,custom,portrait)
    config['engine']=engine
    target.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        stage=Path(tmp)/'scene'
        stage.mkdir()
        names=['scene.mjs','SOURCE.md','LICENSE','NOTICE.md']
        if engine!='xmfilm':
            names+=['render.mjs','build.mjs','GSAP-LICENSE.txt','Root.jsx']
        for name in names:
            shutil.copy2(STARTER/name,stage/name)
        (stage/'video.config.json').write_text(json.dumps(config,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        check_scene(stage,config)
        if engine=='xmfilm':
            (stage/'scene.html').write_text(native_scene(stage,config),encoding='utf-8')
            doc=(f'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
                 f'<meta name="viewport" content="width={config["width"]}, height={config["height"]}">'
                 f'<title>{escape(config["title"])}</title></head><body><section>'
                 f'<iframe id="scene" src="scene.html#t=0,{config["duration"]}"></iframe>'
                 '</section></body></html>\n')
            (stage/'film.html').write_text(doc,encoding='utf-8')
        else:
            (stage/'public').mkdir()
            configure(stage,engine)
        stage.rename(target)


def refresh(folder):
    config=read(folder/'video.config.json')
    if config.get('engine')!='xmfilm' or not (folder/'film.html').is_file():
        raise ValueError('请选择本工作流创建的 XMfilm 镜头')
    check_scene(folder,config)
    with tempfile.NamedTemporaryFile('w',dir=folder,encoding='utf-8',delete=False) as tmp:
        pending=Path(tmp.name)
        tmp.write(native_scene(folder,config))
    try:
        os.replace(pending,folder/'scene.html')
    finally:
        pending.unlink(missing_ok=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest='action',required=True)
    p=sub.add_parser('create')
    p.add_argument('target',type=Path)
    p.add_argument('--choice',type=Path,required=True)
    p.add_argument('--config',type=Path)
    p.add_argument('--engine',choices=['xmfilm','remotion','hyperframes'],default='xmfilm')
    p.add_argument('--portrait',action='store_true')
    sub.add_parser('refresh').add_argument('target',type=Path)
    args=parser.parse_args()
    try:
        if args.action=='create':
            create(args.target.resolve(),read(args.choice),read(args.config) if args.config else {},args.portrait,args.engine)
        else:
            refresh(args.target.resolve())
    except (OSError,ValueError,subprocess.CalledProcessError) as exc:
        parser.exit(1,str(exc)+'\n')
    print(args.target.resolve())


if __name__=='__main__':
    main()

