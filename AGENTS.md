> 🔴 **本仓是一个本地多项目工作区的一部分**——工作区级约束、公共脚本与基础设施记录只存在于维护者本机，不入任何仓库。若你在该工作区中工作，开工前先读工作区根目录的 `AGENTS.md`；不在该工作区时按本文件与 README 工作即可。

## 本仓约束

- **定位**：Obsidian 桌面端画板插件（Light Board），数据是库内单个 `.lbrd` JSON 文件。无后端、无账号、无遥测、无网络请求。
- **源码形态**：`main.js` 是可读源码兼入口文件（CommonJS，无构建步骤）。维护者本机另有一份运行实例（个人 Obsidian 库的 `.obsidian/plugins/light-board/`）；在本机工作区中改完要同步 main.js / styles.css / FORMAT.md / manifest.json 到该副本，并在 Obsidian 里 `plugin:reload id=light-board`。
- **不写用户画板**：测试只在独立临时 `.lbrd` 上做，做完删除；`画板.lbrd` 属于用户内容。用户会同时编辑，改文件前先看 mtime。
- **样式与命名**：类名统一 `.lb-` / `.light-board-root` 前缀，只用 Obsidian 主题变量（分享/导出画布固定色板除外）；`main.js` 是单文件，禁止格式化或批量自动修复。
- **验证**：`node --check main.js`；再用 `obsidian eval` 在个人测试库里做 DOM / 事件级的实测；`obsidian dev:errors` 应为 `No errors captured.`。`obsidian eval` 默认会打开默认库窗口，要用 Electron `webContents.executeJavaScript` 定位目标库窗口执行脚本。
- **界面语言**：`__t(zh, en)` 是唯一双语入口；纯中文常量表（SHAPE_LABELS、调色板等）渲染时再 `__t()`；带插值句子显式传英文；`language` 取 `auto` / `zh` / `en`。
- **数据格式**：改字段必须同步 `FORMAT.md`，并保持旧版 `.lbrd` / `board` / `lb` / `draw` 文件可读（parseDoc 的容错兜底不能删）。
