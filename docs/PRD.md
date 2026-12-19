# Light Board · 产品与技术规格（唯一文档）

> **本仓唯一产品文档。** 承载：产品规则 / 功能状态 / 明确不做 / 技术约束 / 变更日志。
> 结构描述（目录、安装、命令、数据格式字段）见 [../README.md](../README.md) 与 [../FORMAT.md](../FORMAT.md)，**本文不复制**。
> 维护规则：新功能先进 §3 挂状态；每次改动在 §5 记一行。**禁止第二份设计文档。**

> ⚠️ 本 PRD 由仓库现状整理，**待产品负责人校准**。

---

## 1. 定位与边界

**是什么**：Obsidian 里的**轻量无限画板**（Light Board）——一个画板就是一个库内 `.lbrd` JSON 文件，用来画流程图、整理想法、贴便签和引用库内笔记。

| 项 | 值 |
|---|---|
| 使用者 | Obsidian 用户；自己也是重度使用者 |
| 形态 | Obsidian 桌面端社区插件（`isDesktopOnly: true`） |
| 分发 | GitHub 公开仓 + 社区插件目录（计划上架） |
| 数据 | 仅本地 `.lbrd` 文件；无后端、无账号、无遥测 |

**🚫 明确不做**：

- 🚫 不做云端账号、协作、同步、遥测——数据只在本机库内。
- 🚫 不接 AI 服务——只提供本地 JSON 格式与脚本 API，让外部工具来读写。
- 🚫 不做移动端（`isDesktopOnly` 保持 true）。
- 🚫 不做无限嵌套的图形编辑器功能（PDF、表格等）——它是轻画板，不是 Figma / Miro。
- 🚫 不因「重构」改 `.lbrd` 字段名或删旧字段兼容（`board` / `lb` / `draw` 旧后缀与 `color` 旧字段都要能读）。

## 2. 产品规则

- **一切可撤销**：拖动、改大小、连线、样式、排版、删除等都进撤销栈（最多 100 步），⌘Z 可退回。
- **保存是自动的**：布局变更后 400ms 写入文件；外部修改在无本地未保存变更时自动重载。
- **分区永远是背景**：分区单独一层，位于节点与连线之下；移除分区只去背景、保留内容。
- **不给用户改数据**：测试只用临时 `.lbrd`，绝不写用户的 `画板.lbrd`。
- **界面语言**：默认跟随 Obsidian（简体中文→中文，其它→英文），可手动指定；切换后无需重启，立即生效。
- **上架规范**：`manifest.id=light-board`，显示名 `Light Board`，版本三段式，Release tag = manifest version，产物 `main.js` / `manifest.json` / `styles.css`。

## 3. 功能状态

> 徽标：✅ 已上线 ｜ 🚧 开发中 ｜ 🗓 已排期 ｜ 💭 构想 ｜ ⛔ 不做

| ID | 功能 | 状态 | 说明 |
|---|---|---|---|
| F01 | 形状 / 便签 / 文本 / 笔记卡片 / 分区 | ✅ | 20+ 形状、双击改字、层级、复制粘贴、撤销重做 |
| F02 | 连线（曲线 / 折线 / 直线） | ✅ | 锚点吸附、连线说明、箭头、折线中段拖拽改走线（`route`）、重置走线 |
| F03 | 四边 + 四角改大小 | ✅ | 形状 / 便签 / 文本 / 笔记卡片 / 分区都可拖边线；普通节点的边线让开连线锚点，分成两段，锚点优先 |
| F04 | 对齐参考线与吸附、框选、自动布局 | ✅ | 拖动 / 改大小时吸附 |
| F05 | Mermaid / draw.io 导入 | ✅ | flowchart / stateDiagram / subgraph；draw.io XML 与压缩数据 |
| F06 | PNG 导出 / 画板 JSON 导入导出 | ✅ | 2 倍 PNG |
| F07 | 中英双语界面 + 设置中心 | ✅ | 设置：界面语言 / 新建画板默认文件夹 / 网格背景 / 问题反馈 |
| F08 | AI 脚本 API（read / draw / layout / check / toMermaid / exportPng） | ✅ | 见 FORMAT.md；`toMermaid` 把画板导回 Mermaid flowchart，可再导入 |
| F12 | 画板内查找 | ✅ | ⌘/Ctrl+F 打开查找条；命中的节点 / 连线说明高亮，其余元素变暗；Enter 下一处、Shift+Enter 上一处、Esc 关闭。多个关键词用空格隔开表示都要包含 |
| F13 | 聚焦选中 | ✅ | 选中节点后放大到选区、其余元素变暗；Esc 或「适配视图」退出。入口：右键菜单、「更多」菜单、命令 |
| F09 | 社区插件上架 | 🚧 | GitHub 仓库、Release、obsidian-releases PR 待办 |
| F10 | 自定义主题 / 配色深度定制 | 💭 | 构想，未排期 |
| F11 | 移动端支持 | ⛔ | 不做 |

## 4. 技术约束

- **单文件入口**：`main.js` 是 CommonJS，无构建、无第三方运行时依赖；`styles.css` 全部样式；改完只需 `node --check main.js`。
- **纯函数与 DOM 分层**：`parseDoc`、`serializeDoc`、`edgeGeometry`、`layoutPositions` 等纯函数导出于 `module.exports._test` 供测试。
- **DOM 安全**：不用 `innerHTML` 注入用户内容；内置 SVG 标记用 `DOMParser` 解析后 `importNode`。
- **Theme 兼容**：颜色走 Obsidian CSS 变量；弹窗 / 菜单用 Obsidian 自带 `Modal`、`Menu`、`Setting`。
- **样式隔离**：类名统一 `.lb-` / `.light-board-root` 前缀，只使用 Obsidian 主题变量，不覆盖全局类。
- **设置定义**：`getSettingDefinitions()` 给新版设置中心（1.13+），`display()` 是旧版回退；两处逻辑一致。`__t()` 是唯一双语入口。
- **兼容**：`minAppVersion: 1.8.7`；`getLanguage()`、`getSettingDefinitions` 全部有特征检测或回退。

## 5. 变更日志

| 日期 | 变更 |
|---|---|
| 2026-12-17 | 普通元素（形状/便签/文本/笔记卡片）选中后增加四边拖拽改大小；段式边线把手让开连线锚点 |
| 2026-12-17 | 设置中心补齐：界面语言（自动/简体中文/English）、新建画板默认文件夹、网格背景、问题反馈；全量 UI 双语化 |
| 2026-12-17 | 上架准备：补齐 README / AGENTS / PRD / LICENSE / THIRD-PARTY-LICENSES；manifest 显示名改 `Light Board`，版本 0.1.0 |
| 2026-12-17 | 健壮性修补：复制粘贴/创建副本同步平移折线 route；撤销/重做重置方向键合并；外部重载先收尾未提交编辑；形状拖拽监听可清理；PNG 缩放上限按 8192 截断 |
| 2026-12-19 | 新增画板内查找（⌘/Ctrl+F，命中高亮、其余变暗）、聚焦选中（放大到选区并淡化其余）；API 新增 `toMermaid` |
| 2026-12-18 | 对齐统一规范：manifest author 改为 `rockdork` + `authorUrl`；语言判定统一 `/^zh/i`；设置文案精简并补「关于 / GitHub 仓库」；反馈入口改 GitHub Issues；README 拆分为英文 + 中文双文件并补 Settings / 已知限制；PRD/AGENTS 登记 CSS 前缀与发布约定；发布 0.1.1 |
