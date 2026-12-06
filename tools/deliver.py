"""Assemble a self-contained editable XMfilm project with its finished video."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

def main():
    ap=argparse.ArgumentParser(description="交付可编辑工程、播放器环境与成片")
    ap.add_argument("project",type=Path);ap.add_argument("delivery",type=Path)
    ap.add_argument("--source",type=Path);ap.add_argument("--video",type=Path)
    ap.add_argument("--app",type=Path,required=True,help="XMfilm 安装目录")
    a=ap.parse_args()
    project=a.project.resolve()
    if project.is_file() and project.name=="film.html":project=project.parent
    target=a.delivery.resolve()
    app=a.app.resolve()
    if target.exists():ap.error("交付目录已存在，请指定新目录")
    if not (project/"film.html").is_file():ap.error("所选工程缺少 film.html")
    roots=[project,app]
    if a.source:
        if not a.source.is_dir():ap.error("源码目录不存在")
        roots.append(a.source.resolve())
    if any(target.is_relative_to(p) for p in roots):ap.error("请在工程、源码和应用目录之外建立交付包")
    if a.video and not a.video.is_file():ap.error("成片文件不存在")
    target.parent.mkdir(parents=True,exist_ok=True)
    components=json.loads(subprocess.check_output([str(app/"runtime"/"node.exe"),str(app/"src"/"bridge.mjs"),"components"],encoding="utf8"))
    external={"browsers":Path(components["browser"]),"media-tools":Path(components["media"])}
    with tempfile.TemporaryDirectory(prefix=".xmfilm-",dir=target.parent) as tmp:
        stage=Path(tmp)/"bundle";stage.mkdir()
        for name in ["XMfilm.exe","runtime","media-tools","browsers","src","tools","sample","licenses","使用说明.txt"]:
            src=external.get(name,app/name);dst=stage/name
            if src.is_dir():shutil.copytree(src,dst,ignore=shutil.ignore_patterns("__pycache__"))
            else:shutil.copy2(src,dst)
        def skip(folder,files):
            names={".git",".film",".workflow-local","node_modules","__pycache__"}
            if Path(folder).name in {".openfilm",".xmfilm"}:names.update({"id","cache","history","media-runs"})
            return names.intersection(files)
        shutil.copytree(project,stage/"project",ignore=skip)
        if a.source:shutil.copytree(a.source,stage/"engine-source",ignore=skip)
        bridge=[str(stage/"runtime"/"node.exe"),str(stage/"src"/"bridge.mjs")]
        subprocess.run(bridge+["check",str(stage/"project")],check=True)
        if a.video:shutil.copy2(a.video,stage/("成片"+a.video.suffix))
        else:subprocess.run(bridge+["render",str(stage/"project"),str(stage/"成片.mp4")],check=True)
        stage.rename(target)
    print(target)
    return 0

if __name__=="__main__":main()
