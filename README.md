# Light Board · Lightweight Infinite Whiteboard / 轻量无限画板

## English

Light Board is a lightweight infinite whiteboard inside Obsidian, stored as a single local `.lbrd` JSON file. It includes shapes, sticky notes, note cards, frames, and editable connectors — great for flowcharts, concept sketches, user journeys, swimlanes, sequence diagrams, and product wireframes. No account or external service, plus a script API designed for AI tools.

**Keywords:** Obsidian whiteboard · infinite canvas · flowchart · sticky notes · note cards · swimlane diagram · sequence diagram · Mermaid import · draw.io import · PNG export

![Light Board canvas with a user activation flowchart and the shape palette](assets/board.png)

*Board with shape palette: rectangles, diamonds, sticky notes, swimlanes, sequence shapes, frames, connectors, and labels.*

### Highlights

- **Shapes and frames**: rounded rectangle, pill, diamond, text, sticky note, cylinder, parallelogram, trapezoid, triangle, hexagon, star, cloud, arrow, plus, and swimlanes; titled resizable background frames with an option to remove the frame while keeping its contents.
- **Swimlanes and sequence diagrams**: single / double / triple swimlanes, with 1–8 lanes you can add, remove, or rename; sequence shapes for start, end, actor, lifeline, activation, message, and note.
- **Sticky notes and note cards**: sticky notes are plain shapes; note cards render Markdown notes from your vault and open them in a new tab.
- **Editable connectors**: straight, elbow, and curve connectors with optional labels, arrows, line style, color, and standalone lines; drag blue anchors on node edges to connect, drag the round handle on an elbow segment to fix routing, and reset routing from the context menu.
- **Direct resizing**: every selected shape, sticky note, text, note card, and frame has corner handles and draggable handles on all four edges.
- **Editing**: inline text editing, alignment guides and snapping, marquee selection, copy / paste / duplicate, layer ordering, undo / redo, and auto-save.
- **Style templates**: one-click restrained presets (Plain / Ink / Slate / Dashed / Highlight / Azure), or save the current style as your own template.
- **Embed in notes**: `![[board.lbrd]]` shows a read-only thumbnail; `![[board.lbrd|480]]` / `![[board.lbrd|480x320]]` set the viewport; zoom, pan, and fit-to-window inside embeds, auto-refreshing when the board changes.
- **Find and focus**: `Cmd/Ctrl+F` searches nodes and connector labels, highlighting matches and dimming the rest; `Enter` jumps to the next match. Select nodes and choose **Focus selection** to zoom in and dim everything else; `Esc` exits.
- **Import and export**: convert Mermaid flowcharts, state diagrams, and `subgraph` blocks into native board elements; import draw.io files; export the board as PNG.
- **AI-friendly format**: `.lbrd` is documented plain JSON, and `app.plugins.plugins["light-board"].api` exposes read, draw, check, layout, PNG export, and Mermaid conversion; see [FORMAT.md](FORMAT.md) for the full schema.
- **Bilingual UI**: follows Obsidian by default (Simplified Chinese / English elsewhere), or force 简体中文 / English in settings.

### Installation

Manual: copy these files into `<your-vault>/.obsidian/plugins/light-board/`, restart Obsidian, and enable **Light Board** under Community plugins. `FORMAT.md` is optional (data format and AI usage notes).

```text
<your-vault>/.obsidian/plugins/light-board/
├── main.js
├── manifest.json
├── styles.css
└── FORMAT.md          (optional)
```

Or use BRAT and add the repository `rockdork/light-board`.

### Usage

1. Click the ribbon icon or run **New board** to create a `.lbrd` file, or create a `.lbrd` file in any folder.
2. Use the left toolbar to add shapes, frames, sticky notes, and connectors: click a shape tool then click the canvas, or drag shapes from the menu.
3. Drag corner or edge handles to resize a selected shape; double-click to edit text. Hover a selected node's edge and drag the blue anchor to another node to connect.
4. Right-click a connector to change its type, arrow, color, or reset routing; right-click the canvas for quick actions such as paste and fit view.
5. The top-right **More** menu toggles the grid, imports draw.io files, and exports PNG. Settings cover interface language, default folder, and grid background.

### Platform and privacy

- Desktop only, Obsidian 1.8.7 or later.
- Board data stays in the local `.lbrd` file in your vault; no accounts, telemetry, uploads, or remote sync.
- Note cards reference Markdown notes inside the current vault; draw.io import reads only the chosen file; PNG export writes only to the chosen location; a browser opens only when you click feedback or repository links.

### Known limitations

- Desktop only; no mobile layout, accounts, collaboration, cloud sync, or embedded AI service.
- PNG export and embedded thumbnails are read-only renders; open the `.lbrd` source to edit.

Feedback: <https://github.com/rockdork/light-board/issues> · Data format: [FORMAT.md](FORMAT.md) · Product spec: [docs/PRD.md](docs/PRD.md) · [MIT License](LICENSE)

---

## 简体中文

Light Board 是 Obsidian 里的轻量无限画板：整张画板存成一个本地 `.lbrd` JSON 文件，支持形状、便签、笔记卡片、分区和可编辑连线。适合画流程图、思维草图、用户旅程、泳道图、时序图和产品原型；不需要账号或外部服务，也提供面向 AI 的脚本 API。

**关键词**：Obsidian 画板 · 无限画布 · 白板 · 流程图 · 便签 · 笔记卡片 · 泳道图 · 时序图 · Mermaid 导入 · draw.io 导入 · PNG 导出

![Light Board 画板：新用户激活流程图与左侧形状菜单](assets/board.png)

*画板与形状菜单：圆角矩形、菱形、便签、泳道、时序图等形状，支持分区、折线 / 曲线连线和文字说明。*

### 核心能力

- **形状与分区**：圆角矩形、全圆角矩形、菱形、文本、便签、圆柱、平行四边形、梯形、三角形、六边形、星形、云朵、箭头、十字；支持带标题和可调大小的背景分区（移除分区时保留内容）。
- **泳道与时序图**：单 / 双 / 三泳道及 1–8 条可增减、可重命名的泳道；提供开始、结束、参与者、生命线、激活条、消息、注释等时序图形状。
- **便签与笔记卡片**：便签是普通形状；笔记卡片渲染库内 Markdown 笔记，点击可在新标签页打开对应笔记。
- **可编辑连线**：直线、折线、曲线连接线，支持连线说明、箭头方向、线型、颜色和独立直线；选中节点可拖动边缘蓝色锚点连线，拖折线中点圆形手柄固定走线，右键可重置走线。
- **直接改大小**：选中的形状、便签、文本、笔记卡片和分区都有四角把手与四条边的拖拽把手。
- **编辑体验**：双击改文字、对齐参考线与吸附、框选、复制 / 粘贴 / 创建副本、层级调整、撤销 / 重做、自动保存。
- **样式模板**：一键套用素白 / 水墨 / 石板 / 虚线 / 重点 / 青蓝等克制风格，也可把当前样式存成自定义模板。
- **嵌入笔记**：写 `![[board.lbrd]]` 嵌入只读缩略图，`![[board.lbrd|480]]` / `![[board.lbrd|480x320]]` 控制视口；嵌入内支持缩放、平移、适应窗口，画板修改后自动刷新。
- **查找与聚焦**：`Cmd/Ctrl+F` 搜索节点和连线说明，命中高亮、其余变暗，`Enter` 跳下一处；选中节点后可「聚焦选中」，`Esc` 退出。
- **导入导出**：将 Mermaid flowchart / stateDiagram / subgraph 转为原生画板元素；导入 draw.io 文件；导出整张画板为 PNG。
- **对 AI 友好**：`.lbrd` 是带文档的纯 JSON，`app.plugins.plugins["light-board"].api` 提供读取、绘制、检查、布局、导出 PNG 和转回 Mermaid 的接口，完整字段说明见 [FORMAT.md](FORMAT.md)。
- **双语界面**：默认跟随 Obsidian（简体中文 / 其他语言显示英文），也可在设置中固定为中文或 English。

### 安装

手动：将以下文件复制到 `<你的库>/.obsidian/plugins/light-board/`，重启 Obsidian 并在「第三方插件」中启用 **Light Board**；`FORMAT.md` 可选（数据格式与 AI 使用说明）。

```text
<your-vault>/.obsidian/plugins/light-board/
├── main.js
├── manifest.json
├── styles.css
└── FORMAT.md          (optional)
```

或使用 BRAT：添加仓库 `rockdork/light-board` 安装最新 Release。

### 使用

1. 点击左侧栏图标或执行「新建画板」创建 `.lbrd` 文件；也可以在任意文件夹新建 `.lbrd` 文件。
2. 用左侧工具栏添加形状、分区、便签与连线；点击形状工具后在画布点击即可创建，也可以从形状菜单拖出。
3. 选中形状后拖四角 / 四边把手改大小，双击改文字；悬停选中节点边缘的蓝色锚点拖到另一个节点即可连线。
4. 右键连线可改类型、箭头、颜色或「重置走线」；右键画布可快速新建 / 粘贴 / 适配视图。
5. 右上角「更多」中可切换网格背景、导入 draw.io、导出 PNG；设置里可配置界面语言、默认文件夹和网格背景。

### 平台与隐私

- 仅桌面端，Obsidian 1.8.7 及以上。
- 画板数据只保存在当前库的 `.lbrd` 文件；无账号、无遥测、无上传、无远程同步。
- 笔记卡片只引用当前库内 Markdown 笔记；draw.io 导入只读取你选择的文件；PNG 导出只写入你选择的位置；仅在点击反馈或仓库链接时打开浏览器。

### 已知限制

- 仅桌面端，无移动端布局；不支持账号、协作、云同步或内嵌 AI 服务。
- 导出 PNG 和嵌入缩略图为只读渲染；要编辑请打开 `.lbrd` 源文件。

反馈与问题：<https://github.com/rockdork/light-board/issues> · 数据格式见 [FORMAT.md](FORMAT.md) · 产品规格见 [docs/PRD.md](docs/PRD.md) · [MIT License](LICENSE)
