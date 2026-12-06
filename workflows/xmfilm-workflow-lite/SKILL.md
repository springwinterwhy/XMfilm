---
name: xmfilm-workflow-lite
description: 用 XMfilm 制作可继续编辑的视频。从想法、参考片、脚本或素材进入，使用精简版的离线选择页确定画面，制作镜头、剪辑、审片并交付 MP4 和原生工程。
---

# XMfilm 视频制作工作流

收到续作先看 project.json 和现有 film.html。新项目用 `scripts/workflow.py init` 记录名称与 reference、original、script 或 edit 路线。沿用已经确定的脚本、画幅与选择，保留原始素材。默认使用安装的 XMfilm。命令示例和依赖见 [使用说明](README.md)。

1. 整理受众、发布平台、时长与目标。把稿件拆成镜头，记录各镜的内容、素材、修改依据、起点与时长。在 project.json 及对应目录保存需求、分镜和素材来源。
2. 需要选择画面时呈现 [离线选择页](选择视频风格.html)。读取用户保存的 video-style-choice.json，存入项目 style 目录。每个镜头可使用自己的方案。明确指定效果或委托代选时，可按相同格式记录选择。已有素材只做裁剪时直接进入剪辑。
3. 用 scripts/templates.py create 和真实文案、数据生成可编辑镜头。先审看片段，再展开全片。原引擎镜头保留源码，交给 XMfilm 编排时用实际渲染的素材。
4. 通过 scripts/xmfilm.py 创建、打开、改动或检查时间线。append 会复制本地画面素材或完整的原生镜头并保留可修改的来源。检查镜头连接、画面比例、文字安全区。修订原生镜头时在它自己的目录中更新 video.config.json 后执行 refresh。
5. 用 render 导出 MP4，解码或播放成片，检查首、中、尾与转场。交付 MP4、XMfilm 工程目录及使用到的素材和镜头源文件。用 scripts/workflow.py validate 检查项目记录；媒体与界面以实际检查结果为准。

