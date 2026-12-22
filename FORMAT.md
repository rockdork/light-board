# Light Board 轻画板 · 数据格式与 AI 使用说明

画板文件后缀 `.lbrd`，内容是纯 JSON。AI 可以直接写文件，更推荐在 Obsidian 里通过 `obsidian eval` 调用插件 API，省去自己算坐标。

## 推荐用法（API）

在终端里：

```bash
obsidian eval code='app.plugins.plugins["light-board"].api.draw({
  path: "画板.lbrd",
  mode: "replace",
  direction: "TB",
  nodes: [
    { id: "start", text: "开始", shape: "pill" },
    { id: "check", text: "条件满足？", shape: "diamond" },
    { id: "yes", text: "方案 A", fill: "blue" },
    { id: "no", text: "方案 B", fill: "gray" }
  ],
  edges: [
    { from: "start", to: "check", kind: "elbow" },
    { from: "check", to: "yes", kind: "elbow", label: "是" },
    { from: "check", to: "no", kind: "elbow", label: "否" }
  ]
})'
```

API 方法（都在 `app.plugins.plugins["light-board"].api` 下，统一返回 `{ ok, ... }` 或 `{ ok: false, error }`）：

| 方法 | 作用 |
|---|---|
| `read({ path? })` | 读取画板 JSON；省略 `path` 时取当前打开的画板 |
| `draw(spec)` | 写入节点和连线；`nodes` 没给坐标时自动排版 |
| `layout({ path?, direction?, gapX?, gapY? })` | 重新排列已有画板（会清掉连线的固定出边/入边，让走线自动选边） |
| `check({ path? })` | 检查节点重叠、悬空连线、重复连线，返回问题列表 |
| `toMermaid({ path? })` | 把画板转成 Mermaid flowchart 文本（分区 → subgraph，连线说明 → `\|说明\|`，虚线 / 双向箭头保留；独立直线无法表达会跳过），返回的文本可直接再 `draw` / 导入 |
| `exportPng({ path?, out, settleMs? })` | 导出 2 倍 PNG 到指定路径，方便用看图工具确认效果 |

`path` 是仓库内相对路径，如 `画板.lbrd`、`工作区/流程.lbrd`；画板没打开时 `draw` 默认会在新标签页打开它（`open: false` 可关闭）。在已打开的画板里写入会走撤销栈，可 `⌘Z` 撤回，并立即保存。

`draw` 参数：

- `mode`：`"append"`（默认，追加到已有内容）或 `"replace"`（替换整张画板）。
- `direction`：`TB`（默认，从上到下）、`BT`、`LR`、`RL`。
- `layout`：节点没有坐标时自动为 `true`；全部给了 `x/y` 则保持原位。`layout: true` 强制重排，`layout: false` 关闭重排（此时每个节点都要给 `x/y`）。
- `gapX` / `gapY`：节点水平/垂直间距，默认 48 / 56。
- `fitView`：写入后适配视图，默认 `true`。
- `open`：画板未打开时是否打开，默认 `true`。

## 节点字段（nodes）

| 字段 | 说明 |
|---|---|
| `id` | 节点标识，省略会生成；`from` / `to` 用它引用 |
| `text` | 文字内容（也接受别名 `label`） |
| `shape` | `rect` 圆角矩形（128×84）、`pill` 全圆角矩形（144×84）、`diamond` 菱形（108×104）、`note` 便签（180×124）、`text` 文本（240×40，默认无填充无边框，双击直接改文字）；常用形状：`cylinder` 圆柱、`parallelogram` 平行四边形、`trapezoid` 梯形、`triangle` 三角形、`hexagon` 六边形、`star` 星形、`cloud` 云朵、`arrow` 右箭头、`plus` 十字；泳道：`swimlane` 1 条泳道（300×200）、`swimlane2` 2 条泳道（320×200）、`swimlane3` 3 条泳道（360×200），每条泳道有独立标题带，可选中单条泳道后用工具栏 `− / +` 增删（1–8 条），双击泳道或右键可重命名 / 插入 / 删除；时序图：`seqstart` 开始（实心圆点，默认 44×44）、`seqend` 结束（外圈 + 实心圆点，默认 44×44）、`seqactor` 参与者、`seqlifeline` 生命线、`seqactivation` 激活条、`seqmessage` 消息、`seqnote` 注释 |
| `type` | 写 `"note"` 表示笔记卡片（默认 280×220），需配 `file: "笔记路径.md"`；写 `"frame"` 表示分区（默认 640×360），`text` 为左上角标题，需给 `x` / `y` / `w` / `h` |
| `x` / `y` | 画布坐标；省略触发自动排版 |
| `w` / `h` | 尺寸，文字长时手动给大一点 |
| `color` | 节点颜色：`default` `blue` `green` `yellow` `orange` `red` `purple` `gray`（便签默认暖黄）。旧字段：没写 `fill` / `stroke` 时，`color` 同时作为填充色和边框色 |
| `fill` | 填充色：`default` `none` `blue` `green` `yellow` `orange` `red` `purple` `gray` |
| `stroke` | 边框色：`default` `blue` `green` `yellow` `orange` `red` `purple` `gray` |
| `strokeStyle` | 边框样式：`solid` 实线（默认）`dashed` 虚线 `none` 无边框 |
| `textColor` | 文字颜色（仅形状）：`default` `muted` `blue` `green` `orange` `red` `purple` |
| `textBg` | 文字底色（仅形状）：`none`（默认）`yellow` `green` `blue` `pink` `purple` `gray` |
| `lanes` | 仅泳道形状：泳道条数，整数 1–8；省略时 `swimlane` = 1、`swimlane2` = 2、`swimlane3` = 3。修改后自动重绘纵向分隔线与标题带 |
| `laneTitles` | 仅泳道形状：各泳道标题的字符串数组，长度与 `lanes` 对齐；省略时旧 `text` 作为第一条泳道标题，其余显示占位「泳道 N」。在画板里改泳道标题后，`text` 会自动同步为非空标题按换行拼接（空泳道不写入 `text`） |

## 连线字段（edges）

| 字段 | 说明 |
|---|---|
| `from` / `to` | 起点、终点节点 `id` |
| `kind` | `curve` 曲线连接线（默认）、`elbow` 折线连接线、`straight` 直线连接线、`line` 独立直线 |
| `arrow` | `end` 单向（默认）、`both` 双向、`none` 无箭头（`line` 默认 `none`） |
| `label` | 连线说明文字 |
| `fromSide` / `toSide` | 可选，固定从 `top` `right` `bottom` `left` 哪一边出/入；省略时自动选最近的边 |
| `color` | 线条颜色，同边框色 |
| `strokeStyle` | `solid` 实线（默认）`dashed` 虚线 |
| `route` | 仅 `kind: "elbow"` 折线连接线可选：`[{ "x": 数值, "y": 数值 }, ...]` 固定折线路径的中间拐点坐标。省略时按两端锚点自动走线；在画板里选中折线拖动每段中点的圆形把手，会自动写入/更新 `route` |

独立直线（`kind: "line"`）不绑定节点，需要 `x1` `y1` `x2` `y2` 四个数值坐标。

## 直接写文件

`obsidian eval` 之外，也可以直接写 `.lbrd` 文件：

```json
{
  "format": "light-board",
  "version": 1,
  "nodes": [
    {
      "id": "n_start",
      "type": "shape",
      "shape": "rect",
      "x": 0,
      "y": 0,
      "w": 128,
      "h": 84,
      "color": "default",
      "text": "开始",
      "fill": "blue",
      "stroke": "blue",
      "strokeStyle": "solid"
    }
  ],
  "edges": [
    {
      "id": "e_1",
      "kind": "elbow",
      "from": "n_start",
      "to": "n_check",
      "arrow": "end",
      "label": ""
    }
  ]
}
```

缺失或非法的字段在打开时会被兜底为默认值；但坐标需要自己排好，否则会叠在一起。写完可用 `obsidian eval code='app.plugins.plugins["light-board"].api.check()'` 检查重叠。

## 层级顺序

`nodes` / `edges` 数组的顺序就是层级：越靠后越在上层（后绘制）。`draw` 追加的节点默认在最上层；想控制叠放顺序，按从底到顶排列 `nodes` 即可。分区（`type: "frame"`）单独位于所有连线和普通节点之下，始终不遮挡连线；自动排版不会移动分区。右键分区可用「移除分区（保留内容）」只去掉背景分区。

## Mermaid 绘图

也可以只写 Mermaid，再交给画板转换成原生节点、连线和分区（先打开目标画板）：

```bash
obsidian eval code='await app.workspace.getLeavesOfType("light-board-view")[0].view.importMermaid(`flowchart TD
  A[开始] --> B{条件满足？}
  B -->|是| C[方案 A]
  B -->|否| D[方案 B]`)'
```

支持 `flowchart` / `graph`（方向 TD/TB、BT、LR、RL）、`stateDiagram` / `stateDiagram-v2`，以及 `subgraph 标题 ... end` 转分区。常见形状语法：`[矩形]`、`(圆角/胶囊)`、`([胶囊])`、`[(圆柱)]`、`[[矩形]]`、`(())` 圆形、`{菱形}`、`{{六边形}}`、`[/平行四边形/]`、`[/梯形\]`、`>箭头]`；连线支持 `-->`、`---`、`<-->`、`-.->`、`==>`、`-- 文字 -->`、`-->|文字|`。生成后就是普通画板元素，可以继续拖动、改样式。

## 手动排版

画板打开时，命令面板执行「自动排版（从上到下）」即可一键重排（`obsidian command id=light-board:auto-layout`），结果可撤销。
