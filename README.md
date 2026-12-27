# Yukiori

[Project Yukiori 官网](https://project-yukiori.github.io/) · 简体中文 / English / 日本語

首页展示同一段角色动作如何按时间轴定位、按经过的时间推进。动作切换示例可以拖动时间轴，观察跨片切换前后的源帧、局部帧与根骨位置。还能在运动曲线练习中调整控制点，与匀速参考比较。三语手册包含 MDA 角色动画、导出、.NET 接入和插件编写。帧区间计算器与插件设置检查仅用于文中示例。

## 构建与预览

在仓库根目录使用 Node.js 24，无需安装依赖。

```sh
node source/build.cjs --out=.
```

请通过本地静态 HTTP 服务打开仓库根目录。直接打开生成的 `index.html` 可以阅读手册，但文件协议无法载入角色演示模块。页面不依赖外部脚本、字体或分析服务。站内阅读、搜索、示例和许可全文均可离线使用。GitHub Pages 从 `main` 根目录发布。修改源码后请同时更新生成页。分享预览图 `yukiori.png` 来自英文首页。

## [WebGL 角色演示](https://project-yukiori.github.io/#character)

选择解压后的 PMX 模型文件夹，或同时选择模型与贴图。文件只在当前页面读取。进入手册、切换语言或卸载模型后需重新选取。未内置角色，贴图路径只匹配所选文件，缺失时显示提示。

演示需要 WebGL 2 和浮点渲染目标。预览使用 Yukiori 的 WebGL 移植版，可对比基础光照、调整灯光和取景、预览单个顶点表情。导入时按材质索引分析顶点、骨权重、相对眼位与表情覆盖，名称和贴图名辅助判断。结果保存在当前模型内。可从 mount 返回的 parts 核对理由、贴图状态与实际角色，第五参数可按材质索引指定角色。仅展示绑定姿态，未接入骨骼动画、物理、MME、球面贴图或自定义 Toon。单个 PMX 限 128 MiB、60 万顶点、512 个材质，贴图按预算缩放，透明合成最多四层。

浏览器按需从本站加载 [stage](stage/) 内的模块。Three.js r180 来自 three@0.180.0 的 build/three.core.min.js 和 build/three.module.min.js，保留原 [MIT 许可](stage/THREE-LICENSE.txt)。

## 示例和品牌

示例取自 MikuDance Advance 提交 `a9d24182f86c6e6026fd446caa26a3c320928bb5` 的 `docs/development/first-character.md`、`scripts/sdk/README.md` 和 `scripts/sdk/sample/` 中的 CharacterHost、Cpu、Modern、Physics 与 Plugin 源码。插件示例取自 `docs/development/plugins/quickstart.md` 和 `examples/Mda.HelloPlugin/mda-plugin.json`。节选保留在 [extracts.json](source/extracts.json)，提取规则见 [build.cjs](source/build.cjs)。浏览器根据 Cpu 示例的轨迹计算根骨位置，未运行原生引擎。

MDA 和 Yukiori 示例版权归原作者所有，Copyright (c) 2026 luochen Yukitsune。上述版本的原创代码与文档适用 [MPL-2.0](LICENSE)。Yukiori 字标和雪花标志的使用权不随示例代码许可授予。
