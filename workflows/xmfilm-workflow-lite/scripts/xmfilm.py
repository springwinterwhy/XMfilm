"""Run the installed XMfilm editor from the workflow."""
import argparse
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import uuid
import webbrowser


def installation():
    candidates = [os.getenv('XMFILM_INSTALL_DIR')]
    if os.name == 'nt':
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, r'Software\XMfilm') as key:
                candidates.append(winreg.QueryValueEx(key, 'InstallDir')[0])
        except OSError:
            pass
    for value in filter(None, candidates):
        folder = Path(value).resolve()
        if all((folder / name).is_file() for name in ('XMfilm.exe', 'runtime/node.exe', 'src/bridge.mjs')):
            return folder
    raise FileNotFoundError('请安装并打开一次 XMfilm，或用 XMFILM_INSTALL_DIR 指定安装目录。')


def run(action, *args, capture=False):
    app = installation()
    command = [app/'runtime/node.exe', app/'src/bridge.mjs', action, *args]
    return subprocess.run(command, check=True, stdout=subprocess.PIPE if capture else None, encoding='utf-8')


def append(project, media, start, duration):
    if not (project/'film.html').is_file():
        raise ValueError('工程缺少 film.html')
    scene_files=('film.html','scene.html','scene.mjs','video.config.json','SOURCE.md','NOTICE.md','LICENSE')
    scene=media.is_dir() and all((media/name).is_file() for name in scene_files)
    if not scene and (media.suffix.lower() not in {'.mp4','.webm','.mov','.jpg','.jpeg','.png','.webp','.gif'} or not media.is_file()):
        raise ValueError('请选择已有的画面素材')
    if not math.isfinite(start) or not math.isfinite(duration) or start < 0 or duration <= 0:
        raise ValueError('起点须为非负秒数，片段时长须大于零')
    clip = 'shot-' + uuid.uuid4().hex
    relative = Path('assets') / (clip + media.suffix.lower())
    if scene:
        relative=Path('assets') / clip / 'scene.html'
    asset = project / relative
    asset.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        ops = Path(tmp)/'edit.json'
        ops.write_text(json.dumps([{'op':'insert','track':0,'at':start,
            'clip':{'id':clip,'src':relative.as_posix(),'time':[0,duration],'attrs':{'title':media.stem}}}], ensure_ascii=False),encoding='utf-8')
        if scene:
            for name in scene_files:
                shutil.copyfile(media/name,asset.parent/name)
        else:
            shutil.copyfile(media,asset)
        try:
            return run('edit',project,ops)
        except subprocess.CalledProcessError:
            if clip not in (project/'film.html').read_text(encoding='utf-8'):
                if scene:
                    for name in scene_files:
                        (asset.parent/name).unlink(missing_ok=True)
                    asset.parent.rmdir()
                else:
                    asset.unlink(missing_ok=True)
            raise


def main():
    parser = argparse.ArgumentParser(description='打开、检查、修改和导出 XMfilm 工程')
    sub = parser.add_subparsers(dest='action', required=True)
    for name in ('create','check','studio','edit','append','render'):
        p = sub.add_parser(name)
        p.add_argument('project',type=Path)
        if name == 'studio':
            p.add_argument('--show',action='store_true',help='在默认浏览器中打开')
        if name == 'edit':
            p.add_argument('operations',type=Path)
        if name == 'append':
            p.add_argument('media',type=Path)
            p.add_argument('--at',type=float,required=True)
            p.add_argument('--seconds',type=float,required=True)
        if name == 'render':
            p.add_argument('output',type=Path)
    a = parser.parse_args()
    project = a.project.resolve()
    if project.name.lower() == 'film.html' and project.is_file():
        project = project.parent
    try:
        if a.action=='append':
            append(project,a.media,a.at,a.seconds)
        elif a.action=='studio':
            url=run('studio',project,capture=True).stdout.strip().splitlines()[-1]
            print(url)
            if a.show:
                webbrowser.open(url)
        elif a.action=='edit':
            run('edit',project,a.operations.resolve())
        elif a.action=='render':
            out=a.output.resolve()
            if out.suffix.lower()!='.mp4' or out.exists():
                raise ValueError('请选择新的 .mp4 输出文件')
            out.parent.mkdir(parents=True,exist_ok=True)
            with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
                movie=Path(tmp)/'render.mp4'
                run('render',project,movie)
                movie.rename(out)
            print(out)
        else:
            run(a.action,project)
    except (OSError,ValueError,subprocess.CalledProcessError) as exc:
        parser.exit(1,str(exc)+'\n')


if __name__=='__main__':
    main()

