# XMfilm

XMfilm 是一款 Windows 本地视频剪辑器。打开项目后直接进入剪辑时间线。它支持 OpenFilm 原生工程，可编辑缩放和不透明度关键帧，导入独立的配乐、配音和音效轨，并导出视频。

## 安装和体验

1. 在 [GitHub Releases](https://github.com/springwinterwhy/XMfilm/releases/latest) 下载 Windows x64 的 `.msi` 安装包，双击安装。支持 Windows 10 1809 或更新版本及 Windows 11。
2. 从开始菜单打开 **XMfilm**，点击 **体验示例**，给示例工程选一个空目录。
3. 首次打开剪辑器或导出时，应用从上游下载并校验渲染浏览器和 FFmpeg，两份压缩包合计约 239 MB。准备好后即可在本机离线剪辑。剪辑界面在默认浏览器中打开。
4. 在时间线上选中画面片段，打开 **XMfilm 效果**，选择动效曲线或调整模糊强度。工程保存为 `film.html`，XMfilm 将工程编号、历史等资料保存在同目录的 `.xmfilm` 中。可以从剪辑器导出，也可以回到工作台点击 **导出 MP4**。

## XMfilm 适配版简易工作流

这套工作流基于 video-workflow-kit v0.8.2，适配 XMfilm 的剪辑时间线和 MP4 导出。解压后打开 `选择视频风格.html`，从 8 种风格、5 种动效和 3 套动画中各选一项，保存方案，再用 XMfilm 剪辑并交付可继续修改的工程。运行工作流需要 Python 3.9 或更高版本。

[下载简易工作流 ZIP](https://github.com/springwinterwhy/XMfilm/releases/download/workflow-lite-v0.8.2/xmfilm-workflow-lite-v0.8.2.zip) · [使用说明与源码](workflows/xmfilm-workflow-lite/)

## 功能

- **编辑和交付**　打开已有工程，新建或复制时间线，预览、撤销、重做并导出。可将剪辑工程、素材和成片一起交付。
- **动效**　六种缓动曲线来自 OpenCut Classic 的预设控制点。可用于缩放和不透明度，模糊强度支持单独调节。
- **声音**　选择本地音频和起始时间即可独立入轨。支持 WAV、MP3、FLAC 等常见格式。

## 从源码构建

在 Windows x64 上准备 Python 3.9+、npm 和 .NET Framework 4.x 编译器。构建脚本下载并校验固定版本的 Node 运行时，按 npm 锁文件安装 OpenFilm 0.5.3 并应用 XMfilm 的修改。

```powershell
python tools/build.py
```

运行 `out\app\XMfilm.exe` 体验构建结果。要同时生成 MSI，请解压 [WiX Toolset 3.14.1 的 wix314-binaries.zip](https://github.com/wixtoolset/wix3/releases/tag/wix3141rtm)，将包含 `candle.exe` 的目录传给 `--wix`。使用新的输出目录，例如 `python tools/build.py --out out-release --wix C:\Tools\wix314`。

## 离线准备

可在能联网的机器上运行下面的命令，提前准备并校验两项组件。命令会输出浏览器和媒体工具所在的目录。

```powershell
.\runtime\node.exe .\src\bridge.mjs components
```

也可将以下两个上游原始压缩包放入同一目录，设置环境变量 `XMFILM_DOWNLOAD_CACHE` 指向该目录，再运行 XMfilm。程序会校验随源码固定的 SHA-256。已带有 `browsers` 和 `media-tools` 的完整便携目录可直接使用。

- [Chrome Headless Shell 156.0.8078.4](https://storage.googleapis.com/chrome-for-testing-public/156.0.8078.4/win64/chrome-headless-shell-win64.zip)
- [FFmpeg 9.0.2 Essentials](https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-9.0.2-essentials_build.zip)

## 许可

XMfilm 自有代码采用 [MIT 许可证](LICENSE)，允许商业使用。品牌图可随 XMfilm 商用和分发。第三方组件、改编来源及品牌图使用范围见 [NOTICE.md](NOTICE.md)。

