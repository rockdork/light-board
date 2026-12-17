> 🔴 **本仓只是工作区的一部分——公共内容在上一层 `~/Projects/`，不在这里。**
>
> **每次对话开始，先读 `~/Projects/AGENTS.md`（工作区红线）。** 其余按场景往上找：
>
> | 我正在做 | 去上层 `~/Projects/` 找 |
> |---|---|
> | commit / push / 发版 / 双推 | `infra/remotes.md` + `scripts/publish.sh` |
> | 部署 / nginx / systemd / 换服务器 | `infra/server.md`（另见 `AGENTS.md` 部署红线） |
> | 建仓 / token / SSH key / 远端地址 | `infra/remotes.md` |
> | 新建项目 / 接入新仓 / 换机器 | `AGENTS.md` §九 |
> | 拿不准某个做法是否被禁止 | `AGENTS.md` |
> | 跨产品规划 / 动到别处 | `docs/` |

## 本仓约束

- **定位**：Obsidian 桌面端画板插件（Light Board），数据是库内单个 `.lbrd` JSON 文件。无后端、无账号、无遥测、无网络请求。
- **源码真源**：`main.js` 是可读源码兼入口文件（CommonJS，无构建步骤）。另一处运行实例在 iCloud 知识仓库的 `.obsidian/plugins/light-board/`；改完要同步 main.js / styles.css / FORMAT.md / manifest.json 到该副本，并在 Obsidian 里 `plugin:reload id=light-board`。
- **社区上架规则**：manifest 的 `id` 只能小写字母和连字符；`name` 只用基本拉丁字符（显示名 `Light Board`，不要写中文）；改版本时同步 `manifest.json` 与 `versions.json`，GitHub Release 的 tag 必须等于 manifest version，并上传 `main.js` / `manifest.json` / `styles.css` 三个产物。
- **不写用户画板**：测试只在独立临时 `.lbrd` 上做，做完删除；`画板.lbrd` 属于用户内容。用户会同时编辑，改文件前先看 mtime。
- **样式**：只动 `styles.css` 里本任务相关规则；`main.js` 是 7700+ 行单文件，禁止格式化或批量自动修复。
- **验证**：`node --check main.js`；再用 `obsidian eval` 在 BY 产品工作台窗口里做 DOM / 事件级的实测；`obsidian dev:errors vault="BY 产品工作台"` 应为 `No errors captured.`。`obsidian eval` 默认会打开知识仓库窗口，要用 Electron `webContents.executeJavaScript` 找标题含「BY 产品工作台」的窗口执行脚本。
- **界面语言**：`__t(zh, en)` 是唯一的双语入口；纯中文常量表（SHAPE_LABELS、调色板等）在渲染时再 `__t()`；带插值的句子显式传英文。设置里的 `language` 取 `auto` / `zh` / `en`，`auto` 时仅简体中文显示中文。
- **数据格式**：改字段必须同步 `FORMAT.md`，并保持旧版 `.lbrd` / `board` / `lb` / `draw` 文件可读（parseDoc 的容错兜底不能删）。
- **commit 规范**：中文 conventional 提交，如 `feat:` / `fix:` / `docs:` / `chore:`。
- **发版**：只有用户明确说「发布 / 上架」才 bump 版本、打 tag、创建 Release。
