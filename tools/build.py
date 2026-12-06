"""Build the Windows application from a clean checkout and optionally package an MSI."""
import argparse
import hashlib
from pathlib import Path
import shutil
import subprocess
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
NODE_VERSION = "v24.20.0"
NODE_SHA = "5c976096e04e5c2c1f091938926234cc9fbebfe9787ddd149351b3b0ecc707b5"
LICENSE_SHA = "5888dbb9a1d2b18f2c3e6c5f6af1b39de658372b402a0577b002777f14c62ace"

def verified(source, url, dest, expected):
    if source:
        shutil.copyfile(source,dest)
    else:
        request=urllib.request.Request(url,headers={"User-Agent":"XMfilm-build"})
        with urllib.request.urlopen(request,timeout=90) as response, dest.open("wb") as out:
            shutil.copyfileobj(response,out)
    if hashlib.sha256(dest.read_bytes()).hexdigest()!=expected:
        raise ValueError(f"Unexpected SHA-256 for {dest.name}")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out",type=Path,default=ROOT/"out")
    p.add_argument("--node",type=Path,help="Local official Windows x64 node.exe")
    p.add_argument("--node-license",type=Path,help="Local copy of the Node distribution LICENSE")
    p.add_argument("--wix",type=Path,help="Folder containing WiX 3.14.1 candle.exe and light.exe")
    a=p.parse_args()
    out=a.out.resolve();app=out/"app";app.mkdir(parents=True,exist_ok=False)
    for folder in ["src","sample","licenses","runtime"]:
        shutil.copytree(ROOT/folder,app/folder,ignore=shutil.ignore_patterns("__pycache__","*.pyc","node_modules"))
    shutil.copyfile(ROOT/"使用说明.txt",app/"使用说明.txt")
    (app/"tools").mkdir()
    shutil.copyfile(ROOT/"tools/deliver.py",app/"tools/deliver.py")
    shutil.copyfile(ROOT/"LICENSE",app/"licenses"/"XMfilm-MIT.txt")
    shutil.copyfile(ROOT/"NOTICE.md",app/"licenses"/"NOTICE.md")
    runtime=app/"runtime";node=runtime/"node.exe"
    verified(a.node,f"https://nodejs.org/dist/{NODE_VERSION}/win-x64/node.exe",node,NODE_SHA)
    verified(a.node_license,f"https://raw.githubusercontent.com/nodejs/node/{NODE_VERSION}/LICENSE",runtime/"NODE-LICENSE",LICENSE_SHA)
    npm=shutil.which("npm.cmd")
    if not npm:raise SystemExit("Install npm (Windows) to build XMfilm")
    subprocess.run([npm,"ci","--ignore-scripts","--no-audit","--no-fund"],cwd=runtime,check=True)
    for script in ["adapt-engine.mjs","studio-adapt.mjs","install-ui.mjs","install-brand.mjs","project-layout.mjs","brand-settings.mjs"]:
        subprocess.run([str(node),str(app/"src"/script)],check=True)
    subprocess.run(["powershell.exe","-NoProfile","-ExecutionPolicy","RemoteSigned","-File",str(app/"src/build-launcher.ps1"),"-Output",str(app/"XMfilm.exe")],check=True)
    if a.wix:
        from msi import package
        subprocess.run([str(node),str(ROOT/"tools/verify-layout.mjs"),str(app)],check=True)
        package(app,a.wix.resolve(),out/"XMfilm-0.1.2-windows-x64.msi")
    print(app)

if __name__=="__main__":main()

