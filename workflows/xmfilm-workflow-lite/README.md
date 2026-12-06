# XMfilm 视频制作工作流 · 开源精简版

此版基于小满的 video-workflow-kit v0.8.2。适用于 Windows x64，工作流使用 Python 3.9 或更新版本。时间线剪辑和 MP4 导出使用 XMfilm。首次使用编辑器时请让它准备好所需组件。[下载 XMfilm](https://github.com/springwinterwhy/XMfilm/releases/latest)

1. 解压整个目录，打开 [选择视频风格](选择视频风格.html)。从 8 种风格、5 种动效和 3 套动画各选一项。预览会立即更新，点击「保存方案」下载 `video-style-choice.json`。
2. 把需求、素材和这个方案交给制作助手，请它读取本目录的 [工作流](SKILL.md)。也可以把整个 `xmfilm-workflow-lite` 文件夹放入助手的技能目录。
3. 助手用 XMfilm 打开工程、编辑时间线并导出 MP4。保留整个工程文件夹才能继续修改。

## 从命令行制作

以下命令在解压目录中运行，把方案文件放在当前目录。示例目录位于当前目录的上一级。

```powershell
python scripts/workflow.py doctor
python scripts/workflow.py init "../我的短片" --name "我的短片" --route original
python scripts/templates.py create "../我的短片/剪辑" --choice video-style-choice.json --portrait
python scripts/xmfilm.py studio "../我的短片/剪辑" --show
python scripts/xmfilm.py render "../我的短片/剪辑" "../我的短片/deliverables/成片.mp4"
```

`--config 内容.json` 可以设置 title、subtitle、brand、cta、features、labels、categories、values、lineValues、barLabel、lineLabel、lineUnit、source、width、height、duration。流程图的 labels 有 7 项，产品画布的 features 有 3 项。数据图的 categories、values、lineValues 长度相同，均为 2 至 8 项。单个模板镜头支持 6 至 120 秒。去掉 `--portrait` 可创建横屏镜头。修改工程里的 `video.config.json` 后运行 `python scripts/templates.py refresh "../我的短片/剪辑"` 更新画面；如更改时长或画幅，在时间线中同步调整。

增加镜头时先创建第二个镜头目录，再运行以下命令。起点和时长以秒计，同一入口也接受本地图片、MP4 和 WebM。

```powershell
python scripts/xmfilm.py append "../我的短片/剪辑" "../第二个镜头" --at 10 --seconds 6
python scripts/xmfilm.py check "../我的短片/剪辑"
```

已有稿件、参考片和素材剪辑分别使用 script、reference 和 edit 路线。已有 XMfilm 工程可直接使用 studio、check、edit 和 render。若需要用原版制作引擎制作独立镜头，在 create 后加 `--engine remotion` 或 `--engine hyperframes`。进入生成的镜头目录，安装 Node.js 和 npm 后用 `npm ci`、`npm run render` 生成 `out/video.mp4`，再用 append 加入 XMfilm，交付时保留镜头源码。

## 许可

小满原创工作流代码使用 [MIT](LICENSE)，可商用。改编的模板、配色资料及随附第三方声明见 [来源说明](NOTICE.md)。

