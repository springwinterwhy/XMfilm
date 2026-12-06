"""Generate a per-user Windows Installer package from a built XMfilm directory."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import tempfile
import uuid
import xml.etree.ElementTree as ET

UPGRADE="78DA8405-2B64-49DE-AE1C-0988EECED4C9"
def ident(prefix,text):
    return prefix+hashlib.sha256(text.encode("utf8")).hexdigest()[:24]
def el(parent,tag,**attrs):
    return ET.SubElement(parent,tag,attrs)

def package(app,wix,out):
    if not (app/"XMfilm.exe").is_file():raise ValueError("Missing XMfilm application")
    root=ET.Element("Wix",xmlns="http://schemas.microsoft.com/wix/2006/wi")
    prod=el(root,"Product",Id="*",Name="XMfilm",Language="2052",Codepage="936",Version="0.1.0",Manufacturer="springwinterwhy",UpgradeCode=UPGRADE)
    el(prod,"Package",InstallerVersion="500",Compressed="yes",InstallScope="perUser",InstallPrivileges="limited",Platform="x64",SummaryCodepage="936")
    el(prod,"MajorUpgrade",DowngradeErrorMessage="已安装更高版本的 XMfilm。")
    el(prod,"MediaTemplate",EmbedCab="yes",CompressionLevel="medium")
    el(prod,"Property",Id="ARPURLINFOABOUT",Value="https://github.com/springwinterwhy/XMfilm")
    el(prod,"Icon",Id="XMfilmIcon",SourceFile=str(app/"src/xmfilm.ico"))
    el(prod,"Property",Id="ARPPRODUCTICON",Value="XMfilmIcon")
    # With per-user registry key paths, Windows Installer needs the original
    # file directory on repair and removal, including command-line installations.
    saved=el(prod,"Property",Id="INSTALLDIR",Secure="yes")
    el(saved,"RegistrySearch",Id="FindInstalledXmfilm",Root="HKCU",Key=r"Software\XMfilm\Installer",Name="InstallPath",Type="raw",Win64="yes")
    drive=el(prod,"Directory",Id="TARGETDIR",Name="SourceDir")
    local=el(drive,"Directory",Id="LocalAppDataFolder")
    programs=el(local,"Directory",Id="UserPrograms",Name="Programs")
    dirs={".":el(programs,"Directory",Id="INSTALLDIR",Name="XMfilm")}
    menu=el(el(drive,"Directory",Id="ProgramMenuFolder"),"Directory",Id="XMMenu",Name="XMfilm")
    feature=el(prod,"Feature",Id="Complete",Title="XMfilm",Level="1")
    def component(folder,key):
        cid=ident("C",key)
        guid=str(uuid.uuid5(uuid.UUID(UPGRADE),key)).upper()
        c=el(folder,"Component",Id=cid,Guid=guid,Win64="yes")
        el(feature,"ComponentRef",Id=cid)
        return c
    for folder in [app]+sorted(p for p in app.rglob("*") if p.is_dir()):
        rel=folder.relative_to(app);name=rel.as_posix()
        if name!=".":
            dirs[name]=el(dirs[rel.parent.as_posix()],"Directory",Id=ident("D",name),Name=folder.name)
        entries=sorted(p for p in folder.iterdir() if p.is_file())
        if not entries:continue
        c=component(dirs[name],"directory/"+name)
        el(c,"RegistryValue",Root="HKCU",Key=r"Software\XMfilm\Installer",Name=ident("D",name),Type="integer",Value="1",KeyPath="yes")
        for file in entries:
            file_id=ident("F",file.relative_to(app).as_posix())
            el(c,"File",Id=file_id,Source=str(file),Name=file.name)
        el(c,"RemoveFolder",Id=ident("R",name),On="uninstall")
    c=component(menu,"start-menu")
    el(c,"Shortcut",Id="XMfilmShortcut",Name="XMfilm",Target="[INSTALLDIR]XMfilm.exe",WorkingDirectory="INSTALLDIR",Icon="XMfilmIcon")
    el(c,"RemoveFolder",Id="RemoveXMMenu",On="uninstall")
    el(c,"RegistryValue",Root="HKCU",Key=r"Software\XMfilm",Name="InstallDir",Type="string",Value="[INSTALLDIR]",KeyPath="yes")
    el(c,"RegistryValue",Root="HKCU",Key=r"Software\XMfilm\Installer",Name="InstallPath",Type="string",Value="[INSTALLDIR]")
    el(prod,"UIRef",Id="WixUI_Minimal")
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        tmp=Path(tmp)
        rtf=tmp/"license.rtf"
        license_text=(app/"licenses/XMfilm-MIT.txt").read_text(encoding="utf8").replace("\n",r"\par "+"\n")
        rtf.write_text(r"{\rtf1\ansi\deff0{\fonttbl{\f0 Segoe UI;}}\f0\fs18 "+license_text+"}",encoding="ascii")
        el(prod,"WixVariable",Id="WixUILicenseRtf",Value=str(rtf))
        wxs=tmp/"XMfilm.wxs";obj=tmp/"XMfilm.wixobj"
        ET.ElementTree(root).write(wxs,encoding="utf-8",xml_declaration=True)
        subprocess.run([str(wix/"candle.exe"),"-nologo","-arch","x64","-out",str(obj),str(wxs)],check=True)
        subprocess.run([str(wix/"light.exe"),"-nologo","-sval","-spdb","-ext","WixUIExtension","-cultures:zh-CN","-out",str(out),str(obj)],check=True)
    print(out)

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ["app","wix","out"]:p.add_argument(arg,type=Path)
    a=p.parse_args();package(a.app.resolve(),a.wix.resolve(),a.out.resolve())

