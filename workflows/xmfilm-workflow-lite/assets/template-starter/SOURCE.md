# 模板来源与改动

三个适配的视觉结构来源于 OpenMotion 内置的 decision-tree、nyt-graph、product-promo，其原始来源为 HeyGen Hyperframes 官方示例。

- OpenMotion 固定提交：05a28737dc8e12da3909219b81eda812c99a112e，目录 template-library。
- 上游示例提交：3baf81f9a92615507f76fe8de33e489034ee77ec，目录 registry/examples。
- 来源：https://github.com/nexu-io/openmotion/tree/05a28737dc8e12da3909219b81eda812c99a112e/template-library
- 原始项目与示例按 Apache-2.0 分发，附 LICENSE 和上游 NOTICE。

本适配重新实现了节点逐级展开、柱线图递进和协作画布三种结构。改为共享的可定位时间的 SVG 场景，分别通过 Remotion 原生 Composition 和 HyperFrames HTML/GSAP 渲染。增加中文文案、可调品牌色、图表数据、时长、横竖构图与源工程交付。省略原产品示例的 Figma 标志与品牌素材，使用中性示例内容；不是逐帧复制，也不是任意模板转换器。

字体采用系统 Arial/微软雅黑/Noto Sans CJK SC 回退，没有捆绑系统字体。跨机器交付需核对实际中文字体与用途，文字测量和视觉检查不能省略。图表默认数据仅为示例，不用于真实商业主张。

依赖安装后按各包自身许可证使用，附带依赖名和锁定版本不代表已分发其运行时或授权客户所有商业用法。
