# Light Board

A lightweight infinite whiteboard inside Obsidian, stored in a single `.lbrd` JSON file. No account, no external service, no build step.

[English](#english) · [简体中文](#简体中文)

---

## English

### Features

- **Shapes**: rounded rectangle, pill, diamond, text, sticky note, cylinder, parallelogram, trapezoid, triangle, hexagon, star, cloud, block arrow, plus, swimlanes, and sequence-diagram shapes
- **Frames**: resizable background frames with titles; remove a frame and keep its contents
- **Sticky notes and note cards**: sticky notes are plain shapes; note cards render a Markdown note from the vault and open it in a new tab
- **Connectors**: straight, elbow and curve connectors with optional labels, arrows, line style and color; free lines also supported. Drag connector anchors on node edges, drag the round handle on an elbow segment to fix its routing, or reset routing from the context menu
- **Direct resizing**: every selected shape, sticky note, text, note card and frame has corner handles as well as draggable edges on all four sides
- **Editing**: inline text editing, alignment guides and snapping, marquee selection, copy / paste / duplicate, layer ordering, undo / redo, auto-save
- **Import / export**: Mermaid flowcharts, state diagrams and `subgraph` blocks become native board elements; import draw.io files; export the board as PNG
- **Customizable canvas**: dot grid background (also toggleable from the board's More menu), zoom / pan / fit view, keyboard shortcuts
- **Bilingual interface**: follows Obsidian's language by default — Simplified Chinese shows Chinese, all other languages show English. You can also force 简体中文 or English in plugin settings
- **Settings**: interface language, default folder for new boards, grid background, and a feedback button
- **AI friendly format**: `.lbrd` is plain JSON with a documented schema; an `app.plugins.plugins["light-board"].api` bridge lets scripts read, draw, check and export boards

### Installation

#### Manual installation

Copy the following files into your vault:

```text
<your-vault>/.obsidian/plugins/light-board/
├── main.js
├── manifest.json
├── styles.css
└── FORMAT.md          (optional: data format and AI usage notes)
```

Restart Obsidian, then enable **Light Board** under Community plugins.

### Usage

1. Click the ribbon icon or run **New board** to create a `.lbrd` file, or create a `.lbrd` file in any folder.
2. Use the left toolbar to add shapes, frames, sticky notes and connectors. Click a shape once to draw it, or drag shapes from the tool menu.
3. Select a shape to see its style toolbar; drag its corner handles or any of the four edge handles to resize it. Double-click to edit text.
4. Hover over a selected node's edge to show the blue anchors; drag an anchor to another node to connect.
5. Drag the round handle on an elbow connector segment to fix the routing; right-click a connector to change its type, arrow, color or reset routing.
6. Right-click the canvas for quick actions; use the top-right **More** menu for the grid toggle, draw.io import and PNG export.

### Platform

Desktop Obsidian only (`isDesktopOnly: true`), Obsidian 1.8.7 or later. Analysis of draw.io compressed data uses the browser's built-in `DecompressionStream`.

### Privacy and data access

- Board data is stored only in the local `.lbrd` file in your vault. The plugin has no telemetry, accounts, uploads, or remote sync.
- **External link**: Clicking **Submit feedback** in the plugin settings opens a Tencent Docs form in your browser. No network request is made unless you click it.
- **Vault notes**: Note cards reference Markdown notes inside the current vault and render their contents. Notes are opened in an Obsidian tab.
- **Files outside the vault**: draw.io import reads only the file you choose in the system file picker. PNG export writes only to the location you choose in the save dialog.
- **Clipboard**: copy / cut / paste on the board reads and writes the system clipboard only when you use those actions.

### Data format and AI usage

The data format, field reference and script API are documented in [FORMAT.md](FORMAT.md).

### Development

This repository is an Obsidian plugin with no third-party runtime dependencies:

- `main.js`: readable source code and the plugin entry file, no build step
- `styles.css`: plugin styles
- `manifest.json`: plugin manifest
- `versions.json`: version to minimum Obsidian version mapping
- `FORMAT.md`: data format and AI usage notes
- `package.json`: repo metadata, version source (matches `manifest.json`); `npm run check` runs `node --check main.js`

Local check:

```bash
node --check main.js
```

### Feedback

Found a bug or have a suggestion? Open plugin settings and click **Submit feedback**, or visit:

<https://docs.qq.com/smartsheet/form/AdcPaBcltOKC%2Ft00i2h%2FvJ4raj?tab=t00i2h>

### License

[MIT License](LICENSE).

Some icon path styles are inspired by [Lucide](https://lucide.dev/) and [Feather Icons](https://feathericons.com/). See [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) for their license notices.

---

## 简体中文

### 功能

- **形状**：圆角矩形、全圆角矩形、菱形、文本、便签、圆柱、平行四边形、梯形、三角形、六边形、星形、云朵、箭头、十字、泳道、时序图图形
- **分区**：可带标题、可调大小的背景分区；可「移除分区（保留内容）」
- **便签与笔记卡片**：便签是普通形状；笔记卡片渲染库内 Markdown 笔记，并可点击打开
- **连线**：曲线、折线、直线连接线，支持连线说明、箭头、线型与颜色；也支持独立直线。悬停节点边缘拖蓝色锚点连线；选中折线后可拖每段中点的圆形手柄修正走线，右键可「重置走线」
- **直接拖边调大小**：选中的形状、便签、文本、笔记卡片和分区，都有四个角把和四条边的拖拽把手
- **编辑**：双击改文字、对齐参考线与吸附、框选、复制 / 粘贴 / 创建副本、层级调整、撤销 / 重做、自动保存
- **导入导出**：Mermaid flowchart / stateDiagram / subgraph 转成画板原生元素；导入 draw.io 文件；导出 PNG 图片
- **画布**：点阵网格背景（与画板右上角「更多」里的开关同步）、缩放 / 平移 / 适配视图、键盘快捷键
- **中英双语界面**：默认跟随 Obsidian 语言——简体中文显示中文，其他语言一律显示英文；也可在插件设置中手动指定简体中文或 English
- **设置**：界面语言、新建画板的默认文件夹、网格背景、问题反馈
- **对 AI 友好**：`.lbrd` 是纯 JSON，字段有文档；脚本可通过 `app.plugins.plugins["light-board"].api` 读取、绘制、检查、导出画板

### 安装

#### 手动安装

将以下文件放入你的库目录：

```text
<你的库>/.obsidian/plugins/light-board/
├── main.js
├── manifest.json
├── styles.css
└── FORMAT.md          （可选：数据格式与 AI 使用说明）
```

重启 Obsidian，或在「第三方插件」中启用 **Light Board**。

### 使用

1. 点左侧功能区图标或命令「新建画板」创建 `.lbrd` 文件，也可在任意文件夹新建 `.lbrd` 文件。
2. 用左侧工具栏添加形状、分区、便签与连线；点击形状工具后在画布点击即可创建，也可从形状菜单拖出。
3. 选中形状后会显示样式工具栏；拖四角把手或四条边上的把手就能改大小；双击改文字。
4. 悬停选中节点的边缘出现蓝色锚点，拖到另一个节点即可连线。
5. 选中折线后拖每段中点的圆形手柄可固定走线；右键连线可改类型、箭头、颜色或「重置走线」。
6. 右键画布可快速新建 / 粘贴 / 适配视图；右上角「更多」里有网格背景、导入 draw.io、导出为图片。

### 平台支持

仅支持桌面端 Obsidian（`isDesktopOnly: true`），需要 Obsidian 1.8.7 或更高版本。draw.io 压缩数据使用浏览器内置的 `DecompressionStream` 解压。

### 隐私与数据访问说明

- 画板数据只保存在本地库的 `.lbrd` 文件中；插件没有遥测、账号、上传或远程同步。
- **外部链接**：在插件设置页点击「提交反馈」时，会在浏览器打开腾讯文档收集表单；不点击不会发起任何网络访问。
- **库内笔记**：笔记卡片引用并渲染当前库内的 Markdown 笔记，点击后在 Obsidian 标签页中打开。
- **库外文件访问**：导入 draw.io 时只读取你在系统文件选择框中选择的文件；导出图片只写入你在保存对话框中选择的位置。
- **剪贴板**：只有在你使用复制 / 剪切 / 粘贴时才读写系统剪贴板。

### 数据格式与 AI 使用

数据格式、字段说明与脚本 API 见 [FORMAT.md](FORMAT.md)。

### 开发

本仓库是一个无第三方运行时依赖的 Obsidian 插件：

- `main.js`：可读源码，同时也是插件入口文件，无构建步骤
- `styles.css`：插件样式
- `manifest.json`：插件清单
- `versions.json`：版本与最低 Obsidian 版本映射
- `FORMAT.md`：数据格式与 AI 使用说明
- `package.json`：仓库元信息与版本真源（与 `manifest.json` 一致）；`npm run check` 即 `node --check main.js`

本地检查：

```bash
node --check main.js
```

### 反馈

发现 bug 或有优化建议，可在插件设置页点击「提交反馈」，或访问：

<https://docs.qq.com/smartsheet/form/AdcPaBcltOKC%2Ft00i2h%2FvJ4raj?tab=t00i2h>

### 许可

本项目使用 [MIT License](LICENSE)。

部分图标路径样式参考自 [Lucide](https://lucide.dev/) 与 [Feather Icons](https://feathericons.com/)，许可声明见 [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md)。
