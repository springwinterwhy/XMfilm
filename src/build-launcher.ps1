param([string]$Output = (Join-Path $PSScriptRoot '../XMfilm.exe'))
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
Push-Location $PSScriptRoot
try {
    & $compiler /nologo /target:winexe /codepage:65001 "/out:$([IO.Path]::GetFullPath($Output))" /win32icon:xmfilm.ico /resource:xmfilm-logo.png,XMfilm.Logo.png /r:System.Windows.Forms.dll /r:System.Drawing.dll Launcher.cs
    if ($LASTEXITCODE -ne 0) { throw 'XMfilm launcher build failed' }
} finally {
    Pop-Location
}
