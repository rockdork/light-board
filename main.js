"use strict";

const {
  Plugin,
  FileView,
  TFile,
  Notice,
  Menu,
  MarkdownRenderer,
  FuzzySuggestModal,
  Modal,
  Setting,
  PluginSettingTab,
  TFolder,
  normalizePath,
  addIcon,
  getLanguage,
  Scope,
  Component,
  Keymap,
  setIcon,
} = require("obsidian");

const VIEW_TYPE = "light-board-view";
const FORMAT = "light-board";
const EXT = "lbrd";
const LEGACY_EXTS = ["board", "lb", "draw"];
const BOARD_EXTS = [EXT, ...LEGACY_EXTS];
const isBoardExt = (ext) => BOARD_EXTS.includes(String(ext || "").toLowerCase());
const MIN_ZOOM = 0.15;
const MAX_ZOOM = 3;
const SVG_NS = "http://www.w3.org/2000/svg";
const REPO_URL = "https://github.com/rockdork/light-board";
const ISSUES_URL = `${REPO_URL}/issues`;

/* ---------------- interface language ---------------- */
// 设置里可选「自动 / 简体中文 / English」。自动时：简体中文用中文，其余一律用英文。
let UI_LANG = "zh";
function isSimplifiedChinese(code) {
  return /^zh/i.test(String(code || "").trim());
}
function detectObsidianLanguage() {
  try {
    const lang = getLanguage();
    if (lang) return lang;
  } catch {
    /* ignore */
  }
  return navigator.language || "en";
}
function initUiLanguage(value) {
  UI_LANG = value === "zh" || value === "en" ? value : isSimplifiedChinese(detectObsidianLanguage()) ? "zh" : "en";
}
// __t("中文") 会查 EN_UI 字典；带插值的句子用 __t("中文…", "English…") 显式给英文。
function __t(zh, en) {
  return UI_LANG === "en" ? (en !== undefined ? en : EN_UI[zh] || zh) : zh;
}

const EN_UI = {
  "基础": "Basic",
  "泳道": "Swimlanes",
  "时序图": "Sequence",
  "圆角矩形": "Rounded rectangle",
  "全圆角矩形": "Pill",
  "菱形": "Diamond",
  "文本": "Text",
  "便签": "Sticky note",
  "圆柱": "Cylinder",
  "平行四边形": "Parallelogram",
  "梯形": "Trapezoid",
  "三角形": "Triangle",
  "六边形": "Hexagon",
  "星形": "Star",
  "云朵": "Cloud",
  "右箭头": "Block arrow",
  "十字": "Plus",
  "单列泳道": "Single swimlane",
  "双列泳道": "Two-lane swimlane",
  "三列泳道": "Three-lane swimlane",
  "参与者": "Actor",
  "生命线": "Lifeline",
  "激活条": "Activation",
  "消息": "Message",
  "注释": "Note",
  "默认": "Default",
  "蓝": "Blue",
  "绿": "Green",
  "黄": "Yellow",
  "橙": "Orange",
  "红": "Red",
  "紫": "Purple",
  "灰": "Gray",
  "无填充": "No fill",
  "实线": "Solid",
  "虚线": "Dashed",
  "无边框": "No border",
  "无底色": "No background",
  "粉": "Pink",
  "自定义": "Custom",
  "拖拽或点击": "Drag or click",
  "暖黄色": "Warm yellow",
  "薄荷绿": "Mint green",
  "天空蓝": "Sky blue",
  "樱花粉": "Sakura pink",
  "香芋紫": "Taro purple",
  "选择 (V)": "Select (V)",
  "圆角矩形 (R)": "Rounded rectangle (R)",
  "全圆角矩形 (P)": "Pill (P)",
  "菱形 (D)": "Diamond (D)",
  "文本 (T)": "Text (T)",
  "分区": "Frame",
  "分区 (F)": "Frame (F)",
  "便签 (N)": "Sticky note (N)",
  "直线 (L)": "Line (L)",
  "直线连接线 (S)": "Straight connector (S)",
  "折线连接线 (E)": "Elbow connector (E)",
  "曲线连接线 (C)": "Curve connector (C)",
  "文件内容不是对象": "File content must be an object",
  "draw.io XML 解析失败": "Failed to parse draw.io XML",
  "没有找到 mxGraphModel": "mxGraphModel not found",
  "当前环境不支持解压 draw.io 压缩数据，请在 draw.io 中关闭压缩后重试": "This environment cannot decompress compressed draw.io data. Turn off compression in draw.io and try again.",
  "这个 SVG 里没有 draw.io 图形数据": "No draw.io diagram data found in this SVG",
  "没有识别到 draw.io 图形内容": "No draw.io diagram content recognized",
  "Mermaid 绘图": "Mermaid diagram",
  "支持 flowchart / graph / stateDiagram，生成后可继续用形状、连线和分区编辑。": "Supports flowchart / graph / stateDiagram. Generated shapes, connectors and frames stay editable.",
  "flowchart TD\n  A[开始] --> B{条件满足？}\n  B -->|是| C[方案 A]\n  B -->|否| D[方案 B]": "flowchart TD\n  A[Start] --> B{Condition met?}\n  B -->|Yes| C[Option A]\n  B -->|No| D[Option B]",
  "取消": "Cancel",
  "插入画板": "Insert into board",
  "请先粘贴 Mermaid 文本": "Paste Mermaid text first",
  "选择要插入画板的笔记": "Choose a note to insert",
  "文字": "Text",
  "箭头": "Arrow",
  "加号": "Plus",
  "双泳道": "Two-lane swimlane",
  "三泳道": "Three-lane swimlane",
  "直线连接线": "Straight connector",
  "折线连接线": "Elbow connector",
  "曲线连接线": "Curve connector",
  "直线": "Line",
  "direction 只能是 TB、BT、LR、RL 之一": "direction must be one of TB, BT, LR, RL",
  "draw 需要一个对象参数": "draw needs an object argument",
  "nodes 必须是数组": "nodes must be an array",
  "edges 必须是数组": "edges must be an array",
  "nodes 中的每一项都必须是对象": "Each item in nodes must be an object",
  "edges 中的每一项都必须是对象": "Each item in edges must be an object",
  "layout:false 时每个节点都需要提供 x 和 y": "With layout:false every node needs x and y",
  "开始": "Start",
  "结束": "End",
  "Mermaid 内容为空": "Mermaid input is empty",
  "目前只支持 flowchart / graph / stateDiagram；例如：flowchart TD": "Only flowchart / graph / stateDiagram are supported. Example: flowchart TD",
  "置于顶层": "Bring to front",
  "上移一层": "Bring forward",
  "下移一层": "Send backward",
  "置于底层": "Send to back",
  "画板": "Board",
  "形状": "Shape",
  "选择形状": "Choose shape",
  "选择分区尺寸": "Choose frame size",
  "选择便签样式": "Choose sticky note style",
  "便签颜色": "Sticky note color",
  "连接线": "Connector",
  "选择连接线类型": "Choose connector type",
  "连接线类型": "Connector type",
  "插入笔记卡片": "Insert note card",
  "撤销 (Cmd/Ctrl+Z)": "Undo (Cmd/Ctrl+Z)",
  "重做 (Cmd/Ctrl+Shift+Z)": "Redo (Cmd/Ctrl+Shift+Z)",
  "删除选中 (Delete)": "Delete selected (Delete)",
  "更多": "More",
  "显示网格背景": "Show grid",
  "导入 draw.io": "Import draw.io",
  "导出为图片": "Export as image",
  "平移抓手 (H)": "Pan (H)",
  "缩小 (Cmd/Ctrl+-)": "Zoom out (Cmd/Ctrl+-)",
  "重置为 100%": "Reset to 100%",
  "缩放比例，点击重置为 100%": "Zoom level, click to reset to 100%",
  "放大 (Cmd/Ctrl+=)": "Zoom in (Cmd/Ctrl+=)",
  "适配视图 (Cmd/Ctrl+0)": "Fit view (Cmd/Ctrl+0)",
  "画板内查找 (Cmd/Ctrl+F)": "Find in board (Cmd/Ctrl+F)",
  "样式模板": "Style templates",
  "保存当前样式为模板": "Save current style as template",
  "模板名称": "Template name",
  "保存": "Save",
  "删除模板": "Delete template",
  "已保存模板：": "Template saved: ",
  "已删除模板：": "Template deleted: ",
  "请先选中一个节点": "Select a node first",
  "查找画板内的文字": "Find text in this board",
  "没有匹配的内容": "No matches",
  "上一处 (Shift+Enter)": "Previous match (Shift+Enter)",
  "下一处 (Enter)": "Next match (Enter)",
  "关闭查找 (Esc)": "Close find (Esc)",
  "聚焦选中": "Focus selection",
  "先选中要聚焦的节点": "Select some nodes to focus on first",
  "空格 / 抓手 平移 · ⌘/Ctrl+滚轮 缩放 · 双击编辑 · 悬停/拖动蓝点连线": "Space / Pan tool to move · ⌘/Ctrl+wheel to zoom · double-click to edit · hover / drag blue dots to connect",
  "拖动分区边线调大小": "Drag a frame edge to resize",
  "未指定笔记": "No note selected",
  "打开笔记": "Open note",
  "悬停预览节点，点击生成同款节点，拖动可连接到已有节点": "Hover to preview, click to create a matching node, drag to connect to an existing node",
  "拖动边线调大小": "Drag an edge to resize",
  "上下拖动这段线": "Drag this segment up or down",
  "左右拖动这段线": "Drag this segment left or right",
  "保存网格设置失败：": "Failed to save grid setting: ",
  "元素样式": "Element style",
  "切换形状": "Change shape",
  "填充色": "Fill color",
  "边框色": "Border color",
  "边框样式": "Border style",
  "层级": "Layer",
  "文字颜色": "Text color",
  "文字底色": "Text background",
  "连线样式": "Connector style",
  "连线类型": "Connector type",
  "箭头样式": "Arrow style",
  "无箭头": "No arrow",
  "单向箭头": "Single arrow",
  "双向箭头": "Double arrow",
  "线条颜色": "Line color",
  "线条样式": "Line style",
  "编辑连线说明": "Edit connector label",
  "导入 draw.io 文件": "Import draw.io file",
  "读取 draw.io 文件失败：": "Failed to read draw.io file: ",
  "这个 draw.io 文件里没有识别到图形": "No diagram found in this draw.io file",
  "导入 draw.io 失败：": "Failed to import draw.io: ",
  "PNG 图片": "PNG image",
  "打开保存对话框失败：": "Failed to open save dialog: ",
  "画板是空的，没有可导出的内容": "The board is empty; nothing to export",
  "已导出图片：": "Image exported: ",
  "导出图片失败：": "Failed to export image: ",
  "已导出到默认下载目录": "Exported to the default Downloads folder",
  "剪贴板里没有可粘贴的画板内容": "The clipboard has no board content to paste",
  "库里没有 Markdown 笔记": "No Markdown notes in this vault",
  "画板还没准备好": "The board is not ready yet",
  "没有解析出节点": "No nodes were parsed",
  "Enter 换行 · ⌘/Ctrl+Enter 完成 · Esc 取消": "Enter: new line · ⌘/Ctrl+Enter: finish · Esc: cancel",
  "Enter 完成 · Esc 取消": "Enter: finish · Esc: cancel",
  "这张卡片还没有绑定笔记": "This card is not linked to a note yet",
  "编辑分区标题": "Edit frame title",
  "移除分区（保留内容）": "Remove frame (keep contents)",
  "复制 (Cmd/Ctrl+C)": "Copy (Cmd/Ctrl+C)",
  "创建副本 (Cmd/Ctrl+D)": "Duplicate (Cmd/Ctrl+D)",
  "删除": "Delete",
  "重置走线": "Reset routing",
  "箭头 · 单向": "Arrow · Single",
  "箭头 · 双向": "Arrow · Double",
  "箭头 · 无": "Arrow · None",
  "粘贴": "Paste",
  "在此新建便签": "New sticky note here",
  "在此新建圆角矩形": "New rounded rectangle here",
  "在此新建全圆角矩形": "New pill here",
  "在此新建菱形": "New diamond here",
  "在此新建文本": "New text here",
  "适配视图": "Fit view",
  "新建画板": "New board",
  "自动排版（从上到下）": "Auto layout (top to bottom)",
  "插入 Mermaid 绘图": "Insert Mermaid diagram",
  "适配视图到窗口": "Fit view to window",
  "path 必须是仓库内的相对路径：": "path must be a relative path inside the vault: ",
  "当前没有打开的画板，请传入 path（仓库内相对路径）": "No board is open. Pass path (a relative path inside the vault).",
  "找不到画板：": "Board not found: ",
  "画板打开超时：": "Board open timed out: ",
  "画板正在加载，请稍后重试": "The board is still loading. Try again shortly.",
  "画板里没有节点": "The board has no nodes",
  "需要提供 out（PNG 输出路径，绝对路径或相对仓库根目录）": "out is required (PNG output path, absolute or relative to the vault root)",
  "未命名": "Untitled",
  "库根目录": "Vault root",
  "在画布上显示点阵网格。画板右上角「更多」里的开关和这里保持同步。": "Show the dot grid on the canvas. The toggle in the top-right \"More\" menu stays in sync with this setting.",
  "新建画板的默认文件夹": "Default folder for new boards",
  "从库内已有文件夹中选择；选择「库根目录」表示直接放在库根目录。": "Pick an existing vault folder. Choose \"Vault root\" to save new boards at the vault root.",
  "界面语言": "Interface language",
  "默认跟随 Obsidian 语言：简体中文使用中文，其他语言一律使用英文；也可以手动指定。": "Follows the Obsidian language by default: Simplified Chinese uses Chinese; all other languages use English. You can also choose manually.",
  "自动（跟随 Obsidian）": "Auto (follow Obsidian)",
  "简体中文": "简体中文",
  "问题反馈": "Feedback",
  "遇到问题或有优化建议，可以提交反馈表单。": "Found a bug or have a suggestion? Open the feedback form.",
  "提交反馈": "Submit feedback",
  "无法打开链接": "Unable to open link",
  "反馈表单链接暂未配置": "Feedback form link is not configured.",
  "新建画板的默认文件夹（空）": "Default folder for new boards",
};

const SIDES = ["top", "right", "bottom", "left"];
const NORMAL = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};
const EXTRA_SHAPES = [
  "cylinder",
  "parallelogram",
  "trapezoid",
  "triangle",
  "hexagon",
  "star",
  "cloud",
  "arrow",
  "plus",
  "swimlane",
  "swimlane2",
  "swimlane3",
  "seqstart",
  "seqend",
  "seqactor",
  "seqlifeline",
  "seqactivation",
  "seqmessage",
  "seqnote",
];
const SHAPES = new Set(["rect", "pill", "diamond", "note", "text", ...EXTRA_SHAPES]);
// 形状选择浮窗的分类。基础里的 note 只出现在元素工具栏的「切换形状」中，
// 左侧形状菜单由独立的便签浮窗负责。
const SHAPE_CATEGORIES = [
  {
    id: "basic",
    name: "基础",
    shapes: [
      "rect",
      "pill",
      "diamond",
      "text",
      "note",
      "hexagon",
      "cylinder",
      "parallelogram",
      "trapezoid",
      "triangle",
      "star",
      "cloud",
      "arrow",
      "plus",
    ],
  },
  { id: "swimlane", name: "泳道", shapes: ["swimlane", "swimlane2", "swimlane3"] },
  {
    id: "sequence",
    name: "时序图",
    shapes: ["seqstart", "seqend", "seqactor", "seqlifeline", "seqactivation", "seqmessage", "seqnote"],
  },
];
const PICKER_SHAPES = SHAPE_CATEGORIES.flatMap((cat) => cat.shapes).filter((sh) => sh !== "note" && sh !== "text");
const SHAPE_LABELS = {
  rect: "圆角矩形",
  pill: "全圆角矩形",
  diamond: "菱形",
  text: "文本",
  note: "便签",
  cylinder: "圆柱",
  parallelogram: "平行四边形",
  trapezoid: "梯形",
  triangle: "三角形",
  hexagon: "六边形",
  star: "星形",
  cloud: "云朵",
  arrow: "右箭头",
  plus: "十字",
  swimlane: "单列泳道",
  swimlane2: "双列泳道",
  swimlane3: "三列泳道",
  seqstart: "开始",
  seqend: "结束",
  seqactor: "参与者",
  seqlifeline: "生命线",
  seqactivation: "激活条",
  seqmessage: "消息",
  seqnote: "注释",
};
const SWIMLANE_SHAPES = new Set(["swimlane", "swimlane2", "swimlane3"]);
const MAX_LANES = 8;
function isSwimlaneShape(shape) {
  return SWIMLANE_SHAPES.has(shape);
}
function defaultLaneCount(shape) {
  return shape === "swimlane3" ? 3 : shape === "swimlane2" ? 2 : 1;
}
function clampLaneCount(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(MAX_LANES, Math.round(n)));
}
function laneCountOf(node) {
  if (!node || !isSwimlaneShape(node.shape)) return 0;
  return Number.isFinite(Number(node.lanes)) ? clampLaneCount(node.lanes) : defaultLaneCount(node.shape);
}
function laneTitlesOf(node) {
  const count = laneCountOf(node);
  if (!count) return [];
  const stored = Array.isArray(node.laneTitles) ? node.laneTitles : null;
  const out = [];
  for (let i = 0; i < count; i += 1) {
    let title = stored ? (typeof stored[i] === "string" ? stored[i] : "") : i === 0 ? node.text || "" : "";
    out.push(title);
  }
  return out;
}
function syncSwimlaneText(node) {
  if (!node || !isSwimlaneShape(node.shape)) return;
  node.text = laneTitlesOf(node)
    .map((s) => (s || "").replace(/^\s+|\s+$/g, ""))
    .filter(Boolean)
    .join("\n");
}
function fmtLaneNum(v) {
  return String(Math.round(v * 1000) / 1000);
}
function swimlaneParts(lanes) {
  const count = clampLaneCount(lanes);
  const parts = [
    { d: "M3 3 H97 V23 H3 Z", head: true },
    { d: "M3 3 H97 V97 H3 Z" },
    { d: "M3 23 H97", fill: false },
  ];
  for (let i = 1; i < count; i += 1) {
    const x = 3 + (94 * i) / count;
    parts.push({ d: `M${fmtLaneNum(x)} 3 V97`, fill: false });
  }
  return parts;
}
const SHAPE_PATHS = {
  diamond: [{ d: "M50 0 L100 50 L50 100 L0 50 Z" }],
  cylinder: [
    { d: "M12 18 C12 9 88 9 88 18 V82 C88 91 12 91 12 82 Z" },
    { d: "M12 18 C12 27 88 27 88 18", fill: false },
  ],
  parallelogram: [{ d: "M24 8 H96 L76 92 H4 Z" }],
  trapezoid: [{ d: "M24 8 H76 L96 92 H4 Z" }],
  triangle: [{ d: "M50 6 L96 92 H4 Z" }],
  hexagon: [{ d: "M24 8 H76 L96 50 L76 92 H24 L4 50 Z" }],
  star: [{ d: "M50 4 L61.8 33.8 L93.7 35.8 L69 56.2 L77 87.2 L50 70 L23 87.2 L31 56.2 L6.3 35.8 L38.2 33.8 Z" }],
  cloud: [
    {
      d: "M14.5 34.5 A15.7 16.8 0 0 1 32.6 16.6 A18.8 20.2 0 0 1 67.4 16.6 A15.7 16.8 0 0 1 85.5 34.5 A16.7 18 0 0 1 84.4 68.2 A15.7 16.8 0 0 1 65.8 85.6 A17.8 19.1 0 0 1 34.1 85.5 A15.7 16.8 0 0 1 15.5 68.2 A16.7 18 0 0 1 14.5 34.4 Z",
    },
  ],
  arrow: [{ d: "M6 34 H58 V14 L96 50 L58 86 V66 H6 Z" }],
  plus: [{ d: "M36 6 H64 V36 H94 V64 H64 V94 H36 V64 H6 V36 H36 Z" }],
  // 泳道使用动态路径，由 swimlaneParts(lanes) 按泳道数生成
  // 时序图：开始 / 结束 / 参与者 / 生命线 / 激活条 / 消息 / 注释
  seqstart: [{ d: "M50 20 a30 30 0 1 0 0 60 a30 30 0 1 0 0 -60 Z", solid: true }],
  seqend: [
    { d: "M50 16 a34 34 0 1 0 0 68 a34 34 0 1 0 0 -68 Z" },
    { d: "M50 30 a20 20 0 1 0 0 40 a20 20 0 1 0 0 -40 Z", solid: true },
  ],
  seqactor: [
    { d: "M50 3 a8 8 0 1 0 0 16 a8 8 0 1 0 0 -16 Z", fill: false },
    { d: "M50 19 V40", fill: false },
    { d: "M35 27 H65", fill: false },
    { d: "M50 40 L36 64", fill: false },
    { d: "M50 40 L64 64", fill: false },
  ],
  seqlifeline: [
    { d: "M3 3 H97 V28 H3 Z" },
    { d: "M50 28 V98", fill: false, dash: true },
  ],
  seqactivation: [{ d: "M12 2 H88 V98 H12 Z" }],
  seqmessage: [
    { d: "M4 74 H93", fill: false },
    { d: "M81 64 L94 74 L81 84", fill: false },
  ],
  seqnote: [
    { d: "M8 10 H66 L92 36 V92 H8 Z" },
    { d: "M66 10 V36 H92", fill: false },
  ],
};
function hasShapeGeometry(shape) {
  return isSwimlaneShape(shape) || !!SHAPE_PATHS[shape];
}
function shapePartsForNode(node) {
  if (node && isSwimlaneShape(node.shape)) return swimlaneParts(laneCountOf(node));
  return node ? SHAPE_PATHS[node.shape] : null;
}
function shapeSvgMarkup(shape, opts) {
  const parts = (opts && opts.parts) || (isSwimlaneShape(shape) ? swimlaneParts(defaultLaneCount(shape)) : SHAPE_PATHS[shape]);
  if (!parts) return "";
  return parts
    .map(
      (part) =>
        `<path class="lb-shape-geo"${part.head ? ' data-swim-head="1"' : ""}${part.fill === false ? ' data-fill="none"' : ""}${part.dash ? ' data-dash="1"' : ""}${part.solid ? ' data-solid="1"' : ""} d="${part.d}"/>`
    )
    .join("");
}
const CONNECTOR_KINDS = new Set(["curve", "elbow", "straight"]);
const CONNECT_KIND_BY_TOOL = {
  connectStraight: "straight",
  connectElbow: "elbow",
  connectCurve: "curve",
};
function isConnectTool(t) {
  return t === "connectStraight" || t === "connectElbow" || t === "connectCurve";
}
const EDGE_KINDS = new Set(["line", "curve", "elbow", "straight"]);
const ARROWS = new Set(["none", "end", "both"]);
const COLOR_LIST = [
  { id: "default", name: "默认" },
  { id: "blue", name: "蓝" },
  { id: "green", name: "绿" },
  { id: "yellow", name: "黄" },
  { id: "orange", name: "橙" },
  { id: "red", name: "红" },
  { id: "purple", name: "紫" },
  { id: "gray", name: "灰" },
];
const COLOR_IDS = new Set(COLOR_LIST.map((c) => c.id));
const FILL_PALETTE = [
  { id: "default", name: "默认" },
  { id: "none", name: "无填充" },
  { id: "blue", name: "蓝" },
  { id: "green", name: "绿" },
  { id: "yellow", name: "黄" },
  { id: "orange", name: "橙" },
  { id: "red", name: "红" },
  { id: "purple", name: "紫" },
  { id: "gray", name: "灰" },
];
const BORDER_PALETTE = [
  { id: "default", name: "默认" },
  { id: "blue", name: "蓝" },
  { id: "green", name: "绿" },
  { id: "yellow", name: "黄" },
  { id: "orange", name: "橙" },
  { id: "red", name: "红" },
  { id: "purple", name: "紫" },
  { id: "gray", name: "灰" },
];
const BORDER_STYLE_OPTIONS = [
  { id: "solid", name: "实线" },
  { id: "dashed", name: "虚线" },
  { id: "none", name: "无边框" },
];
const TEXT_COLOR_PALETTE = [
  { id: "default", name: "默认" },
  { id: "muted", name: "灰" },
  { id: "blue", name: "蓝" },
  { id: "green", name: "绿" },
  { id: "orange", name: "橙" },
  { id: "red", name: "红" },
  { id: "purple", name: "紫" },
];
const TEXT_BG_PALETTE = [
  { id: "none", name: "无底色" },
  { id: "yellow", name: "黄" },
  { id: "green", name: "绿" },
  { id: "blue", name: "蓝" },
  { id: "pink", name: "粉" },
  { id: "purple", name: "紫" },
  { id: "gray", name: "灰" },
];
// 样式模板：只用现有调色板，一个模板只表达一个意思
const BUILTIN_TEMPLATES = [
  { id: "builtin:plain", name: "素白", nameEn: "Plain", style: { fill: "default", stroke: "default", strokeStyle: "solid", textColor: "default", textBg: "none" } },
  { id: "builtin:ink", name: "水墨", nameEn: "Ink", style: { fill: "none", stroke: "gray", strokeStyle: "solid", textColor: "default", textBg: "none" } },
  { id: "builtin:slate", name: "石板", nameEn: "Slate", style: { fill: "gray", stroke: "default", strokeStyle: "none", textColor: "default", textBg: "none" } },
  { id: "builtin:dashed", name: "虚线", nameEn: "Dashed", style: { fill: "default", stroke: "default", strokeStyle: "dashed", textColor: "muted", textBg: "none" } },
  { id: "builtin:highlight", name: "重点", nameEn: "Highlight", style: { fill: "default", stroke: "default", strokeStyle: "solid", textColor: "default", textBg: "yellow" } },
  { id: "builtin:azure", name: "青蓝", nameEn: "Azure", style: { fill: "blue", stroke: "default", strokeStyle: "solid", textColor: "blue", textBg: "none" } },
];
const FILL_IDS = new Set(FILL_PALETTE.map((x) => x.id));
const BORDER_COLOR_IDS = new Set(BORDER_PALETTE.map((x) => x.id));
const BORDER_STYLE_IDS = new Set(BORDER_STYLE_OPTIONS.map((x) => x.id));
const TEXT_COLOR_IDS = new Set(TEXT_COLOR_PALETTE.map((x) => x.id));
const TEXT_BG_IDS = new Set(TEXT_BG_PALETTE.map((x) => x.id));
const EDGE_STYLES = new Set(["solid", "dashed"]);
// 早期版本只有 color 字段（同时给填充和边框上色）。工具栏的填充/边框调色板
// 必须把这种旧颜色读成当前有效值，否则会高亮「默认」但画面是绿色。
function nodeFillValue(n) {
  if (!n) return "default";
  if (n.fill !== undefined) return n.fill;
  if (n.type === "shape" && n.color && n.color !== "default" && COLOR_IDS.has(n.color)) return n.color;
  return "default";
}
function nodeStrokeValue(n) {
  if (!n) return "default";
  if (n.stroke !== undefined) return n.stroke;
  if (n.type === "shape" && n.shape !== "note" && n.color && n.color !== "default" && COLOR_IDS.has(n.color)) return n.color;
  return "default";
}
const DEFAULT_SIZES = {
  rect: { w: 128, h: 84 },
  pill: { w: 144, h: 84 },
  diamond: { w: 108, h: 104 },
  text: { w: 240, h: 40 },
  note: { w: 180, h: 124 },
  frame: { w: 640, h: 360 },
  cylinder: { w: 140, h: 110 },
  parallelogram: { w: 150, h: 84 },
  trapezoid: { w: 150, h: 84 },
  triangle: { w: 120, h: 104 },
  hexagon: { w: 150, h: 90 },
  star: { w: 124, h: 116 },
  cloud: { w: 150, h: 124 },
  arrow: { w: 160, h: 84 },
  plus: { w: 120, h: 104 },
  swimlane: { w: 300, h: 200 },
  swimlane2: { w: 320, h: 200 },
  swimlane3: { w: 360, h: 200 },
  seqstart: { w: 44, h: 44 },
  seqend: { w: 44, h: 44 },
  seqactor: { w: 110, h: 150 },
  seqlifeline: { w: 130, h: 210 },
  seqactivation: { w: 64, h: 150 },
  seqmessage: { w: 220, h: 64 },
  seqnote: { w: 160, h: 110 },
};
const FRAME_PRESETS = [
  { id: "custom", name: "自定义", hint: "拖拽或点击", icon: "frameCustom", w: 0, h: 0 },
  { id: "16:9", name: "16:9", hint: "800 × 450", icon: "frame169", w: 800, h: 450 },
  { id: "4:3", name: "4:3", hint: "640 × 480", icon: "frame43", w: 640, h: 480 },
  { id: "1:1", name: "1:1", hint: "480 × 480", icon: "frame11", w: 480, h: 480 },
  { id: "a4", name: "A4", hint: "600 × 848", icon: "frameA4", w: 600, h: 848 },
];
const NOTE_STYLES = [
  { id: "default", name: "暖黄色" },
  { id: "green", name: "薄荷绿" },
  { id: "blue", name: "天空蓝" },
  { id: "red", name: "樱花粉" },
  { id: "purple", name: "香芋紫" },
];
const TOOLS = [
  { id: "select", label: "选择 (V)" },
  { id: "rect", label: "圆角矩形 (R)" },
  { id: "pill", label: "全圆角矩形 (P)" },
  { id: "diamond", label: "菱形 (D)" },
  { id: "text", label: "文本 (T)" },
  { id: "frame", label: "分区 (F)" },
  { id: "note", label: "便签 (N)" },
];
const CONNECTOR_TOOLS = [
  { id: "line", label: "直线 (L)" },
  { id: "connectStraight", label: "直线连接线 (S)" },
  { id: "connectElbow", label: "折线连接线 (E)" },
  { id: "connectCurve", label: "曲线连接线 (C)" },
];

const ICON_SVG = {
  select:
    '<path d="M4.5 3.5 19 10l-6.4 1.8L10 18.5z"/>',
  rect: '<rect x="4" y="5.5" width="16" height="13" rx="2.5"/>',
  pill: '<rect x="3" y="6.5" width="18" height="11" rx="5.5"/>',
  diamond: '<path d="M12 4 20 12l-8 8-8-8z"/>',
  text: '<path d="M5 6h14"/><path d="M12 6v13"/><path d="M9 19h6"/>',
  mixed: '<rect x="3.5" y="4.5" width="9" height="7" rx="1.8"/><path d="M15 12.5 20.5 16.5 15 20.5z"/>',
  layer: '<path d="m12 4 8 4.2-8 4.2-8-4.2z"/><path d="m4 12.2 8 4.2 8-4.2"/>',
  frame: '<rect x="3" y="5.5" width="18" height="14" rx="2.5"/><path d="M7 9.5h6"/>',
  shapes: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><circle cx="17" cy="7" r="3.5"/><path d="m7 15 4.2 6H2.8z"/><path d="M16.5 13.5 21 18l-4.5 4.5L12 18z"/>',
  mermaid: '<rect x="3" y="3.5" width="7.5" height="5" rx="1.5"/><rect x="13.5" y="15.5" width="7.5" height="5" rx="1.5"/><path d="M10.5 6h3.5a2 2 0 0 1 2 2v7.5"/><path d="M15.5 13.5 14 11.8"/>',
  frameCustom: '<path d="M9 4H6a2 2 0 0 0-2 2v3"/><path d="M15 4h3a2 2 0 0 1 2 2v3"/><path d="M9 20H6a2 2 0 0 1-2-2v-3"/><path d="M15 20h3a2 2 0 0 0 2-2v-3"/>',
  frame169: '<rect x="3" y="7" width="18" height="10" rx="2"/>',
  frame43: '<rect x="4" y="6" width="16" height="12" rx="2"/>',
  frame11: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  frameA4: '<rect x="6" y="3.5" width="12" height="17" rx="2"/><path d="M9 8h6"/><path d="M9 12h6"/>',
  note: '<path d="M16 3.5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5Z"/><path d="M15.5 3.7v3.3a2 2 0 0 0 2 2h3.3"/>',
  line: '<path d="M5 19 19 5"/><circle cx="4.5" cy="19.5" r="1.2" fill="currentColor"/><circle cx="19.5" cy="4.5" r="1.2" fill="currentColor"/>',
  connectStraight: '<path d="M4 18 19 6"/><path d="m19.5 5.5-4.6.7"/><path d="m19.5 5.5-.9 4.5"/>',
  connectElbow: '<path d="M4 18h7.5V6H19"/><path d="m18.5 3.2 3.2 2.8-3.2 2.8"/>',
  connectCurve: '<path d="M4 18c8 0 4-12 15-12"/><path d="m16.5 3 3 3-3 3"/>',
  noteCard:
    '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h6"/>',
  openNote: '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  trash:
    '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  pan: '<path d="M12 3v18"/><path d="M3 12h18"/><path d="m9 6 3-3 3 3"/><path d="m9 18 3 3 3-3"/><path d="m6 9-3 3 3 3"/><path d="m18 9 3 3-3 3"/>',
  zoomIn:
    '<circle cx="11" cy="11" r="7.5"/><path d="M20.5 20.5 16.2 16.2"/><path d="M11 7.8v6.4"/><path d="M7.8 11h6.4"/>',
  zoomOut:
    '<circle cx="11" cy="11" r="7.5"/><path d="M20.5 20.5 16.2 16.2"/><path d="M7.8 11h6.4"/>',
  fit: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M21 16v3a2 2 0 0 1-2 2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/>',
  importFile: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  exportImage: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="8.2" cy="9.5" r="1.4"/><path d="m21 15.5-4.6-4.6L7 20.5"/>',
  more: '<circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  grid: '<circle cx="6" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="18" cy="6" r="1.2" fill="currentColor" stroke="none"/><circle cx="6" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="6" cy="18" r="1.2" fill="currentColor" stroke="none"/><circle cx="12" cy="18" r="1.2" fill="currentColor" stroke="none"/><circle cx="18" cy="18" r="1.2" fill="currentColor" stroke="none"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20.5 20.5-4.9-4.9"/>',
  close: '<path d="m6 6 12 12"/><path d="m18 6-12 12"/>',
  chevronUp: '<path d="m6 15 6-6 6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  template: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
  focus: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M16 3h3a2 2 0 0 1 2 2v3"/><path d="M21 16v3a2 2 0 0 1-2 2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><circle cx="12" cy="12" r="2.5"/>',
};

const PLUGIN_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="7" height="5" rx="1.5"/><rect x="14.5" y="15" width="7" height="5" rx="1.5"/><path d="M9.5 6.5c5.5 0 2 10 5 10"/></svg>`;

let uidCounter = 0;
function uid(prefix) {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}
function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}
function msg(err) {
  return err instanceof Error ? err.message : String(err);
}
function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function num(v, fallback) {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function fmt(v) {
  return Math.round(v * 100) / 100;
}

function emptyDoc() {
  return { format: FORMAT, version: 1, nodes: [], edges: [] };
}

function parseDoc(text) {
  if (!text || !text.trim()) return emptyDoc();
  let raw;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    throw new Error(__t(`不是合法的 JSON：${msg(err)}`, `Invalid JSON: ${msg(err)}`));
  }
  if (!raw || typeof raw !== "object") throw new Error(__t("文件内容不是对象"));
  const nodes = [];
  const ids = new Set();
  for (const n of Array.isArray(raw.nodes) ? raw.nodes : []) {
    if (!n || typeof n !== "object") continue;
    const type = n.type === "note" ? "note" : n.type === "frame" ? "frame" : "shape";
    let id = typeof n.id === "string" && n.id ? n.id : uid("n");
    while (ids.has(id)) id = uid("n");
    ids.add(id);
    const node = {
      id,
      type,
      x: Math.round(num(n.x, 0)),
      y: Math.round(num(n.y, 0)),
      w: Math.max(40, Math.round(num(n.w, 160))),
      h: Math.max(32, Math.round(num(n.h, 64))),
      color: COLOR_IDS.has(n.color) ? n.color : "default",
      text: typeof n.text === "string" ? n.text : "",
    };
    if (FILL_IDS.has(n.fill)) node.fill = n.fill;
    if (BORDER_COLOR_IDS.has(n.stroke)) node.stroke = n.stroke;
    if (BORDER_STYLE_IDS.has(n.strokeStyle)) node.strokeStyle = n.strokeStyle;
    if (type === "shape") {
      node.shape = n.shape === "ellipse" ? "rect" : SHAPES.has(n.shape) ? n.shape : "rect";
      if (isSwimlaneShape(node.shape)) {
        const defaultCount = defaultLaneCount(node.shape);
        const titles = Array.isArray(n.laneTitles) ? n.laneTitles : null;
        const inferred = titles && titles.length > defaultCount ? titles.length : defaultCount;
        node.lanes = clampLaneCount(Number.isFinite(Number(n.lanes)) && n.lanes != null ? n.lanes : inferred);
        if (titles) {
          node.laneTitles = [];
          for (let i = 0; i < node.lanes; i += 1) {
            node.laneTitles.push(typeof titles[i] === "string" ? titles[i] : "");
          }
          syncSwimlaneText(node);
        }
      }
      if (TEXT_COLOR_IDS.has(n.textColor)) node.textColor = n.textColor;
      if (TEXT_BG_IDS.has(n.textBg)) node.textBg = n.textBg;
      if (node.shape === "text") {
        if (!node.fill) node.fill = "none";
        if (!node.strokeStyle) node.strokeStyle = "none";
      }
    } else if (type === "frame") {
      node.shape = "frame";
      if (!node.text) node.text = __t("分区");
    } else {
      node.shape = "note";
      node.file = typeof n.file === "string" ? n.file : "";
    }
    nodes.push(node);
  }
  const edges = [];
  const eids = new Set();
  for (const e of Array.isArray(raw.edges) ? raw.edges : []) {
    if (!e || typeof e !== "object") continue;
    const kind = e.kind === "line" ? "line" : CONNECTOR_KINDS.has(e.kind) ? e.kind : "curve";
    if (kind === "line") {
      const x1 = num(e.x1, NaN);
      const y1 = num(e.y1, NaN);
      const x2 = num(e.x2, NaN);
      const y2 = num(e.y2, NaN);
      if (![x1, y1, x2, y2].every(Number.isFinite)) continue;
      let id = typeof e.id === "string" && e.id ? e.id : uid("e");
      while (eids.has(id)) id = uid("e");
      eids.add(id);
      const lineEdge = {
        id,
        kind: "line",
        arrow: ARROWS.has(e.arrow) ? e.arrow : "none",
        label: typeof e.label === "string" ? e.label : "",
        x1: Math.round(x1),
        y1: Math.round(y1),
        x2: Math.round(x2),
        y2: Math.round(y2),
      };
      if (BORDER_COLOR_IDS.has(e.color)) lineEdge.color = e.color;
      if (EDGE_STYLES.has(e.strokeStyle)) lineEdge.strokeStyle = e.strokeStyle;
      edges.push(lineEdge);
      continue;
    }
    if (!ids.has(e.from) || !ids.has(e.to) || e.from === e.to) continue;
    let id = typeof e.id === "string" && e.id ? e.id : uid("e");
    while (eids.has(id)) id = uid("e");
    eids.add(id);
    const edge = {
      id,
      from: e.from,
      to: e.to,
      kind,
      arrow: ARROWS.has(e.arrow) ? e.arrow : "end",
      label: typeof e.label === "string" ? e.label : "",
    };
    if (SIDES.includes(e.fromSide)) edge.fromSide = e.fromSide;
    if (SIDES.includes(e.toSide)) edge.toSide = e.toSide;
    if (kind === "elbow" && Array.isArray(e.route)) {
      const route = e.route
        .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
        .slice(0, 24)
        .map((p) => ({ x: p.x, y: p.y }));
      if (route.length) edge.route = route;
    }
    if (BORDER_COLOR_IDS.has(e.color)) edge.color = e.color;
    if (EDGE_STYLES.has(e.strokeStyle)) edge.strokeStyle = e.strokeStyle;
    edges.push(edge);
  }
  return { format: FORMAT, version: 1, nodes, edges };
}

function serializeDoc(doc) {
  return JSON.stringify(
    { format: FORMAT, version: 1, nodes: doc.nodes, edges: doc.edges },
    null,
    2
  );
}

/* ---------------- geometry (pure) ---------------- */

function nodeCenter(node) {
  return { x: node.x + node.w / 2, y: node.y + node.h / 2 };
}

function anchorPoint(node, side) {
  switch (side) {
    case "top":
      return { x: node.x + node.w / 2, y: node.y };
    case "bottom":
      return { x: node.x + node.w / 2, y: node.y + node.h };
    case "left":
      return { x: node.x, y: node.y + node.h / 2 };
    default:
      return { x: node.x + node.w, y: node.y + node.h / 2 };
  }
}

function nearestSide(node, pt) {
  let best = "top";
  let bestD = Infinity;
  for (const side of SIDES) {
    const a = anchorPoint(node, side);
    const d = (a.x - pt.x) * (a.x - pt.x) + (a.y - pt.y) * (a.y - pt.y);
    if (d < bestD) {
      bestD = d;
      best = side;
    }
  }
  return best;
}

function chooseSides(a, b) {
  const ca = nodeCenter(a);
  const cb = nodeCenter(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  const scaleX = Math.abs(dx) / Math.max(1, (a.w + b.w) / 2);
  const scaleY = Math.abs(dy) / Math.max(1, (a.h + b.h) / 2);
  if (scaleX >= scaleY) {
    return dx >= 0
      ? { fromSide: "right", toSide: "left" }
      : { fromSide: "left", toSide: "right" };
  }
  return dy >= 0
    ? { fromSide: "bottom", toSide: "top" }
    : { fromSide: "top", toSide: "bottom" };
}

function unit(x, y, fb) {
  const l = Math.hypot(x, y);
  if (l < 1e-6) return fb;
  return { x: x / l, y: y / l };
}

function simplifyPoints(pts) {
  const out = [];
  for (const p of pts) {
    if (
      out.length === 0 ||
      Math.hypot(p.x - out[out.length - 1].x, p.y - out[out.length - 1].y) > 0.5
    ) {
      out.push({ x: p.x, y: p.y });
    }
  }
  let changed = true;
  while (changed && out.length >= 3) {
    changed = false;
    for (let i = 1; i < out.length - 1; i += 1) {
      const a = out[i - 1];
      const b = out[i];
      const c = out[i + 1];
      const cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
      if (Math.abs(cross) < 0.01) {
        out.splice(i, 1);
        changed = true;
        break;
      }
    }
  }
  return out;
}

function elbowPoints(p0, fromSide, p3, toSide, stub) {
  const n1 = NORMAL[fromSide];
  const n2 = NORMAL[toSide];
  const s = stub == null ? 22 : stub;
  const a = { x: p0.x + n1.x * s, y: p0.y + n1.y * s };
  const b = { x: p3.x + n2.x * s, y: p3.y + n2.y * s };
  const pts = [p0, a];
  const h1 = n1.x !== 0;
  const h2 = n2.x !== 0;
  if (h1 && h2) {
    const mx = (a.x + b.x) / 2;
    pts.push({ x: mx, y: a.y }, { x: mx, y: b.y });
  } else if (!h1 && !h2) {
    const my = (a.y + b.y) / 2;
    pts.push({ x: a.x, y: my }, { x: b.x, y: my });
  } else if (h1 && !h2) {
    pts.push({ x: b.x, y: a.y });
  } else {
    pts.push({ x: a.x, y: b.y });
  }
  pts.push(b, p3);
  return simplifyPoints(pts);
}

function resolveEdgeSides(edge, a, b) {
  let fromSide = edge.fromSide;
  let toSide = edge.toSide;
  if (!SIDES.includes(fromSide) || !SIDES.includes(toSide)) {
    const auto = chooseSides(a, b);
    if (!SIDES.includes(fromSide)) fromSide = auto.fromSide;
    if (!SIDES.includes(toSide)) toSide = auto.toSide;
  }
  return { fromSide, toSide };
}

function elbowBendPoints(edge, nodeMap) {
  if (!edge || edge.kind !== "elbow") return [];
  if (Array.isArray(edge.route) && edge.route.length) {
    return edge.route
      .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
      .map((p) => ({ x: p.x, y: p.y }));
  }
  const a = nodeMap.get(edge.from);
  const b = nodeMap.get(edge.to);
  if (!a || !b) return [];
  const { fromSide, toSide } = resolveEdgeSides(edge, a, b);
  const p0 = anchorPoint(a, fromSide);
  const p1 = anchorPoint(b, toSide);
  const pts = simplifyPoints(elbowPoints(p0, fromSide, p1, toSide, 22));
  return pts.slice(1, -1).map((p) => ({ x: p.x, y: p.y }));
}

// 把折线的一段平移出一个正交绕行（第 0 段或最后一段的下端锚点端需要补 stub）
function shiftEdgeSegment(pts, index, shift) {
  const list = pts.map((p) => ({ x: p.x, y: p.y }));
  const n = list.length;
  if (index <= 0) return shiftEdgeFirstSegment(list, shift);
  if (index >= n - 2) return shiftEdgeFirstSegment(list.reverse(), shift).reverse();
  const a = list[index];
  const b = list[index + 1];
  if (Math.abs(a.y - b.y) < 0.5) {
    a.y += shift;
    b.y += shift;
  } else if (Math.abs(a.x - b.x) < 0.5) {
    a.x += shift;
    b.x += shift;
  } else {
    return list;
  }
  return list;
}

function shiftEdgeFirstSegment(pts, shift) {
  const list = pts.map((p) => ({ x: p.x, y: p.y }));
  if (list.length < 2) return list;
  const p0 = list[0];
  const v1 = list[1];
  const dx = v1.x - p0.x;
  const dy = v1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) return list;
  const along = { x: dx / len, y: dy / len };
  const stub = Math.min(22, len * 0.5);
  const u1 = { x: p0.x + along.x * stub, y: p0.y + along.y * stub };
  let middle;
  if (Math.abs(along.x) < 1e-6) {
    const newX = v1.x + shift;
    middle = [u1, { x: newX, y: u1.y }, { x: newX, y: v1.y }];
  } else {
    const newY = v1.y + shift;
    middle = [u1, { x: u1.x, y: newY }, { x: v1.x, y: newY }];
  }
  return simplifyPoints([p0, ...middle, ...list.slice(2)]);
}

function roundedPath(pts, radius) {
  if (!pts || pts.length < 2) return "";
  let d = `M ${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i += 1) {
    const prev = pts[i - 1];
    const p = pts[i];
    const next = pts[i + 1];
    const l1 = Math.hypot(p.x - prev.x, p.y - prev.y);
    const l2 = Math.hypot(next.x - p.x, next.y - p.y);
    const r = Math.min(radius, l1 / 2, l2 / 2);
    if (r < 0.5 || l1 < 1e-6 || l2 < 1e-6) {
      d += ` L ${fmt(p.x)} ${fmt(p.y)}`;
      continue;
    }
    const ax = p.x - ((p.x - prev.x) / l1) * r;
    const ay = p.y - ((p.y - prev.y) / l1) * r;
    const bx = p.x + ((next.x - p.x) / l2) * r;
    const by = p.y + ((next.y - p.y) / l2) * r;
    d += ` L ${fmt(ax)} ${fmt(ay)} Q ${fmt(p.x)} ${fmt(p.y)} ${fmt(bx)} ${fmt(by)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${fmt(last.x)} ${fmt(last.y)}`;
  return d;
}

function polylineMidpoint(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  let acc = 0;
  const half = total / 2;
  for (let i = 1; i < pts.length; i += 1) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (acc + seg >= half && seg > 1e-6) {
      const t = (half - acc) / seg;
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t,
      };
    }
    acc += seg;
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y };
}

function arrowPath(tip, dir, size) {
  const len = size || 10;
  const half = 4.6;
  const bx = tip.x - dir.x * len;
  const by = tip.y - dir.y * len;
  const px = -dir.y;
  const py = dir.x;
  return `M ${fmt(tip.x)} ${fmt(tip.y)} L ${fmt(bx + px * half)} ${fmt(by + py * half)} L ${fmt(bx - px * half)} ${fmt(by - py * half)} Z`;
}

function edgeGeometry(edge, nodeMap) {
  if (edge.kind === "line") {
    const x1 = num(edge.x1, NaN);
    const y1 = num(edge.y1, NaN);
    const x2 = num(edge.x2, NaN);
    const y2 = num(edge.y2, NaN);
    if (![x1, y1, x2, y2].every(Number.isFinite)) return null;
    const p0 = { x: x1, y: y1 };
    const p1 = { x: x2, y: y2 };
    const t = unit(p1.x - p0.x, p1.y - p0.y, { x: 1, y: 0 });
    return {
      d: `M ${fmt(p0.x)} ${fmt(p0.y)} L ${fmt(p1.x)} ${fmt(p1.y)}`,
      mid: { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 },
      p0,
      p1,
      startTravel: t,
      endTravel: t,
    };
  }
  const a = nodeMap.get(edge.from);
  const b = nodeMap.get(edge.to);
  if (!a || !b) return null;
  const { fromSide, toSide } = resolveEdgeSides(edge, a, b);
  const p0 = anchorPoint(a, fromSide);
  const p1 = anchorPoint(b, toSide);
  const kind = CONNECTOR_KINDS.has(edge.kind) ? edge.kind : "curve";
  if (kind === "straight") {
    const t = unit(p1.x - p0.x, p1.y - p0.y, { x: 1, y: 0 });
    return {
      d: `M ${fmt(p0.x)} ${fmt(p0.y)} L ${fmt(p1.x)} ${fmt(p1.y)}`,
      mid: { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 },
      p0,
      p1,
      pts: [p0, p1],
      startTravel: t,
      endTravel: t,
    };
  }
  if (kind === "elbow") {
    let pts;
    if (Array.isArray(edge.route) && edge.route.length) {
      const via = edge.route
        .filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y))
        .map((p) => ({ x: p.x, y: p.y }));
      pts = via.length ? simplifyPoints([p0, ...via, p1]) : simplifyPoints(elbowPoints(p0, fromSide, p1, toSide, 22));
    } else {
      pts = simplifyPoints(elbowPoints(p0, fromSide, p1, toSide, 22));
    }
    if (pts.length < 2) return null;
    const first = pts[0];
    const second = pts[Math.min(1, pts.length - 1)];
    const last = pts[pts.length - 1];
    const prev = pts[Math.max(0, pts.length - 2)];
    return {
      d: roundedPath(pts, 10),
      mid: polylineMidpoint(pts),
      p0,
      p1,
      pts,
      startTravel: unit(second.x - first.x, second.y - first.y, { x: 1, y: 0 }),
      endTravel: unit(last.x - prev.x, last.y - prev.y, { x: 1, y: 0 }),
    };
  }
  const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  const k = Math.max(28, Math.min(dist * 0.5, 180));
  const n0 = NORMAL[fromSide];
  const n1 = NORMAL[toSide];
  const c1 = { x: p0.x + n0.x * k, y: p0.y + n0.y * k };
  const c2 = { x: p1.x + n1.x * k, y: p1.y + n1.y * k };
  return {
    d: `M ${fmt(p0.x)} ${fmt(p0.y)} C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(p1.x)} ${fmt(p1.y)}`,
    mid: {
      x: (p0.x + 3 * c1.x + 3 * c2.x + p1.x) / 8,
      y: (p0.y + 3 * c1.y + 3 * c2.y + p1.y) / 8,
    },
    p0,
    p1,
    startTravel: unit(c1.x - p0.x, c1.y - p0.y, unit(p1.x - p0.x, p1.y - p0.y, { x: 1, y: 0 })),
    endTravel: unit(p1.x - c2.x, p1.y - c2.y, unit(p1.x - p0.x, p1.y - p0.y, { x: 1, y: 0 })),
  };
}


/* ---------------- draw.io import / png export helpers ---------------- */

function getElectronDialog() {
  const tries = [];
  try { tries.push(require("@electron/remote")); } catch {}
  try { tries.push(require("electron")); } catch {}
  try { if (typeof window !== "undefined" && window.require) tries.push(window.require("electron")); } catch {}
  try { if (typeof window !== "undefined") tries.push(window.electron); } catch {}
  for (const e of tries) {
    const d = e && (e.dialog || (e.remote && e.remote.dialog));
    if (d && typeof d.showOpenDialog === "function") return d;
  }
  return null;
}

function parseHexColor(c) {
  if (!c || c === "none" || c === "default") return null;
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function drawioColor(fill, stroke) {
  const rgb = parseHexColor(fill) || parseHexColor(stroke);
  if (!rgb) return "default";
  const { h, s, v } = rgbToHsv(rgb[0], rgb[1], rgb[2]);
  if (v < 0.12) return "default";
  if (s < 0.045) return v > 0.97 ? "default" : "gray";
  if (h < 15 || h >= 345) return "red";
  if (h < 42) return "orange";
  if (h < 70) return "yellow";
  if (h < 165) return "green";
  if (h < 255) return "blue";
  return "purple";
}

function drawioStyle(str) {
  const out = {};
  for (const part of String(str || "").split(";")) {
    if (!part) continue;
    const i = part.indexOf("=");
    if (i === -1) out[part.trim()] = "1";
    else out[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return out;
}

function drawioText(v) {
  if (!v) return "";
  let s = String(v).replace(/<br\s*\/?>/gi, "\n").replace(/<\/(div|p|li|tr|h[1-6])>/gi, "\n");
  let t;
  try {
    const d = new DOMParser().parseFromString("<body>" + s + "</body>", "text/html");
    t = d.body ? d.body.textContent || "" : s.replace(/<[^>]*>/g, "");
  } catch {
    t = s.replace(/<[^>]*>/g, "");
  }
  return t.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function drawioSideFromStyle(style, prefix) {
  const x = style[prefix + "X"];
  const y = style[prefix + "Y"];
  if (x === "1" || x === "0.99") return "right";
  if (x === "0" || x === "0.01") return "left";
  if (y === "0" || y === "0.01") return "top";
  if (y === "1" || y === "0.99") return "bottom";
  return null;
}

function parseDrawioXml(xmlText, idPrefix) {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error(__t("draw.io XML 解析失败"));
  const model = doc.getElementsByTagName("mxGraphModel")[0];
  if (!model) throw new Error(__t("没有找到 mxGraphModel"));
  const root = model.getElementsByTagName("root")[0] || model;
  const cells = Array.from(root.getElementsByTagName("mxCell"));
  const byId = new Map();
  for (const c of cells) if (c.getAttribute("id")) byId.set(c.getAttribute("id"), c);

  const cellToNode = new Map();
  const nodes = [];
  const edges = [];
  let counter = 0;

  const geomOf = (cell) => {
    for (const ch of Array.from(cell.children)) {
      if (ch.tagName === "mxGeometry" || ch.localName === "mxGeometry") return ch;
    }
    return cell.getElementsByTagName("mxGeometry")[0] || null;
  };
  const parentOffset = (cell) => {
    let dx = 0, dy = 0, guard = 0;
    let pid = cell.getAttribute("parent");
    while (pid && byId.has(pid) && guard++ < 30) {
      const pc = byId.get(pid);
      if (pc.getAttribute("vertex") === "1") {
        const pg = geomOf(pc);
        if (pg) {
          dx += parseFloat(pg.getAttribute("x")) || 0;
          dy += parseFloat(pg.getAttribute("y")) || 0;
        }
      }
      pid = pc.getAttribute("parent");
    }
    return { dx, dy };
  };

  for (const cell of cells) {
    if (cell.getAttribute("vertex") !== "1") continue;
    const style = drawioStyle(cell.getAttribute("style"));
    if (style.group !== undefined || cell.getAttribute("connectable") === "0" && !cell.getAttribute("value")) continue;
    const g = geomOf(cell);
    if (!g) continue;
    const w = parseFloat(g.getAttribute("width")) || 0;
    const h = parseFloat(g.getAttribute("height")) || 0;
    if (w < 4 || h < 4) continue;
    const off = parentOffset(cell);
    const x = (parseFloat(g.getAttribute("x")) || 0) + off.dx;
    const y = (parseFloat(g.getAttribute("y")) || 0) + off.dy;
    let shape = "rect";
    if (style.shape === "rhombus" || style.rhombus !== undefined) shape = "diamond";
    else if (style.shape === "ellipse" || style.ellipse !== undefined) shape = "pill";
    else if (style.rounded === "1") {
      const arc = parseFloat(style.arcSize || "15");
      shape = arc >= 40 ? "pill" : "rect";
    }
    const fill = style.fillColor;
    const stroke = style.strokeColor;
    const color =
      fill === "none" && (stroke === "none" || !stroke)
        ? "default"
        : drawioColor(fill, stroke);
    counter += 1;
    const node = {
      id: idPrefix + "n" + counter,
      type: "shape",
      shape,
      x: Math.round(x),
      y: Math.round(y),
      w: Math.max(40, Math.round(w)),
      h: Math.max(32, Math.round(h)),
      color,
      text: drawioText(cell.getAttribute("value")),
    };
    cellToNode.set(cell.getAttribute("id"), node.id);
    nodes.push(node);
  }

  for (const cell of cells) {
    if (cell.getAttribute("edge") !== "1") continue;
    const style = drawioStyle(cell.getAttribute("style"));
    if (style.edgeStyle && /edgeLabel/i.test(cell.getAttribute("style") || "")) continue;
    const from = cellToNode.get(cell.getAttribute("source"));
    const to = cellToNode.get(cell.getAttribute("target"));
    const g = geomOf(cell);
    let sp = null, tp = null;
    if (g) {
      for (const ch of Array.from(g.children)) {
        if (ch.localName !== "mxPoint" && ch.tagName !== "mxPoint") continue;
        const as = ch.getAttribute("as");
        if (as === "sourcePoint") sp = { x: parseFloat(ch.getAttribute("x")) || 0, y: parseFloat(ch.getAttribute("y")) || 0 };
        if (as === "targetPoint") tp = { x: parseFloat(ch.getAttribute("x")) || 0, y: parseFloat(ch.getAttribute("y")) || 0 };
      }
    }
    const label = drawioText(cell.getAttribute("value"));
    const endArrowRaw = style.endArrow;
    const startArrowRaw = style.startArrow;
    const hasEnd = endArrowRaw !== "none";
    const hasStart = !!startArrowRaw && startArrowRaw !== "none";
    const arrow = hasEnd && hasStart ? "both" : hasEnd ? "end" : "none";
    let kind = "straight";
    if (style.curved === "1" || /curved/i.test(style.edgeStyle || "")) kind = "curve";
    else if (/orthogonal|elbow/i.test(style.edgeStyle || "")) kind = "elbow";
    if (from && to) {
      const edge = { id: idPrefix + "e" + (edges.length + 1), from, to, kind, arrow, label };
      const fs = drawioSideFromStyle(style, "exit");
      const ts = drawioSideFromStyle(style, "entry");
      if (fs) edge.fromSide = fs;
      if (ts) edge.toSide = ts;
      edges.push(edge);
    } else if (sp && tp) {
      edges.push({
        id: idPrefix + "e" + (edges.length + 1),
        kind: "line",
        arrow,
        label,
        x1: Math.round(sp.x),
        y1: Math.round(sp.y),
        x2: Math.round(tp.x),
        y2: Math.round(tp.y),
      });
    }
  }

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of nodes) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.w);
    maxY = Math.max(maxY, n.y + n.h);
  }
  if (!nodes.length) { minX = minY = 0; maxX = maxY = 0; }
  return { nodes, edges, minX, minY, maxX, maxY };
}

async function inflateDrawioDiagram(b64) {
  const bin = atob(b64.replace(/\s+/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (typeof DecompressionStream === "undefined") {
    throw new Error(__t("当前环境不支持解压 draw.io 压缩数据，请在 draw.io 中关闭压缩后重试"));
  }
  const ds = new DecompressionStream("deflate-raw");
  const stream = new Blob([bytes]).stream().pipeThrough(ds);
  const buf = await new Response(stream).arrayBuffer();
  const raw = new TextDecoder("utf-8").decode(buf);
  try { return decodeURIComponent(raw); } catch { return raw; }
}

async function parseDrawioContent(text, filePath) {
  let content = String(text || "");
  if (/\.svg$/i.test(filePath || "") || /<svg[\s>]/i.test(content)) {
    const m = content.match(/<mxfile[\s\S]*?<\/mxfile>/i);
    if (!m) throw new Error(__t("这个 SVG 里没有 draw.io 图形数据"));
    content = m[0];
  }
  const xmls = [];
  const diagramRe = /<diagram\b[^>]*>([\s\S]*?)<\/diagram>/gi;
  let dm;
  while ((dm = diagramRe.exec(content))) {
    const body = dm[1].trim();
    if (!body) continue;
    if (body.startsWith("<")) xmls.push(body);
    else xmls.push(await inflateDrawioDiagram(body));
  }
  if (!xmls.length) {
    if (/<mxGraphModel/i.test(content)) xmls.push(content);
    else throw new Error(__t("没有识别到 draw.io 图形内容"));
  }
  const pages = [];
  for (let i = 0; i < xmls.length; i++) pages.push(parseDrawioXml(xmls[i], "dio" + i + "_"));
  return pages;
}

function pngRoundRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const out = [];
  for (const para of String(text || "").split("\n")) {
    if (!para) { out.push(""); continue; }
    let line = "";
    for (const ch of Array.from(para)) {
      const test = line + ch;
      if (line && ctx.measureText(test).width > maxWidth) {
        out.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

/* ---------------- picker modal ---------------- */

/* 笔记里 ![[x.lbrd]] 渲染成只读缩略图（embedRegistry 回调）：节点复用画板本身的样式类，连线画成直线，只做示意；
   支持 ![[x.lbrd|宽]] / ![[x.lbrd|宽x高]] 指定视口尺寸，嵌入内可放大缩小、拖动平移、适应窗口，原画板改动后自动刷新，点击打开画板 */
function renderBoardEmbed(ctx, file) {
  // 回调必须返回一个 Component，否则 Obsidian 会改用通用的文件卡片；渲染本身全程兜底
  const comp = new BoardEmbedComponent();
  renderBoardEmbedAsync(ctx, file, comp).catch(() => {});
  return comp;
}

// Obsidian 会把它 addChild 并调用 loadFile()；卸载时清理监听与观察器
class BoardEmbedComponent extends Component {
  loadFile() {}
  setCleanup(fn) {
    this._lbCleanup = fn;
  }
  onunload() {
    if (typeof this._lbCleanup === "function") {
      try { this._lbCleanup(); } catch (err) { /* 忽略清理异常 */ }
    }
    this._lbCleanup = null;
  }
}

const LB_EMBED_MIN_K = 0.5;
const LB_EMBED_MAX_K = 8;
const LB_EMBED_SIZE_RE = /^\s*([0-9]+)\s*(?:x\s*([0-9]+)\s*)?$/;

function parseLbSizeToken(token) {
  if (!token) return null;
  const m = LB_EMBED_SIZE_RE.exec(String(token).trim());
  if (!m) return null;
  const width = parseInt(m[1], 10);
  if (!Number.isFinite(width) || width <= 0) return null;
  const height = m[2] ? parseInt(m[2], 10) : 0;
  return { width, height: Number.isFinite(height) && height > 0 ? height : 0 };
}

// 读取 Obsidian 写在嵌入容器上的尺寸：优先 width / height 属性，退化读 alt 里的 `|400` / `400x300`
function parseLbEmbedSize(el) {
  const w = parseInt(el.getAttribute("width") || "", 10);
  const h = parseInt(el.getAttribute("height") || "", 10);
  if (Number.isFinite(w) && w > 0) return { width: w, height: Number.isFinite(h) && h > 0 ? h : 0 };
  const alt = el.getAttribute("alt") || "";
  const bar = alt.lastIndexOf("|");
  if (bar !== -1) {
    const parsed = parseLbSizeToken(alt.slice(bar + 1));
    if (parsed) return parsed;
  }
  return parseLbSizeToken(alt) || { width: 0, height: 0 };
}

function lbEmbedViewportSize(w, h, size) {
  const ratio = w > 0 && h > 0 ? h / w : 0.6;
  if (size.width > 0) {
    const height = size.height > 0 ? size.height : Math.max(120, Math.min(900, Math.round(size.width * ratio)));
    return { width: size.width, height };
  }
  if (size.height > 0) return { width: 0, height: size.height };
  const oldScale = Math.min(0.8, 640 / Math.max(1, w), 360 / Math.max(1, h));
  return { width: 0, height: Math.max(80, Math.round(h * oldScale)) };
}

function lbEmbedFitScale(contentW, contentH, viewW, viewH) {
  if (contentW <= 0 || contentH <= 0 || viewW <= 0 || viewH <= 0) return 1;
  return Math.min(viewW / contentW, viewH / contentH);
}

function lbEmbedTransform(state, fit, viewW, viewH) {
  const scale = fit * state.k;
  return { scale, tx: viewW / 2 - state.cx * scale, ty: viewH / 2 - state.cy * scale };
}

function lbEmbedZoomAt(state, fit, viewW, viewH, px, py, factor) {
  const k = Math.min(LB_EMBED_MAX_K, Math.max(LB_EMBED_MIN_K, state.k * factor));
  if (k === state.k) return state;
  const { scale, tx, ty } = lbEmbedTransform(state, fit, viewW, viewH);
  const ux = (px - tx) / scale;
  const uy = (py - ty) / scale;
  const newScale = fit * k;
  return { k, cx: ux + (viewW / 2 - px) / newScale, cy: uy + (viewH / 2 - py) / newScale };
}

function lbEmbedPanBy(state, fit, dx, dy) {
  const scale = fit * state.k;
  if (scale <= 0) return state;
  return { k: state.k, cx: state.cx - dx / scale, cy: state.cy - dy / scale };
}

async function renderBoardEmbedAsync(ctx, file, comp) {
  const appRef = (ctx && ctx.app) || app;
  const sourcePath = (ctx && ctx.sourcePath) || "";
  const host = ctx && ctx.containerEl;
  if (!file || !host) return;
  const owner = comp || new BoardEmbedComponent();

  let viewport = null;
  let world = null;
  let pctEl = null;
  let resizeObs = null;
  let contentW = 0;
  let contentH = 0;
  let hasContent = false;
  let fit = 1;
  let view = { k: 1, cx: 0, cy: 0 };
  let renderToken = 0;
  let refreshTimer = null;

  let dragActive = false;
  let dragMoved = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartView = { k: 1, cx: 0, cy: 0 };
  let suppressClick = false;

  const applyTransform = () => {
    if (!viewport || !world || !hasContent) return;
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    if (vw <= 0 || vh <= 0) return;
    const t = lbEmbedTransform(view, fit, vw, vh);
    world.style.transform = `translate(${t.tx}px, ${t.ty}px) scale(${t.scale})`;
    if (pctEl) pctEl.textContent = Math.round(view.k * 100) + "%";
  };

  const zoomBy = (factor) => {
    if (!viewport || !hasContent) return;
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    if (vw <= 0 || vh <= 0) return;
    view = lbEmbedZoomAt(view, fit, vw, vh, vw / 2, vh / 2, factor);
    applyTransform();
  };

  const fitToWindow = () => {
    if (!viewport || !hasContent) return;
    fit = lbEmbedFitScale(contentW, contentH, viewport.clientWidth, viewport.clientHeight);
    view = { k: 1, cx: contentW / 2, cy: contentH / 2 };
    applyTransform();
  };

  const makeButton = (cls, icon, label, action) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lb-embed-btn " + cls;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
    setIcon(btn, icon);
    btn.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      action();
    });
    return btn;
  };

  const observeViewport = () => {
    if (resizeObs) resizeObs.disconnect();
    if (!viewport) return;
    const target = viewport;
    resizeObs = new ResizeObserver(() => {
      if (!hasContent || !viewport) return;
      const vw = target.clientWidth;
      const vh = target.clientHeight;
      if (vw <= 0 || vh <= 0) return;
      fit = lbEmbedFitScale(contentW, contentH, vw, vh);
      applyTransform();
    });
    resizeObs.observe(target);
  };

  const buildSkeleton = () => {
    host.empty();
    host.addClass("lb-embed");
    host.setAttribute("title", file.basename);
    viewport = host.createDiv({ cls: "lb-embed-viewport" });
    world = viewport.createDiv({ cls: "lb-embed-world" });

    const controls = viewport.createDiv({ cls: "lb-embed-controls" });
    controls.appendChild(makeButton("lb-embed-btn-out", "minus", __t("缩小", "Zoom out"), () => zoomBy(1 / 1.25)));
    pctEl = controls.createSpan({ cls: "lb-embed-pct", text: "100%" });
    controls.appendChild(makeButton("lb-embed-btn-in", "plus", __t("放大", "Zoom in"), () => zoomBy(1.25)));
    controls.appendChild(makeButton("lb-embed-btn-fit", "maximize", __t("适应窗口", "Zoom to fit"), fitToWindow));

    viewport.addEventListener("click", (ev) => {
      const target = ev.target instanceof Element ? ev.target : null;
      if (target && target.closest(".lb-embed-controls")) return;
      if (suppressClick) {
        suppressClick = false;
        ev.preventDefault();
        ev.stopPropagation();
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      appRef.workspace.openLinkText(file.path, sourcePath, Keymap.isModEvent(ev));
    });

    const vp = viewport;
    vp.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      const target = ev.target instanceof Element ? ev.target : null;
      if (target && target.closest(".lb-embed-controls")) return;
      if (!hasContent) return;
      dragActive = true;
      dragMoved = false;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      dragStartView = { k: view.k, cx: view.cx, cy: view.cy };
      vp.addClass("is-dragging");
      try {
        vp.setPointerCapture(ev.pointerId);
      } catch (err) { /* 合成事件没有可捕获的指针 */ }
      ev.stopPropagation();
    });
    vp.addEventListener("pointermove", (ev) => {
      if (!dragActive) return;
      const dx = ev.clientX - dragStartX;
      const dy = ev.clientY - dragStartY;
      if (!dragMoved && Math.hypot(dx, dy) > 3) dragMoved = true;
      if (!dragMoved) return;
      view = lbEmbedPanBy(dragStartView, fit, dx, dy);
      applyTransform();
      ev.preventDefault();
    });
    const endDrag = (ev) => {
      if (!dragActive) return;
      dragActive = false;
      vp.removeClass("is-dragging");
      try {
        vp.releasePointerCapture(ev.pointerId);
      } catch (err) { /* 忽略 */ }
      if (dragMoved) {
        suppressClick = true;
        window.setTimeout(() => { suppressClick = false; }, 0);
      }
    };
    vp.addEventListener("pointerup", endDrag);
    vp.addEventListener("pointercancel", endDrag);
    vp.addEventListener("wheel", (ev) => {
      if (!ev.ctrlKey && !ev.metaKey) return;
      if (!hasContent) return;
      ev.preventDefault();
      ev.stopPropagation();
      const rect = vp.getBoundingClientRect();
      const factor = ev.deltaY < 0 ? 1.15 : 1 / 1.15;
      view = lbEmbedZoomAt(view, fit, rect.width, rect.height, ev.clientX - rect.left, ev.clientY - rect.top, factor);
      applyTransform();
    }, { passive: false });
    observeViewport();
  };

  const draw = async () => {
    const token = ++renderToken;
    let doc;
    try {
      doc = parseDoc(await appRef.vault.read(file));
    } catch (err) {
      return;
    }
    if (token !== renderToken) return;
    if (!doc.nodes.length) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of doc.nodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w);
      maxY = Math.max(maxY, n.y + n.h);
    }
    const pad = 24;
    const w = Math.max(1, maxX - minX + pad * 2);
    const h = Math.max(1, maxY - minY + pad * 2);
    const prev = hasContent && contentW > 0 && contentH > 0
      ? { k: view.k, nx: view.cx / contentW, ny: view.cy / contentH }
      : null;
    if (!viewport || !world) buildSkeleton();
    world.empty();
    const edges = document.createElementNS(SVG_NS, "svg");
    edges.setAttribute("class", "lb-embed-edges");
    edges.setAttribute("width", String(w));
    edges.setAttribute("height", String(h));
    edges.innerHTML =
      '<defs><marker id="lbEmbedArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z"/></marker></defs>';
    world.appendChild(edges);
    const byId = new Map(doc.nodes.map((n) => [n.id, n]));
    for (const e of doc.edges) {
      if (e.kind === "line") continue;
      const a = byId.get(e.from);
      const b = byId.get(e.to);
      if (!a || !b) continue;
      const line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("x1", String(a.x + a.w / 2 - minX + pad));
      line.setAttribute("y1", String(a.y + a.h / 2 - minY + pad));
      line.setAttribute("x2", String(b.x + b.w / 2 - minX + pad));
      line.setAttribute("y2", String(b.y + b.h / 2 - minY + pad));
      line.setAttribute("class", "lb-embed-edge");
      if (e.arrow !== "none") line.setAttribute("marker-end", "url(#lbEmbedArrow)");
      if (e.arrow === "both") line.setAttribute("marker-start", "url(#lbEmbedArrow)");
      if (e.strokeStyle === "dashed") line.setAttribute("stroke-dasharray", "6 4");
      edges.appendChild(line);
      if (e.label) {
        const t = document.createElementNS(SVG_NS, "text");
        t.setAttribute("x", String((a.x + a.w / 2 + b.x + b.w / 2) / 2 - minX + pad));
        t.setAttribute("y", String((a.y + a.h / 2 + b.y + b.h / 2) / 2 - minY + pad - 4));
        t.setAttribute("class", "lb-embed-edge-label");
        t.textContent = e.label;
        edges.appendChild(t);
      }
    }
    for (const n of doc.nodes) {
      const node = world.createDiv({ cls: "lb-node" });
      node.addClass("lb-color-" + (n.color || "default"));
      if (n.type === "frame") {
        node.addClass("lb-type-frame");
        const label = node.createDiv({ cls: "lb-frame-label" });
        label.createSpan({ cls: "lb-frame-label-text", text: n.text || __t("分区") });
        node.createDiv({ cls: "lb-frame-body" });
      } else {
        node.addClass("lb-type-shape", "lb-shape-" + (n.type === "note" ? "note" : n.shape));
        if (FILL_IDS.has(n.fill)) node.addClass("lb-fill-" + n.fill);
        if (BORDER_COLOR_IDS.has(n.stroke)) node.addClass("lb-stroke-" + n.stroke);
        if (BORDER_STYLE_IDS.has(n.strokeStyle)) node.addClass("lb-border-" + n.strokeStyle);
        if (TEXT_COLOR_IDS.has(n.textColor)) node.addClass("lb-textcolor-" + n.textColor);
        if (TEXT_BG_IDS.has(n.textBg)) node.addClass("lb-textbg-" + n.textBg);
        const boxKey = n.type === "note" ? "note" : ["rect", "pill", "note"].includes(n.shape) ? n.shape : "rect";
        node.createDiv({ cls: "lb-shape-box lb-shape-box-" + boxKey });
        const text = node.createDiv({ cls: "lb-node-text" });
        text.createSpan({
          cls: "lb-text-inner",
          text: n.type === "note" && n.file ? n.file.split("/").pop().replace(/\.md$/i, "") : n.text || "",
        });
      }
      node.style.left = n.x - minX + pad + "px";
      node.style.top = n.y - minY + pad + "px";
      node.style.width = n.w + "px";
      node.style.height = n.h + "px";
    }
    contentW = w;
    contentH = h;
    // 尺寸属性由 Obsidian 在创建嵌入之后写入，渲染时再读
    const size = parseLbEmbedSize(host);
    const vs = lbEmbedViewportSize(w, h, size);
    host.style.width = vs.width > 0 ? vs.width + "px" : "";
    viewport.style.height = vs.height + "px";
    const vw = viewport.clientWidth;
    const vh = viewport.clientHeight;
    fit = lbEmbedFitScale(w, h, vw, vh);
    view = prev ? { k: prev.k, cx: prev.nx * w, cy: prev.ny * h } : { k: 1, cx: w / 2, cy: h / 2 };
    hasContent = true;
    applyTransform();
  };

  const scheduleDraw = () => {
    if (refreshTimer) window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(() => {
      refreshTimer = null;
      void draw();
    }, 150);
  };
  if (typeof owner.registerEvent === "function") {
    owner.registerEvent(appRef.vault.on("modify", (f) => {
      if (f && f.path === file.path) scheduleDraw();
    }));
  }
  owner.setCleanup(() => {
    renderToken++;
    if (refreshTimer) window.clearTimeout(refreshTimer);
    if (resizeObs) resizeObs.disconnect();
    resizeObs = null;
  });

  await draw();
}

class TemplateNameModal extends Modal {
  constructor(app, plugin, node) {
    super(app);
    this.plugin = plugin;
    this.node = node;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("lb-tpl-modal");
    contentEl.createEl("h3", { text: __t("保存当前样式为模板") });
    const input = contentEl.createEl("input", {
      cls: "lb-tpl-input",
      attr: { type: "text", placeholder: __t("模板名称"), value: "" },
    });
    const actions = contentEl.createDiv({ cls: "lb-mm-actions" });
    actions.createEl("button", { attr: { type: "button" }, text: __t("取消") }).addEventListener("click", () => this.close());
    const ok = actions.createEl("button", { cls: "mod-cta", attr: { type: "button" }, text: __t("保存") });
    const submit = () => {
      const name = input.value.trim();
      if (!name) {
        input.focus();
        return;
      }
      const list = Array.isArray(this.plugin.settings.styleTemplates) ? this.plugin.settings.styleTemplates : [];
      const keys = ["fill", "stroke", "strokeStyle", "textColor", "textBg"];
      const style = {};
      for (const k of keys) if (this.node[k] != null) style[k] = this.node[k];
      list.push({ id: "tpl_" + Date.now().toString(36), name, style });
      this.plugin.settings.styleTemplates = list;
      this.plugin.saveSettings();
      new Notice(__t("已保存模板：") + name);
      this.close();
    };
    ok.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        this.close();
      }
    });
    window.requestAnimationFrame(() => input.focus());
  }
  onClose() {
    this.contentEl.empty();
  }
}

class MermaidModal extends Modal {
  constructor(app, view) {
    super(app);
    this.view = view;
  }
  onOpen() {
    const { contentEl, modalEl } = this;
    modalEl.addClass("lb-mermaid-modal");
    contentEl.createEl("h3", { text: __t("Mermaid 绘图") });
    contentEl.createDiv({
      cls: "lb-mm-hint",
      text: __t("支持 flowchart / graph / stateDiagram，生成后可继续用形状、连线和分区编辑。"),
    });
    const ta = contentEl.createEl("textarea", {
      cls: "lb-mm-textarea",
      attr: {
        spellcheck: "false",
        placeholder: __t("flowchart TD\n  A[开始] --> B{条件满足？}\n  B -->|是| C[方案 A]\n  B -->|否| D[方案 B]"),
      },
    });
    const errEl = contentEl.createDiv({ cls: "lb-mm-error" });
    const actions = contentEl.createDiv({ cls: "lb-mm-actions" });
    const cancelBtn = actions.createEl("button", { attr: { type: "button" }, text: __t("取消") });
    const okBtn = actions.createEl("button", { cls: "mod-cta", attr: { type: "button" }, text: __t("插入画板") });
    const submit = () => {
      errEl.setText("");
      if (!ta.value.trim()) {
        errEl.setText(__t("请先粘贴 Mermaid 文本"));
        return;
      }
      try {
        const res = this.view.importMermaid(ta.value);
        new Notice(__t(`已插入 Mermaid：${res.nodeCount} 个节点、${res.edgeCount} 条连线`, `Inserted Mermaid: ${res.nodeCount} nodes, ${res.edgeCount} connectors`));
        this.close();
      } catch (err) {
        errEl.setText(msg(err));
      }
    };
    okBtn.addEventListener("click", submit);
    cancelBtn.addEventListener("click", () => this.close());
    ta.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        submit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        this.close();
      }
    });
    window.requestAnimationFrame(() => ta.focus());
  }
  onClose() {
    this.contentEl.empty();
  }
}

class NotePickerModal extends FuzzySuggestModal {
  constructor(app, files, onPick) {
    super(app);
    this.files = files;
    this.onPick = onPick;
    this.setPlaceholder(__t("选择要插入画板的笔记"));
  }
  getItems() {
    return this.files;
  }
  getItemText(file) {
    return file.path;
  }
  onChooseItem(file) {
    this.onPick(file);
  }
}

/* ---------------- alignment guides / snapping ---------------- */

function bboxOfNodes(nodes) {
  const list = (nodes || []).filter(Boolean);
  if (!list.length) return null;
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const n of list) {
    x1 = Math.min(x1, n.x);
    y1 = Math.min(y1, n.y);
    x2 = Math.max(x2, n.x + n.w);
    y2 = Math.max(y2, n.y + n.h);
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

function boxAxisGuides(b, axis) {
  return axis === "x"
    ? [b.x, b.x + b.w / 2, b.x + b.w]
    : [b.y, b.y + b.h / 2, b.y + b.h];
}

function computeAlignSnap(box, others, threshold) {
  if (!box || !others || !others.length) return { dx: 0, dy: 0 };
  let bestX = null;
  let bestY = null;
  for (const other of others) {
    for (const s of boxAxisGuides(box, "x")) {
      for (const t of boxAxisGuides(other, "x")) {
        const d = t - s;
        if (Math.abs(d) <= threshold && (!bestX || Math.abs(d) < Math.abs(bestX))) bestX = d;
      }
    }
    for (const s of boxAxisGuides(box, "y")) {
      for (const t of boxAxisGuides(other, "y")) {
        const d = t - s;
        if (Math.abs(d) <= threshold && (!bestY || Math.abs(d) < Math.abs(bestY))) bestY = d;
      }
    }
  }
  return { dx: bestX == null ? 0 : bestX, dy: bestY == null ? 0 : bestY };
}

function computeResizeAlignSnap(box, dir, others, threshold) {
  if (!box || !dir || !others || !others.length) return { dx: 0, dy: 0 };
  let bestX = null;
  let bestY = null;
  const hEdge = dir.includes("e") ? box.x + box.w : box.x;
  const vEdge = dir.includes("s") ? box.y + box.h : box.y;
  for (const other of others) {
    for (const t of boxAxisGuides(other, "x")) {
      const d = t - hEdge;
      if (Math.abs(d) <= threshold && (bestX === null || Math.abs(d) < Math.abs(bestX))) bestX = d;
    }
    for (const t of boxAxisGuides(other, "y")) {
      const d = t - vEdge;
      if (Math.abs(d) <= threshold && (bestY === null || Math.abs(d) < Math.abs(bestY))) bestY = d;
    }
  }
  return { dx: bestX === null ? 0 : bestX, dy: bestY === null ? 0 : bestY };
}

function collectAlignGuides(box, others, tol, pad) {
  if (!box || !others || !others.length) return [];
  const p = pad == null ? 10 : pad;
  const eps = tol == null ? 0.75 : tol;
  const out = [];
  for (const axis of ["x", "y"]) {
    const spanKey = axis === "x" ? "y" : "x";
    const sizeKey = axis === "x" ? "h" : "w";
    const srcVals = boxAxisGuides(box, axis);
    const a1 = box[spanKey];
    const a2 = a1 + box[sizeKey];
    const axisLines = [];
    for (const other of others) {
      const oVals = boxAxisGuides(other, axis);
      const matches = [];
      for (let si = 0; si < srcVals.length; si += 1) {
        for (let ti = 0; ti < oVals.length; ti += 1) {
          if (Math.abs(srcVals[si] - oVals[ti]) <= eps) matches.push({ si, ti, pos: oVals[ti] });
        }
      }
      if (!matches.length) continue;
      // 等宽/等高时，左右或上下两边已对齐就不再叠画中心线
      const has = (si, ti) => matches.some((m) => m.si === si && m.ti === ti);
      const skipCenter = has(0, 0) && has(2, 2);
      const picked = matches.filter((m) => !(skipCenter && m.si === 1 && m.ti === 1));
      const b1 = other[spanKey];
      const b2 = b1 + other[sizeKey];
      const gap = Math.max(0, Math.max(a1, b1) - Math.min(a2, b2));
      for (const m of picked) {
        const start = Math.min(a1, b1) - p;
        const end = Math.max(a2, b2) + p;
        axisLines.push({ axis, pos: m.pos, start, end, gap });
      }
    }
    axisLines.sort((a, b) => a.gap - b.gap);
    const kept = [];
    for (const line of axisLines) {
      if (kept.length >= 2) break;
      const dup = kept.some(
        (k) => Math.abs(k.pos - line.pos) < 1.2 && Math.abs(k.start - line.start) < 2 && Math.abs(k.end - line.end) < 2
      );
      if (!dup) kept.push({ axis: line.axis, pos: line.pos, start: line.start, end: line.end });
    }
    out.push(...kept);
  }
  return out;
}

/* ---------------- auto layout & AI helpers (pure) ---------------- */

const LAYOUT_DIRS = new Set(["TB", "BT", "LR", "RL"]);
const SHAPE_ALIAS = {
  rect: "rect",
  rectangle: "rect",
  pill: "pill",
  diamond: "diamond",
  note: "note",
  sticky: "note",
  "圆角矩形": "rect",
  "全圆角矩形": "pill",
  "菱形": "diamond",
  "便签": "note",
  text: "text",
  "文本": "text",
  label: "text",
  "文字": "text",
  cylinder: "cylinder",
  database: "cylinder",
  "圆柱": "cylinder",
  parallelogram: "parallelogram",
  "平行四边形": "parallelogram",
  trapezoid: "trapezoid",
  "梯形": "trapezoid",
  triangle: "triangle",
  "三角形": "triangle",
  hexagon: "hexagon",
  "六边形": "hexagon",
  star: "star",
  "星形": "star",
  cloud: "cloud",
  "云朵": "cloud",
  arrow: "arrow",
  "箭头": "arrow",
  "右箭头": "arrow",
  plus: "plus",
  cross: "plus",
  "十字": "plus",
  "加号": "plus",
  swimlane: "swimlane",
  "泳道": "swimlane",
  swimlane2: "swimlane2",
  "双列泳道": "swimlane2",
  "双泳道": "swimlane2",
  swimlane3: "swimlane3",
  "三列泳道": "swimlane3",
  "三泳道": "swimlane3",
  seqstart: "seqstart",
  "开始": "seqstart",
  "开始节点": "seqstart",
  startnode: "seqstart",
  seqend: "seqend",
  "结束": "seqend",
  "结束节点": "seqend",
  endnode: "seqend",
  seqactor: "seqactor",
  "参与者": "seqactor",
  "actor": "seqactor",
  seqlifeline: "seqlifeline",
  "生命线": "seqlifeline",
  lifeline: "seqlifeline",
  seqactivation: "seqactivation",
  "激活条": "seqactivation",
  activation: "seqactivation",
  seqmessage: "seqmessage",
  "消息": "seqmessage",
  message: "seqmessage",
  seqnote: "seqnote",
  "注释": "seqnote",
};
const EDGE_KIND_ALIAS = {
  straight: "straight",
  elbow: "elbow",
  curve: "curve",
  line: "line",
  "直线连接线": "straight",
  "折线连接线": "elbow",
  "曲线连接线": "curve",
  "直线": "line",
};

function layoutDir(value) {
  const dir = String(value == null || value === "" ? "TB" : value).trim().toUpperCase();
  if (!LAYOUT_DIRS.has(dir)) throw new Error(__t(`direction 只能是 TB、BT、LR、RL 之一`, "direction must be one of TB, BT, LR, RL"));
  return dir;
}

function layoutPositions(nodes, edges, options) {
  const opts = options || {};
  const dir = layoutDir(opts.direction);
  const gapX = Number.isFinite(Number(opts.gapX)) ? Math.max(0, Number(opts.gapX)) : 48;
  const gapY = Number.isFinite(Number(opts.gapY)) ? Math.max(0, Number(opts.gapY)) : 56;
  const list = (Array.isArray(nodes) ? nodes : []).filter(
    (n) => n && n.id && n.type !== "frame" && Number.isFinite(n.w) && Number.isFinite(n.h)
  );
  const result = new Map();
  if (!list.length) return result;
  const ids = new Set(list.map((n) => n.id));
  const out = new Map(list.map((n) => [n.id, []]));
  const und = new Map(list.map((n) => [n.id, []]));
  for (const e of Array.isArray(edges) ? edges : []) {
    if (!e || e.kind === "line" || !ids.has(e.from) || !ids.has(e.to) || e.from === e.to) continue;
    out.get(e.from).push(e.to);
    und.get(e.from).push(e.to);
    und.get(e.to).push(e.from);
  }
  const linked = new Set([...ids].filter((id) => und.get(id).length > 0));
  // 去掉 DFS 回边，按最长路径分层
  const state = new Map();
  const back = new Set();
  const dfs = (u) => {
    state.set(u, 1);
    for (const v of out.get(u)) {
      const s = state.get(v) || 0;
      if (s === 1) back.add(u + "\u0000" + v);
      else if (!s) dfs(v);
    }
    state.set(u, 2);
  };
  for (const n of list) if (linked.has(n.id) && !state.get(n.id)) dfs(n.id);
  const dagOut = new Map(list.map((n) => [n.id, new Set()]));
  const indeg = new Map(list.map((n) => [n.id, 0]));
  for (const n of list) {
    if (!linked.has(n.id)) continue;
    for (const v of out.get(n.id)) {
      if (back.has(n.id + "\u0000" + v) || dagOut.get(n.id).has(v)) continue;
      dagOut.get(n.id).add(v);
      indeg.set(v, indeg.get(v) + 1);
    }
  }
  const layer = new Map(list.map((n) => [n.id, 0]));
  const queue = list.filter((n) => linked.has(n.id) && indeg.get(n.id) === 0).map((n) => n.id);
  for (let i = 0; i < queue.length; i += 1) {
    const u = queue[i];
    for (const v of dagOut.get(u)) {
      layer.set(v, Math.max(layer.get(v), layer.get(u) + 1));
      indeg.set(v, indeg.get(v) - 1);
      if (indeg.get(v) === 0) queue.push(v);
    }
  }
  // 孤立节点统一放到最后一层
  let maxLayer = 0;
  for (const n of list) if (linked.has(n.id)) maxLayer = Math.max(maxLayer, layer.get(n.id));
  if (list.some((n) => !linked.has(n.id))) {
    maxLayer += 1;
    for (const n of list) if (!linked.has(n.id)) layer.set(n.id, maxLayer);
  }
  const layers = Array.from({ length: maxLayer + 1 }, () => []);
  for (const n of list) layers[layer.get(n.id)].push(n);
  for (let l = 1; l <= maxLayer; l += 1) {
    if (!layers[l].length) continue;
    const prev = new Map(layers[l - 1].map((n, i) => [n.id, i]));
    layers[l] = layers[l]
      .map((n, i) => {
        const ps = und.get(n.id).map((id) => prev.get(id)).filter((v) => v != null);
        return { n, i, b: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null };
      })
      .sort((a, b) => (a.b == null && b.b == null ? a.i - b.i : a.b == null ? 1 : b.b == null ? -1 : a.b - b.b || a.i - b.i))
      .map((x) => x.n);
  }
  const order = dir === "BT" || dir === "RL" ? layers.slice().reverse() : layers;
  const local = new Map();
  if (dir === "TB" || dir === "BT") {
    const rows = order.map((arr) => ({
      arr,
      w: arr.reduce((s, n) => s + n.w, 0) + gapX * Math.max(0, arr.length - 1),
      h: arr.reduce((m, n) => Math.max(m, n.h), 0),
    }));
    const maxW = rows.reduce((m, r) => Math.max(m, r.w), 0);
    let y = 0;
    for (const row of rows) {
      let x = (maxW - row.w) / 2;
      for (const n of row.arr) {
        local.set(n.id, { x, y: y + (row.h - n.h) / 2 });
        x += n.w + gapX;
      }
      y += row.h + gapY;
    }
  } else {
    const cols = order.map((arr) => ({
      arr,
      h: arr.reduce((s, n) => s + n.h, 0) + gapY * Math.max(0, arr.length - 1),
      w: arr.reduce((m, n) => Math.max(m, n.w), 0),
    }));
    const maxH = cols.reduce((m, c) => Math.max(m, c.h), 0);
    let x = 0;
    for (const col of cols) {
      let y = (maxH - col.h) / 2;
      for (const n of col.arr) {
        local.set(n.id, { x: x + (col.w - n.w) / 2, y });
        y += n.h + gapY;
      }
      x += col.w + gapX;
    }
  }
  let omx = Infinity, omy = Infinity, nmx = Infinity, nmy = Infinity;
  for (const n of list) {
    omx = Math.min(omx, n.x);
    omy = Math.min(omy, n.y);
    const p = local.get(n.id);
    nmx = Math.min(nmx, p.x);
    nmy = Math.min(nmy, p.y);
  }
  for (const n of list) {
    const p = local.get(n.id);
    result.set(n.id, { x: Math.round(p.x + omx - nmx), y: Math.round(p.y + omy - nmy) });
  }
  return result;
}

function buildDrawDoc(baseDoc, spec, makeId) {
  if (!spec || typeof spec !== "object") throw new Error(__t("draw 需要一个对象参数"));
  if (spec.nodes != null && !Array.isArray(spec.nodes)) throw new Error(__t("nodes 必须是数组"));
  if (spec.edges != null && !Array.isArray(spec.edges)) throw new Error(__t("edges 必须是数组"));
  const mode = spec.mode === "replace" ? "replace" : "append";
  const doc =
    mode === "replace"
      ? emptyDoc()
      : {
          format: FORMAT,
          version: 1,
          nodes: clone((baseDoc && baseDoc.nodes) || []),
          edges: clone((baseDoc && baseDoc.edges) || []),
        };
  const nodeIds = new Set(doc.nodes.map((n) => n.id));
  const pick = (val, set, label, field) => {
    if (val == null) return undefined;
    if (!set.has(val)) throw new Error(__t(`${label} 的 ${field} 无效：${val}，可选：${[...set].join("/")}`, `Invalid ${field} for ${label}: ${val}. Available: ${[...set].join("/")}`));
    return val;
  };
  let missingPos = false;
  for (const raw of spec.nodes || []) {
    if (!raw || typeof raw !== "object") throw new Error(__t("nodes 中的每一项都必须是对象"));
    let id = typeof raw.id === "string" ? raw.id.trim() : "";
    if (!id) {
      do {
        id = makeId("n");
      } while (nodeIds.has(id));
    } else if (nodeIds.has(id)) {
      throw new Error(__t(`节点 id 已存在或重复：${id}`, `Duplicate node id: ${id}`));
    }
    nodeIds.add(id);
    const noteCard = raw.type === "note" || (raw.type == null && typeof raw.file === "string");
    const isFrame = !noteCard && (raw.type === "frame" || raw.shape === "frame");
    let shape = isFrame ? "frame" : "note";
    if (!noteCard && !isFrame) {
      const key = raw.shape == null ? "rect" : String(raw.shape).trim();
      shape = SHAPE_ALIAS[key] || SHAPE_ALIAS[key.toLowerCase()];
      if (!shape) {
        throw new Error(__t(`节点 ${id} 的 shape 无效：${raw.shape}，可选：rect/pill/diamond/text/note 及其他形状`, `Invalid shape for node ${id}: ${raw.shape}. Available: rect/pill/diamond/text/note and other shapes`));
      }
    }
    const def = noteCard
      ? { w: 280, h: 220 }
      : isFrame
        ? DEFAULT_SIZES.frame
        : DEFAULT_SIZES[shape] || DEFAULT_SIZES.rect;
    const hasX = Number.isFinite(raw.x);
    const hasY = Number.isFinite(raw.y);
    if (!hasX || !hasY) missingPos = true;
    const rawText = raw.text != null ? raw.text : raw.label;
    const node = {
      id,
      type: noteCard ? "note" : isFrame ? "frame" : "shape",
      x: hasX ? Math.round(raw.x) : 0,
      y: hasY ? Math.round(raw.y) : 0,
      w: Number.isFinite(raw.w) ? Math.max(24, Math.round(raw.w)) : def.w,
      h: Number.isFinite(raw.h) ? Math.max(24, Math.round(raw.h)) : def.h,
      color: pick(raw.color, COLOR_IDS, __t(`节点 ${id}`, `node ${id}`), "color") || "default",
      text: rawText != null ? String(rawText) : isFrame ? __t("分区") : "",
      shape,
    };
    if (noteCard) node.file = typeof raw.file === "string" ? raw.file : "";
    for (const [field, set] of [
      ["fill", FILL_IDS],
      ["stroke", BORDER_COLOR_IDS],
      ["strokeStyle", BORDER_STYLE_IDS],
    ]) {
      const v = pick(raw[field], set, __t(`节点 ${id}`, `node ${id}`), field);
      if (v !== undefined) node[field] = v;
    }
    if (!noteCard && !isFrame) {
      for (const [field, set] of [
        ["textColor", TEXT_COLOR_IDS],
        ["textBg", TEXT_BG_IDS],
      ]) {
        const v = pick(raw[field], set, __t(`节点 ${id}`, `node ${id}`), field);
        if (v !== undefined) node[field] = v;
      }
      if (isSwimlaneShape(node.shape)) {
        const laneTitles = Array.isArray(raw.laneTitles) ? raw.laneTitles : null;
        const defCount = defaultLaneCount(node.shape);
        const inferred = laneTitles && laneTitles.length > defCount ? laneTitles.length : defCount;
        const count = raw.lanes != null && Number.isFinite(Number(raw.lanes)) ? Number(raw.lanes) : inferred;
        node.lanes = clampLaneCount(count);
        if (laneTitles) {
          node.laneTitles = Array.from({ length: node.lanes }, (_, i) =>
            typeof laneTitles[i] === "string" ? laneTitles[i] : ""
          );
          syncSwimlaneText(node);
        }
      }
    }
    if (node.type === "shape" && node.shape === "text") {
      if (node.fill === undefined) node.fill = "none";
      if (node.strokeStyle === undefined) node.strokeStyle = "none";
    }
    doc.nodes.push(node);
  }
  const edgeIds = new Set(doc.edges.map((e) => e.id));
  for (const raw of spec.edges || []) {
    if (!raw || typeof raw !== "object") throw new Error(__t("edges 中的每一项都必须是对象"));
    let id = typeof raw.id === "string" ? raw.id.trim() : "";
    if (!id) {
      do {
        id = makeId("e");
      } while (edgeIds.has(id));
    } else if (edgeIds.has(id)) {
      throw new Error(__t(`连线 id 已存在或重复：${id}`, `Duplicate connector id: ${id}`));
    }
    edgeIds.add(id);
    const kindKey = raw.kind == null ? "curve" : String(raw.kind).trim();
    const kind = EDGE_KIND_ALIAS[kindKey] || EDGE_KIND_ALIAS[kindKey.toLowerCase()];
    if (!kind) throw new Error(__t(`连线 ${id} 的 kind 无效：${raw.kind}，可选：straight/elbow/curve/line`, `Invalid kind for connector ${id}: ${raw.kind}. Available: straight/elbow/curve/line`));
    const arrow = raw.arrow == null ? (kind === "line" ? "none" : "end") : raw.arrow;
    if (!ARROWS.has(arrow)) throw new Error(__t(`连线 ${id} 的 arrow 无效：${raw.arrow}，可选：none/end/both`, `Invalid arrow for connector ${id}: ${raw.arrow}. Available: none/end/both`));
    const label = raw.label == null ? "" : String(raw.label);
    if (kind === "line") {
      if (![raw.x1, raw.y1, raw.x2, raw.y2].every(Number.isFinite)) {
        throw new Error(__t(`直线 ${id} 需要数值坐标 x1/y1/x2/y2`, `Line ${id} needs numeric x1/y1/x2/y2 coordinates`));
      }
      const edge = {
        id,
        kind: "line",
        arrow,
        label,
        x1: Math.round(raw.x1),
        y1: Math.round(raw.y1),
        x2: Math.round(raw.x2),
        y2: Math.round(raw.y2),
      };
      const color = pick(raw.color, BORDER_COLOR_IDS, __t(`连线 ${id}`, `connector ${id}`), "color");
      if (color !== undefined) edge.color = color;
      const strokeStyle = pick(raw.strokeStyle, EDGE_STYLES, __t(`连线 ${id}`, `connector ${id}`), "strokeStyle");
      if (strokeStyle !== undefined) edge.strokeStyle = strokeStyle;
      doc.edges.push(edge);
      continue;
    }
    if (!nodeIds.has(raw.from) || !nodeIds.has(raw.to)) {
      throw new Error(__t(`连线 ${id} 的 from/to 需要引用已存在的节点 id`, `Connector ${id}: from/to must reference existing node ids`));
    }
    if (raw.from === raw.to) throw new Error(__t(`连线 ${id} 的起点和终点不能相同`, `Connector ${id} cannot start and end at the same node`));
    const edge = { id, from: raw.from, to: raw.to, kind, arrow, label };
    if (raw.fromSide != null) {
      if (!SIDES.includes(raw.fromSide)) throw new Error(__t(`连线 ${id} 的 fromSide 无效：${raw.fromSide}`, `Invalid fromSide for connector ${id}: ${raw.fromSide}`));
      edge.fromSide = raw.fromSide;
    }
    if (raw.toSide != null) {
      if (!SIDES.includes(raw.toSide)) throw new Error(__t(`连线 ${id} 的 toSide 无效：${raw.toSide}`, `Invalid toSide for connector ${id}: ${raw.toSide}`));
      edge.toSide = raw.toSide;
    }
    if (kind === "elbow" && Array.isArray(raw.route)) {
      const route = raw.route.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
      if (route.length) edge.route = route.slice(0, 24).map((p) => ({ x: p.x, y: p.y }));
    }
    const color = pick(raw.color, BORDER_COLOR_IDS, __t(`连线 ${id}`, `connector ${id}`), "color");
    if (color !== undefined) edge.color = color;
    const strokeStyle = pick(raw.strokeStyle, EDGE_STYLES, __t(`连线 ${id}`, `connector ${id}`), "strokeStyle");
    if (strokeStyle !== undefined) edge.strokeStyle = strokeStyle;
    doc.edges.push(edge);
  }
  if (spec.layout === false && missingPos) throw new Error(__t("layout:false 时每个节点都需要提供 x 和 y"));
  const direction = layoutDir(spec.direction);
  const doLayout =
    spec.layout === false ? false : spec.layout === true || spec.direction != null || missingPos;
  if (doLayout) {
    const positions = layoutPositions(doc.nodes, doc.edges, {
      direction,
      gapX: spec.gapX,
      gapY: spec.gapY,
    });
    for (const n of doc.nodes) {
      const p = positions.get(n.id);
      if (p) {
        n.x = p.x;
        n.y = p.y;
      }
    }
    for (const e of doc.edges) {
      if (e.kind !== "line") {
        delete e.fromSide;
        delete e.toSide;
        delete e.route;
      }
    }
  }
  return { doc, mode, layoutApplied: doLayout, direction: doLayout ? direction : null };
}

function checkDoc(doc) {
  const issues = [];
  const nodes = Array.isArray(doc && doc.nodes) ? doc.nodes : [];
  const edges = Array.isArray(doc && doc.edges) ? doc.edges : [];
  const ids = new Set();
  for (const n of nodes) {
    if (!n || !n.id) continue;
    if (ids.has(n.id)) issues.push({ type: "duplicate-id", id: n.id });
    ids.add(n.id);
    if (![n.x, n.y, n.w, n.h].every(Number.isFinite)) {
      issues.push({ type: "invalid-geometry", id: n.id });
    }
  }
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i];
      const b = nodes[j];
      if (!a || !b || !a.id || !b.id) continue;
      if (a.type === "frame" || b.type === "frame") continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 2 && oy > 2) {
        issues.push({ type: "overlap", a: a.id, b: b.id, area: Math.round(ox * oy) });
      }
    }
  }
  const pairs = new Map();
  for (const e of edges) {
    if (!e || !e.id) continue;
    if (e.kind === "line") {
      if (![e.x1, e.y1, e.x2, e.y2].every(Number.isFinite)) {
        issues.push({ type: "invalid-line", id: e.id });
      }
      continue;
    }
    if (!ids.has(e.from) || !ids.has(e.to)) {
      issues.push({ type: "dangling-edge", id: e.id, from: e.from, to: e.to });
      continue;
    }
    if (e.from === e.to) issues.push({ type: "self-loop", id: e.id });
    const key = `${e.from}->${e.to}`;
    if (!pairs.has(key)) pairs.set(key, []);
    pairs.get(key).push(e.id);
  }
  for (const [key, list] of pairs) {
    if (list.length > 1) issues.push({ type: "duplicate-edge", edge: key, ids: list });
  }
  return issues;
}

/* ---------------- Mermaid (flowchart / stateDiagram) ---------------- */

function mermaidDirection(raw) {
  const d = String(raw || "").trim().toUpperCase();
  if (d === "BT" || d === "B") return "BT";
  if (d === "LR" || d === "L") return "LR";
  if (d === "RL" || d === "R") return "RL";
  return "TB";
}

function mermaidCleanLabel(raw) {
  let s = String(raw == null ? "" : raw).trim();
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    s = s.slice(1, -1);
  }
  s = s.replace(/\\"/g, '"');
  // Mermaid 实体：toMermaid 导出时用来避开语法字符，导入时还原
  s = s.replace(/#quot;/gi, '"').replace(/#124;/gi, "|").replace(/#amp;/gi, "&");
  s = s.replace(/<br\s*\/?>/gi, "\n");
  s = s.replace(/<\/?[a-z][^>]*>/gi, "");
  return s.trim();
}

function splitMermaidStatements(line) {
  const out = [];
  let cur = "";
  let depth = 0;
  let quote = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      cur += ch;
      if (ch === quote && line[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if ("[({".includes(ch)) depth += 1;
    else if ("])}".includes(ch)) depth = Math.max(0, depth - 1);
    if (ch === ";" && depth === 0) {
      if (cur.trim()) out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

function mermaidParseNodeRef(s, pos, register) {
  let p = pos;
  while (p < s.length && /\s/.test(s[p])) p += 1;
  const m = /^[A-Za-z0-9_\u4e00-\u9fff]+/.exec(s.slice(p));
  if (!m) return null;
  const id = m[0];
  p += id.length;
  while (p < s.length && /\s/.test(s[p])) p += 1;
  let shape = null;
  let label = null;
  const findClose = (start, close) => {
    let q = null;
    for (let i = start; i < s.length; i += 1) {
      const ch = s[i];
      if (q) {
        if (ch === q && s[i - 1] !== "\\") q = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        q = ch;
        continue;
      }
      if (s.startsWith(close, i)) return i;
    }
    return -1;
  };
  if (s.startsWith("[/", p) || s.startsWith("[\\", p)) {
    const open = s.slice(p, p + 2);
    const cs = s.indexOf("/]", p + 2);
    const cb = s.indexOf("\\]", p + 2);
    let ci = -1;
    let close = "";
    if (cs >= 0 && (cb < 0 || cs < cb)) {
      ci = cs;
      close = "/]";
    } else if (cb >= 0) {
      ci = cb;
      close = "\\]";
    }
    if (ci >= 0) {
      shape = (open === "[/" && close === "/]") || (open === "[\\" && close === "\\]") ? "parallelogram" : "trapezoid";
      label = mermaidCleanLabel(s.slice(p + 2, ci));
      p = ci + 2;
    }
  } else if (s[p] === ">") {
    const ci = findClose(p + 1, "]");
    if (ci >= 0) {
      shape = "arrow";
      label = mermaidCleanLabel(s.slice(p + 1, ci));
      p = ci + 1;
    }
  }
  if (!shape) {
    const delims = [
      ["(((", ")))", "pill"],
      ["((", "))", "pill"],
      ["([", "])", "pill"],
      ["[(", ")]", "cylinder"],
      ["[[", "]]", "rect"],
      ["{{", "}}", "hexagon"],
      ["[", "]", "rect"],
      ["(", ")", "pill"],
      ["{", "}", "diamond"],
    ];
    for (const [open, close, sh] of delims) {
      if (!s.startsWith(open, p)) continue;
      const ci = findClose(p + open.length, close);
      if (ci < 0) continue;
      shape = sh;
      label = mermaidCleanLabel(s.slice(p + open.length, ci));
      p = ci + close.length;
      break;
    }
  }
  register(id, label, shape);
  return { id, pos: p };
}

function mermaidParseLink(s, pos) {
  let p = pos;
  while (p < s.length && /\s/.test(s[p])) p += 1;
  const rest = s.slice(p);
  let arrow = null;
  let style = "solid";
  let label = "";
  const patterns = [
    [/^<-->/, "both", "solid"],
    [/^<==>/, "both", "solid"],
    [/^<-\.->/, "both", "dashed"],
    [/^-->/, "end", "solid"],
    [/^---/, "none", "solid"],
    [/^--o/, "end", "solid"],
    [/^--x/, "end", "solid"],
    [/^==>/, "end", "solid"],
    [/^===/, "none", "solid"],
    [/^-\.->/, "end", "dashed"],
    [/^-\.-/, "none", "dashed"],
  ];
  for (const [re, ar, st] of patterns) {
    const m = re.exec(rest);
    if (m) {
      arrow = ar;
      style = st;
      p += m[0].length;
      break;
    }
  }
  if (!arrow) {
    let m = /^--\s*(.+?)\s*(-->|---|--o|--x)/.exec(rest);
    if (m) {
      label = mermaidCleanLabel(m[1]);
      style = "solid";
      arrow = m[2] === "---" ? "none" : "end";
      p += m[0].length;
    } else if ((m = /^-\.\s*(.+?)\s*(\.->|\.-)/.exec(rest))) {
      label = mermaidCleanLabel(m[1]);
      style = "dashed";
      arrow = m[2] === ".-" ? "none" : "end";
      p += m[0].length;
    } else if ((m = /^==\s*(.+?)\s*(==>|===)/.exec(rest))) {
      label = mermaidCleanLabel(m[1]);
      style = "solid";
      arrow = m[2] === "===" ? "none" : "end";
      p += m[0].length;
    } else {
      return null;
    }
  }
  while (p < s.length && /\s/.test(s[p])) p += 1;
  if (s[p] === "|") {
    const end = s.indexOf("|", p + 1);
    if (end > p) {
      label = mermaidCleanLabel(s.slice(p + 1, end));
      p = end + 1;
    }
  }
  return { arrow, style, label, pos: p };
}

function parseMermaidFlow(lines, initialDirection) {
  const nodes = new Map();
  const edges = [];
  const frames = [];
  const stack = [];
  let direction = initialDirection || "TB";
  const register = (id, label, shape) => {
    let n = nodes.get(id);
    if (!n) {
      const text = label != null && label !== "" ? label : id;
      n = { id, text, shape: shape || "rect" };
      nodes.set(id, n);
    } else {
      if (label != null && label !== "") n.text = label;
      if (shape) n.shape = shape;
    }
    for (const f of stack) f.members.add(id);
  };
  for (const rawLine of lines) {
    for (const rawStmt of splitMermaidStatements(rawLine)) {
      const stmt = rawStmt.trim();
      if (!stmt) continue;
      if (/^subgraph\b/i.test(stmt)) {
        let title = stmt.replace(/^subgraph\b/i, "").trim();
        const mb = /\[(.+)\]\s*$/.exec(title);
        if (mb) title = mb[1];
        title = mermaidCleanLabel(title) || __t("分区");
        stack.push({ title, members: new Set() });
        continue;
      }
      if (/^end\b/i.test(stmt)) {
        const f = stack.pop();
        if (f && f.members.size) frames.push({ title: f.title, members: [...f.members] });
        continue;
      }
      if (/^direction\s+/i.test(stmt)) {
        if (!stack.length) direction = mermaidDirection(stmt.replace(/^direction\s+/i, ""));
        continue;
      }
      if (/^(style|classDef|class|linkStyle|click|accTitle|accDescr|title)\b/i.test(stmt)) continue;
      const first = mermaidParseNodeRef(stmt, 0, register);
      if (!first) throw new Error(__t(`无法解析 Mermaid 语句：${stmt}`, `Cannot parse Mermaid statement: ${stmt}`));
      let prev = first.id;
      let p = first.pos;
      let guard = 0;
      while (guard < 200) {
        guard += 1;
        while (p < stmt.length && /\s/.test(stmt[p])) p += 1;
        if (p >= stmt.length) break;
        const link = mermaidParseLink(stmt, p);
        if (!link) throw new Error(__t(`无法解析 Mermaid 连线：${stmt}`, `Cannot parse Mermaid connector: ${stmt}`));
        p = link.pos;
        const nxt = mermaidParseNodeRef(stmt, p, register);
        if (!nxt) throw new Error(__t(`Mermaid 连线缺少终点：${stmt}`, `Mermaid connector is missing an endpoint: ${stmt}`));
        p = nxt.pos;
        const edge = { from: prev, to: nxt.id, kind: "elbow", arrow: link.arrow, label: link.label || "" };
        if (link.style === "dashed") edge.strokeStyle = "dashed";
        edges.push(edge);
        prev = nxt.id;
      }
    }
  }
  return { direction, nodes: [...nodes.values()], edges, frames };
}

function parseMermaidState(lines) {
  const nodes = new Map();
  const edges = [];
  const labels = new Map();
  let direction = "TB";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const sm = /^state\s+"([^"]+)"\s+as\s+([A-Za-z0-9_]+)/.exec(line);
    if (sm) labels.set(sm[2], sm[1]);
    if (/^direction\s+/i.test(line)) direction = mermaidDirection(line.replace(/^direction\s+/i, ""));
    if (!line.includes("-->")) {
      const dm = /^([A-Za-z0-9_]+)\s*:\s*(.+)$/.exec(line);
      if (dm) labels.set(dm[1], dm[2].trim());
    }
  }
  const stateId = (name) => "st_" + name.replace(/[^\w\u4e00-\u9fff]/g, "_");
  const ensureState = (name) => {
    const id = stateId(name);
    if (!nodes.has(id)) {
      nodes.set(id, { id, text: labels.get(name) || name, shape: "rect" });
    }
    return id;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (
      /^(state|note|direction|classDef|class|click)\b/i.test(line) ||
      line === "}" ||
      line === "{"
    ) {
      continue;
    }
    const ai = line.indexOf("-->");
    if (ai < 0) continue;
    const left = line.slice(0, ai).trim();
    let right = line.slice(ai + 3).trim();
    let label = "";
    const ci = right.indexOf(":");
    if (ci >= 0) {
      label = right.slice(ci + 1).trim();
      right = right.slice(0, ci).trim();
    }
    if (!left || !right) continue;
    let fromId;
    let toId;
    if (left === "[*]") {
      if (!nodes.has("__start")) nodes.set("__start", { id: "__start", text: __t("开始"), shape: "pill" });
      fromId = "__start";
    } else {
      fromId = ensureState(left.replace(/^"|"$/g, ""));
    }
    if (right === "[*]") {
      if (!nodes.has("__end")) nodes.set("__end", { id: "__end", text: __t("结束"), shape: "pill" });
      toId = "__end";
    } else {
      toId = ensureState(right.replace(/^"|"$/g, ""));
    }
    edges.push({ from: fromId, to: toId, kind: "elbow", arrow: "end", label });
  }
  return { direction, nodes: [...nodes.values()], edges, frames: [] };
}

/* 画板 → Mermaid flowchart 文本。分区（按节点中心是否落在分区内）转成 subgraph；
   独立直线（kind=line）没有两端节点，无法表达，跳过。 */
function toMermaid(doc) {
  const nodes = (doc && Array.isArray(doc.nodes) ? doc.nodes : []).filter((n) => n && n.id);
  const edges = (doc && Array.isArray(doc.edges) ? doc.edges : []).filter((e) => e && e.id && e.kind !== "line");
  const idOf = new Map();
  nodes.forEach((n, i) => idOf.set(n.id, "n" + (i + 1)));
  const esc = (s) =>
    String(s == null ? "" : s)
      .replace(/\r?\n/g, "<br/>")
      .replace(/"/g, "#quot;")
      .replace(/\|/g, "#124;");
  const lineOf = (n) => {
    const id = idOf.get(n.id);
    const label = n.type === "note" && n.file ? n.file.split("/").pop().replace(/\.md$/i, "") : n.text;
    const text = JSON.stringify(esc(label || id));
    if (n.type === "shape" && n.shape === "diamond") return `${id}{${text}}`;
    if (n.type === "shape" && n.shape === "pill") return `${id}([${text}])`;
    return `${id}[${text}]`;
  };
  const frames = nodes.filter((n) => n.type === "frame");
  const owner = new Map();
  for (const n of nodes) {
    if (n.type === "frame") continue;
    const cx = n.x + n.w / 2;
    const cy = n.y + n.h / 2;
    let best = null;
    for (const f of frames) {
      if (cx >= f.x && cx <= f.x + f.w && cy >= f.y && cy <= f.y + f.h) {
        if (!best || f.w * f.h < best.w * best.h) best = f;
      }
    }
    if (best) owner.set(n.id, best.id);
  }
  const out = ["flowchart TB"];
  const loose = nodes.filter((n) => n.type !== "frame" && !owner.has(n.id));
  for (const n of loose) out.push("  " + lineOf(n));
  frames.forEach((f, i) => {
    out.push(`  subgraph s${i + 1}[${JSON.stringify(esc(f.text || __t("分区")))}]`);
    for (const n of nodes) if (owner.get(n.id) === f.id) out.push("    " + lineOf(n));
    out.push("  end");
  });
  for (const e of edges) {
    if (!idOf.has(e.from) || !idOf.has(e.to)) continue;
    const dashed = e.strokeStyle === "dashed";
    const arrow = e.arrow === "both" ? (dashed ? "<-.->" : "<-->") : e.arrow === "none" ? (dashed ? "-.-" : "---") : dashed ? "-.->" : "-->";
    const label = e.label ? `|${esc(e.label)}|` : "";
    out.push(`  ${idOf.get(e.from)} ${arrow}${label} ${idOf.get(e.to)}`);
  }
  return out.join("\n");
}

function parseMermaid(text) {
  const raw = String(text == null ? "" : text).replace(/\r\n?/g, "\n");
  const lines = [];
  for (const line of raw.split("\n")) {
    const cleaned = line.replace(/%%.*$/, "").trim();
    if (cleaned) lines.push(cleaned);
  }
  if (!lines.length) throw new Error(__t("Mermaid 内容为空"));
  const head = lines[0];
  if (/^(flowchart|graph)\b/i.test(head)) {
    const dm = /^(?:flowchart|graph)\s+([A-Za-z]+)/i.exec(head);
    return parseMermaidFlow(lines.slice(1), dm ? mermaidDirection(dm[1]) : "TB");
  }
  if (/^stateDiagram(?:-v2)?\b/.test(head)) {
    return parseMermaidState(lines.slice(1));
  }
  throw new Error(__t("目前只支持 flowchart / graph / stateDiagram；例如：flowchart TD"));
}

const LAYER_ACTIONS = [
  ["front", "置于顶层", "chevrons-up"],
  ["forward", "上移一层", "arrow-up"],
  ["backward", "下移一层", "arrow-down"],
  ["back", "置于底层", "chevrons-down"],
];

function reorderByLayer(list, selectedIds, op) {
  const sel = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || []);
  if (!Array.isArray(list) || !list.length || !sel.size) return null;
  let next;
  if (op === "front" || op === "back") {
    const picked = list.filter((x) => sel.has(x.id));
    if (!picked.length) return null;
    const rest = list.filter((x) => !sel.has(x.id));
    next = op === "front" ? rest.concat(picked) : picked.concat(rest);
  } else if (op === "forward" || op === "backward") {
    next = list.slice();
    if (op === "forward") {
      for (let i = next.length - 2; i >= 0; i -= 1) {
        if (sel.has(next[i].id) && !sel.has(next[i + 1].id)) {
          const tmp = next[i];
          next[i] = next[i + 1];
          next[i + 1] = tmp;
        }
      }
    } else {
      for (let i = 1; i < next.length; i += 1) {
        if (sel.has(next[i].id) && !sel.has(next[i - 1].id)) {
          const tmp = next[i];
          next[i] = next[i - 1];
          next[i - 1] = tmp;
        }
      }
    }
  } else {
    return null;
  }
  return next.length === list.length && next.every((x, i) => x === list[i]) ? null : next;
}

let LAST_BOARD_CLIPBOARD = null;

function clipboardWriteText(text) {
  try {
    const { clipboard } = require("electron");
    if (clipboard && typeof clipboard.writeText === "function") {
      clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return true;
    }
  } catch {}
  return false;
}

function clipboardReadText() {
  try {
    const { clipboard } = require("electron");
    if (clipboard && typeof clipboard.readText === "function") return clipboard.readText();
  } catch {}
  return null;
}

/* ---------------- view ---------------- */

class LightBoardView extends FileView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.navigation = true;

    this.doc = emptyDoc();
    this.tool = "select";
    this.selectedNodes = new Set();
    this.selectedEdgeId = null;

    this.tx = 0;
    this.ty = 0;
    this.scale = 1;

    this.nodeEls = new Map();
    this.edgeEls = new Map();
    this.interaction = null;
    this.editing = null;
    this.editingLabel = null;
    this.editingLane = null;
    this.activeLane = null;
    this.connectSource = null;
    this.snapEl = null;
    this.connectGroup = null;
    this.connectTrigger = null;
    this.connectMenu = null;
    this.connectMenuOpen = false;
    this.moreGroup = null;
    this.moreBtn = null;
    this.moreMenu = null;
    this.moreMenuOpen = false;
    this.moreGridBtn = null;
    this.toolDragEndAt = 0;
    this.shapeDragCleanup = null;
    this.noteColor = "default";
    this.noteGroup = null;
    this.noteTrigger = null;
    this.noteMenu = null;
    this.noteStyleBtns = {};
    this.nodeToolbarEl = null;
    this.nodeToolbarNodeId = null;
    this.nodeToolbarMultiKey = null;
    this.nodeToolbarKey = null;
    this.nodePopoverOpen = false;
    this.pointerWorld = null;
    this.shapePickCurrent = "rect";
    this.ntShapeBtn = null;
    this.ntGroupItems = [];
    this.edgeToolbarEl = null;
    this.edgeToolbarEdgeId = null;
    this.edgePopoverOpen = false;
    this.etKindItem = null;
    this.etKindSep = null;
    this.etArrowBtn = null;
    this.previewEl = null;
    this.hoverSuggestion = null;
    this.suggestGhostEl = null;
    this.suggestLineEl = null;
    this.suggestAnchorEl = null;
    this.ghostEl = null;
    this.marqueeEl = null;
    this.marqueeAutoHandle = null;
    this.guidesSvg = null;
    this.edgeHandlesSvg = null;
    this.shapeMenuHideTimer = null;
    this.alignGuides = [];

    this.undoStack = [];
    this.redoStack = [];
    this.lastNudgeAt = 0;
    this.spaceDown = false;
    this.frameHandle = null;

    this.loadedOnce = false;
    this.loadError = null;
    this.dirty = false;
    this.lastSavedText = "";
    this.writing = false;
    this.saveTimer = null;
    this.saveChain = Promise.resolve();
    this.loadSeq = 0;
    this.renderSeq = 0;
    this.keydownBound = false;

    // 画板内查找 / 聚焦选中：dimState 存需要保持清晰的节点与连线，其余元素变暗
    this.findEl = null;
    this.findInput = null;
    this.findCountEl = null;
    this.findOpen = false;
    this.findQuery = "";
    this.findIndex = -1;
    this.dimState = null;
  }

  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return this.file ? this.file.basename : __t("画板");
  }
  getIcon() {
    return "light-board-icon";
  }
  canAcceptExtension(ext) {
    return isBoardExt(ext);
  }

  /* ---------- lifecycle ---------- */

  async onClose() {
    this.syncFindScope(false);
    this.findScopeHook = false;
    this.commitTextEdit();
    this.commitLabelEdit();
    this.commitLaneEdit();
    await this.flushSave();
    this.clearSaveTimer();
    this.stopMarqueeAutoScroll();
    this.cancelShapeToolDrag();
    if (this.frameHandle != null) {
      window.cancelAnimationFrame(this.frameHandle);
      this.frameHandle = null;
    }
  }

  async onUnloadFile() {
    this.commitTextEdit();
    this.commitLabelEdit();
    this.commitLaneEdit();
    await this.flushSave();
    this.clearSaveTimer();
    this.loadSeq += 1;
    this.loadedOnce = false;
    this.cancelShapeToolDrag();
    this.cancelInteraction();
    this.editing = null;
    this.editingLabel = null;
    this.editingLane = null;
    this.activeLane = null;
    this.nodeEls.clear();
    this.edgeEls.clear();
  }

  async onLoadFile(file) {
    this.loadSeq += 1;
    const seq = this.loadSeq;
    this.clearSaveTimer();
    if (this.frameHandle != null) {
      window.cancelAnimationFrame(this.frameHandle);
      this.frameHandle = null;
    }
    this.cancelInteraction();
    this.editing = null;
    this.editingLabel = null;
    this.editingLane = null;
    this.activeLane = null;
    this.doc = emptyDoc();
    this.tool = "select";
    this.selectedNodes = new Set();
    this.selectedEdgeId = null;
    this.nodeToolbarNodeId = null;
    this.nodeToolbarMultiKey = null;
    this.nodeToolbarKey = null;
    this.undoStack = [];
    this.redoStack = [];
    this.tx = 0;
    this.ty = 0;
    this.scale = 1;
    this.nodeEls.clear();
    this.edgeEls.clear();
    this.loadedOnce = false;
    this.loadError = null;
    this.dirty = false;
    this.writing = false;
    this.lastSavedText = "";

    this.buildShell();
    this.bindFindScope();

    let text = "";
    try {
      text = await this.app.vault.read(file);
    } catch (err) {
      if (seq !== this.loadSeq) return;
      this.showLoadError(__t(`读取文件失败：${msg(err)}`, `Failed to read file: ${msg(err)}`));
      return;
    }
    if (seq !== this.loadSeq) return;
    this.lastSavedText = text;
    let parsed;
    try {
      parsed = parseDoc(text);
    } catch (err) {
      this.showLoadError(__t(`文件解析失败：${msg(err)}（文件内容未被改动）`, `Failed to parse file: ${msg(err)} (the file was not changed)`));
      return;
    }
    this.doc = parsed;
    this.loadedOnce = true;
    this.renderAll();
    window.setTimeout(() => {
      if (seq !== this.loadSeq || !this.areaEl) return;
      if (this.doc.nodes.length > 0) {
        this.fitView();
      } else {
        this.tx = 0;
        this.ty = 0;
        this.scale = 1;
        this.applyTransformNow();
      }
      this.areaEl.focus();
    }, 0);
  }

  showLoadError(text) {
    this.loadError = text;
    if (this.hintEl) {
      this.hintEl.setText(text);
      this.hintEl.addClass("is-error");
    }
    if (this.toolbarEl) this.toolbarEl.style.display = "none";
    if (this.areaEl) this.areaEl.style.display = "none";
  }

  /* ---------- shell ---------- */

  bindGlobalListenersOnce() {
    if (this.keydownBound) return;
    this.keydownBound = true;
    this.contentEl.addEventListener(
      "keydown",
      (e) => this.onKeyDown(e),
      true
    );
    this.contentEl.addEventListener(
      "keyup",
      (e) => this.onKeyUp(e),
      true
    );
    // Obsidian 桌面端会先拦下 Cmd/Ctrl+D，画布内需在 window 捕获阶段抢先处理「创建副本」
    this.registerDomEvent(
      window,
      "keydown",
      (e) => {
        const mod = e.metaKey || e.ctrlKey;
        if (!mod || e.shiftKey || e.altKey || e.key.toLowerCase() !== "d") return;
        const active = document.activeElement;
        if (!active || !this.contentEl.contains(active)) return;
        if (this.editing || this.editingLabel || this.editingLane) return;
        if (active.closest && active.closest("input, textarea, select, [contenteditable='true']")) return;
        e.preventDefault();
        e.stopPropagation();
        this.duplicateSelection();
      },
      true
    );
    this.registerDomEvent(window, "blur", () => {
      this.spaceDown = false;
      this.areaEl?.removeClass("is-space-pan");
      this.clearHoverSuggestion?.();
      this.closeNodePopovers?.();
      this.closeEdgePopovers?.();
      this.closeConnectMenu?.();
      this.closeMoreMenu?.();
      this.shapePickGroup?.classList.remove("is-open");
      if (this.interaction && this.interaction.kind === "marquee") this.finishMarquee();
    });
    const endMarqueePointer = (e) => {
      const it = this.interaction;
      if (!it || it.kind !== "marquee") return;
      if (it.pointerId != null && e.pointerId != null && e.pointerId !== it.pointerId) return;
      this.finishMarquee();
    };
    this.registerDomEvent(window, "pointerup", endMarqueePointer, true);
    this.registerDomEvent(window, "pointercancel", endMarqueePointer, true);
    this.registerDomEvent(document, "pointerdown", (e) => {
      if (this.shapePickGroup?.classList.contains("is-open") && !this.shapePickGroup.contains(e.target)) {
        this.shapePickGroup.classList.remove("is-open");
      }
      if (this.nodePopoverOpen && this.nodeToolbarEl && !this.nodeToolbarEl.contains(e.target)) {
        this.closeNodePopovers();
      }
      if (this.edgePopoverOpen && this.edgeToolbarEl && !this.edgeToolbarEl.contains(e.target)) {
        this.closeEdgePopovers();
      }
      if (this.moreMenuOpen && this.moreGroup && !this.moreGroup.contains(e.target)) {
        this.closeMoreMenu();
      }
      if (this.connectMenuOpen && this.connectGroup && !this.connectGroup.contains(e.target)) {
        this.closeConnectMenu();
      }
    });
  }

  buildShell() {
    this.contentEl.empty();
    this.contentEl.addClass("light-board-root");
    this.bindGlobalListenersOnce();

    const makeBar = (cls) => this.contentEl.createDiv({ cls: "lb-toolbar " + cls });
    const iconButton = (parent, icon, title, cls) => {
      const btn = parent.createEl("button", {
        cls: "lb-tbtn" + (cls ? " " + cls : ""),
        attr: { type: "button", "aria-label": title, title },
      });
      btn.appendChild(this.makeIcon(icon));
      return btn;
    };

    // 左侧竖排：形状（单一入口悬浮展开） + 分区 + 便签 + 连线 + 笔记卡片
    this.toolsEl = makeBar("lb-tools");
    this.toolBtns = {};
    const addTool = (tool) => {
      const btn = iconButton(this.toolsEl, tool.id, __t(tool.label));
      btn.dataset.tool = tool.id;
      btn.addEventListener("click", () => {
        if (performance.now() - this.toolDragEndAt < 350) return;
        this.setTool(this.tool === tool.id && tool.id !== "select" ? "select" : tool.id);
      });
      if (SHAPES.has(tool.id)) this.attachShapeToolDrag(btn, tool.id);
      this.toolBtns[tool.id] = btn;
    };

    this.shapePickGroup = this.toolsEl.createDiv({ cls: "lb-connect-group lb-shape-group" });
    // 悬停展开给 220ms 离场缓冲：鼠标穿过间隙或短暂抖出时不至于瞬间闪退
    this.shapePickGroup.addEventListener("pointerenter", () => {
      if (this.shapeMenuHideTimer) {
        window.clearTimeout(this.shapeMenuHideTimer);
        this.shapeMenuHideTimer = null;
      }
      this.shapePickGroup.classList.add("is-hover");
    });
    this.shapePickGroup.addEventListener("pointerleave", () => {
      if (this.shapeMenuHideTimer) window.clearTimeout(this.shapeMenuHideTimer);
      this.shapeMenuHideTimer = window.setTimeout(() => {
        this.shapeMenuHideTimer = null;
        this.shapePickGroup?.classList.remove("is-hover");
      }, 220);
    });
    this.shapePickTrigger = iconButton(this.shapePickGroup, "shapes", __t("形状"), "lb-connect-trigger");
    this.shapePickTrigger.removeAttribute("title");
    this.shapePickTrigger.replaceChildren(this.makeShapePreview(this.shapePickCurrent));
    this.shapePickTrigger.dataset.shapeIcon = this.shapePickCurrent;
    this.shapePickTrigger.setAttribute("aria-label", __t(`形状：${SHAPE_LABELS[this.shapePickCurrent] || "形状"}`, `Shape: ${__t(SHAPE_LABELS[this.shapePickCurrent] || "形状")}`));
    this.shapePickTrigger.setAttribute("aria-haspopup", "menu");
    this.shapePickTrigger.addEventListener("click", (ev) => {
      if (performance.now() - this.toolDragEndAt < 350) return;
      ev.preventDefault();
      ev.stopPropagation();
      this.shapePickGroup.classList.toggle("is-open");
    });
    const shapeMenu = this.shapePickGroup.createDiv({
      cls: "lb-connect-menu lb-shape-menu",
      attr: { role: "menu", "aria-label": __t("选择形状") },
    });
    const shapeHead = shapeMenu.createDiv({ cls: "lb-menu-head" });
    shapeHead.createSpan({ cls: "lb-menu-title", text: __t("形状") });
    this.shapePickBtns = {};
    for (const cat of SHAPE_CATEGORIES) {
      const catShapes = cat.shapes.filter((sh) => PICKER_SHAPES.includes(sh));
      if (!catShapes.length) continue;
      const catEl = shapeMenu.createDiv({ cls: "lb-shape-cat" });
      catEl.dataset.category = cat.id;
      catEl.createSpan({ cls: "lb-shape-cat-name", text: __t(cat.name) });
      for (const sh of catShapes) {
        const label = __t(SHAPE_LABELS[sh] || sh);
        const item = shapeMenu.createEl("button", {
          cls: "lb-shape-pick",
          attr: { type: "button", role: "menuitemradio", "aria-label": label },
        });
        item.dataset.shape = sh;
        item.appendChild(this.makeShapePreview(sh));
        item.createSpan({ cls: "lb-shape-name", text: label });
        this.attachShapeToolDrag(item, sh);
        item.addEventListener("click", (ev) => {
          if (performance.now() - this.toolDragEndAt < 350) return;
          ev.preventDefault();
          ev.stopPropagation();
          this.shapePickGroup.classList.remove("is-open", "is-hover");
          this.setTool(sh);
        });
        this.shapePickBtns[sh] = item;
      }
    }

    for (const tool of TOOLS) {
      if (["select", "rect", "pill", "diamond"].includes(tool.id)) continue;
      if (tool.id === "frame") {
        this.frameGroup = this.toolsEl.createDiv({ cls: "lb-connect-group lb-frame-group" });
        this.frameTrigger = iconButton(this.frameGroup, "frame", __t(tool.label), "lb-connect-trigger");
        this.frameTrigger.dataset.tool = "frame";
        this.frameTrigger.removeAttribute("title");
        this.frameTrigger.setAttribute("aria-haspopup", "menu");
        this.frameTrigger.addEventListener("click", (ev) => {
          if (performance.now() - this.toolDragEndAt < 350) return;
          ev.preventDefault();
          this.setTool(this.tool === "frame" ? "select" : "frame");
        });
        this.toolBtns.frame = this.frameTrigger;
        const frameMenu = this.frameGroup.createDiv({
          cls: "lb-connect-menu lb-frame-menu",
          attr: { role: "menu", "aria-label": __t("选择分区尺寸") },
        });
        const frameHead = frameMenu.createDiv({ cls: "lb-menu-head" });
        frameHead.createSpan({ cls: "lb-menu-title", text: __t("分区") });
        frameHead.createSpan({ cls: "lb-menu-key", text: "F" });
        for (const preset of FRAME_PRESETS) {
          const item = frameMenu.createEl("button", {
            cls: "lb-frame-item",
            attr: {
              type: "button",
              role: "menuitem",
              title: __t(preset.w ? `${preset.name}（${preset.hint}）` : preset.hint, preset.w ? `${preset.name} (${__t(preset.hint)})` : __t(preset.hint)),
              "aria-label": __t(preset.name),
            },
          });
          item.dataset.preset = preset.id;
          item.appendChild(this.makeIcon(preset.icon));
          item.createSpan({ cls: "lb-frame-name", text: __t(preset.name) });
          item.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            this.insertFramePreset(preset);
          });
        }
        continue;
      }
      if (tool.id === "note") {
        this.noteGroup = this.toolsEl.createDiv({ cls: "lb-note-group" });
        this.noteTrigger = iconButton(this.noteGroup, "note", __t("便签"), "lb-note-trigger");
        this.noteTrigger.dataset.tool = "note";
        this.noteTrigger.removeAttribute("title");
        this.noteTrigger.addEventListener("click", () => {
          if (performance.now() - this.toolDragEndAt < 350) return;
          this.setTool(this.tool === "note" ? "select" : "note");
        });
        this.attachShapeToolDrag(this.noteTrigger, "note");
        this.toolBtns.note = this.noteTrigger;
        this.noteMenu = this.noteGroup.createDiv({
          cls: "lb-note-menu",
          attr: { role: "menu", "aria-label": __t("选择便签样式") },
        });
        const noteHead = this.noteMenu.createDiv({ cls: "lb-menu-head" });
        noteHead.createSpan({ cls: "lb-menu-title", text: __t("便签颜色") });
        noteHead.createSpan({ cls: "lb-menu-key", text: "N" });
        for (const style of NOTE_STYLES) {
          const item = this.noteMenu.createEl("button", {
            cls: "lb-note-item",
            attr: { type: "button", role: "menuitemradio", "aria-label": __t(style.name) },
          });
          item.dataset.color = style.id;
          const sw = item.createSpan({ cls: "lb-note-swatch" });
          sw.dataset.color = style.id;
          item.createSpan({ cls: "lb-note-name", text: __t(style.name) });
          item.addEventListener("click", (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            this.noteColor = style.id;
            this.setTool("note");
          });
          this.noteStyleBtns[style.id] = item;
        }
        this.toolsEl.createDiv({ cls: "lb-sep" });
        continue;
      }
      addTool(tool);
    }
    this.connectGroup = this.toolsEl.createDiv({ cls: "lb-connect-group" });
    this.connectTrigger = iconButton(this.connectGroup, "connectCurve", __t("连接线"), "lb-connect-trigger");
    this.connectTrigger.dataset.icon = "connectCurve";
    this.connectTrigger.removeAttribute("title");
    this.connectTrigger.setAttribute("aria-haspopup", "menu");
    this.connectTrigger.setAttribute("aria-expanded", "false");
    this.connectTrigger.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.toggleConnectMenu();
    });
    this.connectMenu = this.connectGroup.createDiv({
      cls: "lb-connect-menu lb-line-menu",
      attr: { role: "menu", "aria-label": __t("选择连接线类型") },
    });
    const connectHead = this.connectMenu.createDiv({ cls: "lb-menu-head" });
    connectHead.createSpan({ cls: "lb-menu-title", text: __t("连接线类型") });
    for (const tool of CONNECTOR_TOOLS) {
      const toolLabel = __t(tool.label);
      const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(toolLabel);
      const name = m ? m[1] : toolLabel;
      const key = m ? m[2] : "";
      const item = this.connectMenu.createEl("button", {
        cls: "lb-connect-item",
        attr: { type: "button", role: "menuitemradio", "aria-label": toolLabel },
      });
      item.dataset.tool = tool.id;
      item.appendChild(this.makeIcon(tool.id));
      item.createSpan({ cls: "lb-connect-name", text: name });
      if (key) item.createSpan({ cls: "lb-connect-key", text: key });
      item.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        this.setTool(tool.id);
        this.closeConnectMenu();
      });
      this.toolBtns[tool.id] = item;
    }
    this.toolsEl.createDiv({ cls: "lb-sep" });
    const noteBtn = iconButton(this.toolsEl, "noteCard", __t("插入笔记卡片"));
    noteBtn.addEventListener("click", () => this.pickNoteToInsert());
    const mermaidBtn = iconButton(this.toolsEl, "mermaid", __t("Mermaid 绘图"));
    mermaidBtn.addEventListener("click", () => this.openMermaidModal());

    // 右上角：撤销 / 重做 / 删除 / 更多（网格、导入、导出）
    this.historyEl = makeBar("lb-history");
    this.undoBtn = iconButton(this.historyEl, "undo", __t("撤销 (Cmd/Ctrl+Z)"));
    this.undoBtn.addEventListener("click", () => this.undo());
    this.redoBtn = iconButton(this.historyEl, "redo", __t("重做 (Cmd/Ctrl+Shift+Z)"));
    this.redoBtn.addEventListener("click", () => this.redo());
    this.delBtn = iconButton(this.historyEl, "trash", __t("删除选中 (Delete)"));
    this.delBtn.addEventListener("click", () => this.deleteSelection());
    this.moreGroup = this.historyEl.createDiv({ cls: "lb-more-group" });
    this.moreBtn = iconButton(this.moreGroup, "more", __t("更多"));
    this.moreBtn.removeAttribute("title");
    this.moreBtn.setAttribute("aria-haspopup", "menu");
    this.moreBtn.setAttribute("aria-expanded", "false");
    this.moreBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.toggleMoreMenu();
    });
    this.moreMenu = this.moreGroup.createDiv({
      cls: "lb-more-menu",
      attr: { role: "menu" },
    });
    this.moreMenu.createDiv({ cls: "lb-menu-title lb-more-menu-title", text: __t("更多") });
    const makeMoreItem = (icon, label, cls) => {
      const btn = this.moreMenu.createEl("button", {
        cls: "lb-more-item" + (cls ? " " + cls : ""),
        attr: { type: "button", role: "menuitem" },
      });
      btn.appendChild(this.makeIcon(icon));
      btn.createSpan({ cls: "lb-more-label", text: label });
      return btn;
    };
    this.moreGridBtn = makeMoreItem("grid", __t("显示网格背景"), "lb-more-toggle");
    this.moreGridBtn.setAttribute("role", "menuitemcheckbox");
    this.moreGridBtn.setAttribute("aria-label", __t("显示网格背景"));
    this.moreGridSwitchEl = this.moreGridBtn.createSpan({ cls: "lb-more-switch" });
    this.moreGridSwitchEl.setAttribute("aria-hidden", "true");
    this.moreGridBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.toggleGridBackground();
    });
    this.moreMenu.createDiv({ cls: "lb-more-sep" });
    const findBtn = makeMoreItem("search", __t("画板内查找 (Cmd/Ctrl+F)"));
    findBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.closeMoreMenu();
      this.openFind();
    });
    const focusBtn = makeMoreItem("focus", __t("聚焦选中"));
    focusBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.closeMoreMenu();
      this.focusSelection();
    });
    this.moreMenu.createDiv({ cls: "lb-more-sep" });
    const importBtn = makeMoreItem("importFile", __t("导入 draw.io"));
    importBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.closeMoreMenu();
      this.importDrawio();
    });
    const exportBtn = makeMoreItem("exportImage", __t("导出为图片"));
    exportBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.closeMoreMenu();
      this.exportImage();
    });

    // 右下角：平移抓手 + 缩放 + 适配
    this.zoomBarEl = makeBar("lb-zoombar");
    this.handBtn = iconButton(this.zoomBarEl, "pan", __t("平移抓手 (H)"));
    this.handBtn.addEventListener("click", () =>
      this.setTool(this.tool === "pan" ? "select" : "pan")
    );
    this.zoomBarEl.createDiv({ cls: "lb-sep" });
    const zoomOutBtn = iconButton(this.zoomBarEl, "zoomOut", __t("缩小 (Cmd/Ctrl+-)"));
    zoomOutBtn.addEventListener("click", () => this.zoomBy(1 / 1.15));
    this.zoomLabelEl = this.zoomBarEl.createEl("button", {
      cls: "lb-tbtn lb-zoom-label",
      attr: { type: "button", title: __t("重置为 100%"), "aria-label": __t("缩放比例，点击重置为 100%") },
      text: "100%",
    });
    this.zoomLabelEl.addEventListener("click", () => this.setZoomCentered(1));
    const zoomInBtn = iconButton(this.zoomBarEl, "zoomIn", __t("放大 (Cmd/Ctrl+=)"));
    zoomInBtn.addEventListener("click", () => this.zoomBy(1.15));
    const fitBtn = iconButton(this.zoomBarEl, "fit", __t("适配视图 (Cmd/Ctrl+0)"));
    fitBtn.addEventListener("click", () => this.fitView());

    this.areaEl = this.contentEl.createDiv({ cls: "lb-area" });
    this.areaEl.tabIndex = 0;
    this.worldEl = this.areaEl.createDiv({ cls: "lb-world" });
    // 分区固定在最底层：单独一层，位于连线和普通节点之下，不再遮住连线。
    this.framesLayerEl = this.worldEl.createDiv({ cls: "lb-frames" });
    this.svgEl = document.createElementNS(SVG_NS, "svg");
    this.svgEl.classList.add("lb-edges");
    this.worldEl.appendChild(this.svgEl);
    this.nodesLayerEl = this.worldEl.createDiv({ cls: "lb-nodes" });
    // 连线端点手柄独立成层，盖在节点之上，避免被节点本体遮住一半
    this.edgeHandlesSvg = document.createElementNS(SVG_NS, "svg");
    this.edgeHandlesSvg.classList.add("lb-edges", "lb-edge-ends");
    this.worldEl.appendChild(this.edgeHandlesSvg);
    this.guidesSvg = document.createElementNS(SVG_NS, "svg");
    this.guidesSvg.classList.add("lb-guides");
    this.worldEl.appendChild(this.guidesSvg);

    this.hintEl = this.contentEl.createDiv({
      cls: "lb-hint",
      text: __t("空格 / 抓手 平移 · ⌘/Ctrl+滚轮 缩放 · 双击编辑 · 悬停/拖动蓝点连线"),
    });

    this.areaEl.addEventListener("pointerdown", (e) => this.onPointerDown(e));
    this.areaEl.addEventListener("pointermove", (e) => this.onPointerMove(e));
    this.areaEl.addEventListener("pointerup", (e) => this.onPointerUp(e));
    this.areaEl.addEventListener("pointercancel", (e) => this.onPointerUp(e));
    this.areaEl.addEventListener("lostpointercapture", (e) => {
      const it = this.interaction;
      if (!it || it.kind !== "marquee") return;
      if (it.pointerId != null && e.pointerId != null && e.pointerId !== it.pointerId) return;
      this.finishMarquee();
    });
    this.areaEl.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    this.areaEl.addEventListener("dblclick", (e) => this.onDblClick(e));
    this.areaEl.addEventListener("contextmenu", (e) => this.onContextMenu(e));
    this.areaEl.addEventListener("pointerleave", () => {
      this.clearHoverSuggestion();
      this.pointerWorld = null;
    });
    this.applyGridBackground();
    this.buildNodeToolbar();
    this.buildEdgeToolbar();
    this.buildFindBar();
  }

  attachShapeToolDrag(btn, shape) {
    btn.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      this.cancelShapeToolDrag();
      const startX = e.clientX;
      const startY = e.clientY;
      let started = false;
      let ghost = null;
      const onMove = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!started && Math.hypot(dx, dy) < 5) return;
        if (!started) {
          started = true;
          if (isConnectTool(this.tool) || this.connectSource) this.cancelConnect();
          ghost = this.createShapeDragGhost(shape);
          btn.classList.add("is-dragging");
          this.contentEl.classList.add("is-tool-dragging");
        }
        ev.preventDefault();
        this.positionShapeDragGhost(ghost, ev.clientX, ev.clientY);
      };
      const cleanup = () => {
        window.removeEventListener("pointermove", onMove, true);
        window.removeEventListener("pointerup", onUp, true);
        window.removeEventListener("pointercancel", onUp, true);
        if (this.shapeDragCleanup === cleanup) this.shapeDragCleanup = null;
        btn.classList.remove("is-dragging");
        this.contentEl.classList.remove("is-tool-dragging");
        if (ghost) ghost.remove();
      };
      const onUp = (ev) => {
        cleanup();
        if (!started) return;
        this.toolDragEndAt = performance.now();
        this.shapePickGroup?.classList.remove("is-open");
        if (ev.type === "pointercancel") return;
        const r = this.areaEl.getBoundingClientRect();
        const inside =
          ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
        if (!inside) return;
        this.dropShapeAt(shape, ev.clientX, ev.clientY);
      };
      this.shapeDragCleanup = cleanup;
      window.addEventListener("pointermove", onMove, true);
      window.addEventListener("pointerup", onUp, true);
      window.addEventListener("pointercancel", onUp, true);
    });
  }

  cancelShapeToolDrag() {
    if (this.shapeDragCleanup) this.shapeDragCleanup();
  }

  createShapeDragGhost(shape) {
    const def = DEFAULT_SIZES[shape] || DEFAULT_SIZES.rect;
    const ghost = this.contentEl.createDiv({ cls: "lb-tool-ghost lb-tool-ghost-" + shape });
    if (shape === "note") ghost.dataset.color = this.noteColor || "default";
    ghost.style.width = Math.round(def.w * this.scale) + "px";
    ghost.style.height = Math.round(def.h * this.scale) + "px";
    if (hasShapeGeometry(shape)) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 100 100");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("lb-tool-ghost-svg");
      this.setSvgMarkup(svg, shapeSvgMarkup(shape));
      ghost.classList.add("is-svg-ghost");
      ghost.appendChild(svg);
    } else {
      const box = document.createElement("div");
      box.className = "lb-tool-ghost-box";
      ghost.appendChild(box);
    }
    return ghost;
  }

  positionShapeDragGhost(ghost, clientX, clientY) {
    if (!ghost) return;
    const r = this.contentEl.getBoundingClientRect();
    const w = parseFloat(ghost.style.width) || 0;
    const h = parseFloat(ghost.style.height) || 0;
    ghost.style.left = Math.round(clientX - r.left - w / 2) + "px";
    ghost.style.top = Math.round(clientY - r.top - h / 2) + "px";
  }

  dropShapeAt(shape, clientX, clientY, color) {
    const def = DEFAULT_SIZES[shape] || DEFAULT_SIZES.rect;
    const pt = this.screenToWorld(clientX, clientY);
    const node = {
      id: uid("n"),
      type: "shape",
      shape,
      x: Math.round(pt.x - def.w / 2),
      y: Math.round(pt.y - def.h / 2),
      w: def.w,
      h: def.h,
      color: shape === "note" ? (color || this.noteColor || "default") : "default",
      text: "",
    };
    if (shape === "text") {
      node.fill = "none";
      node.strokeStyle = "none";
    }
    if (isSwimlaneShape(shape)) node.lanes = defaultLaneCount(shape);
    if (isConnectTool(this.tool) || this.connectSource) this.cancelConnect();
    this.mutate((doc) => doc.nodes.push(node));
    this.setTool("select");
    this.selectOnlyNode(node.id);
    this.startEditText(node.id, { selectAll: true });
  }

  setSvgMarkup(svg, markup) {
    // 图标 / 形状的 SVG 片段都是内置常量；用 DOMParser 解析，避免 innerHTML。
    if (!markup) return;
    const parsed = new DOMParser().parseFromString(
      `<svg xmlns="${SVG_NS}">${markup}</svg>`,
      "image/svg+xml"
    );
    for (const node of Array.from(parsed.documentElement.childNodes)) {
      svg.appendChild(document.importNode(node, true));
    }
  }

  makeIcon(name) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.8");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("lb-ic");
    this.setSvgMarkup(svg, ICON_SVG[name] || "");
    return svg;
  }

  setShapePickTriggerIcon(shape) {
    const btn = this.shapePickTrigger;
    if (!btn) return;
    const key = PICKER_SHAPES.includes(shape) ? shape : "rect";
    if (btn.dataset.shapeIcon === key) return;
    btn.replaceChildren(this.makeShapePreview(key));
    btn.dataset.shapeIcon = key;
    btn.setAttribute("aria-label", __t(`形状：${SHAPE_LABELS[key] || "形状"}`, `Shape: ${__t(SHAPE_LABELS[key] || "形状")}`));
  }

  makeShapePreview(shape) {
    if (shape === "text") {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("lb-shape-preview");
      this.setSvgMarkup(svg, ICON_SVG.text);
      return svg;
    }
    if (shape === "note" || shape === "mixed") return this.makeIcon(shape);
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("lb-shape-preview");
    if (hasShapeGeometry(shape)) {
      this.setSvgMarkup(svg, shapeSvgMarkup(shape));
    } else {
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", "8");
      rect.setAttribute("y", "14");
      rect.setAttribute("width", "84");
      rect.setAttribute("height", "72");
      rect.setAttribute("rx", shape === "pill" ? "36" : "12");
      svg.appendChild(rect);
    }
    return svg;
  }

  /* ---------- basic helpers ---------- */

  findNode(id) {
    return this.doc.nodes.find((n) => n.id === id) || null;
  }
  findEdge(id) {
    return this.doc.edges.find((e) => e.id === id) || null;
  }
  nodeMap() {
    const map = new Map();
    for (const n of this.doc.nodes) map.set(n.id, n);
    return map;
  }
  withFrameChildren(ids) {
    const out = new Set(ids);
    for (const id of ids) {
      const f = this.findNode(id);
      if (!f || f.type !== "frame") continue;
      for (const n of this.doc.nodes) {
        if (n.type === "frame" || out.has(n.id)) continue;
        const cx = n.x + n.w / 2;
        const cy = n.y + n.h / 2;
        if (cx >= f.x && cx <= f.x + f.w && cy >= f.y && cy <= f.y + f.h) out.add(n.id);
      }
    }
    return out;
  }
  screenToWorld(clientX, clientY) {
    const r = this.areaEl.getBoundingClientRect();
    return {
      x: (clientX - r.left - this.tx) / this.scale,
      y: (clientY - r.top - this.ty) / this.scale,
    };
  }
  hitTestNode(pt, excludeId, includeFrames) {
    let frameHit = null;
    for (let i = this.doc.nodes.length - 1; i >= 0; i -= 1) {
      const n = this.doc.nodes[i];
      if (n.id === excludeId) continue;
      if (!(pt.x >= n.x - 2 && pt.x <= n.x + n.w + 2 && pt.y >= n.y - 2 && pt.y <= n.y + n.h + 2)) {
        continue;
      }
      if (n.type === "frame") {
        if (includeFrames && !frameHit) frameHit = n;
        continue;
      }
      return n;
    }
    return frameHit;
  }

  /* ---------- selection ---------- */

  refreshSelectionClasses() {
    this.nodeEls.forEach((el, id) => el.classList.toggle("is-selected", this.selectedNodes.has(id)));
    this.edgeEls.forEach((els, id) => {
      const sel = this.selectedEdgeId === id;
      els.g.classList.toggle("is-selected", sel);
      els.ends?.g.classList.toggle("is-selected", sel);
    });
    this.refreshLaneSelection();
    this.updateToolbar();
    this.updateNodeToolbar();
    this.updateEdgeToolbar();
  }
  setActiveLane(nodeId, index) {
    if (nodeId == null || index == null) {
      this.activeLane = null;
    } else {
      const node = this.findNode(nodeId);
      if (!node || !isSwimlaneShape(node.shape)) {
        this.activeLane = null;
      } else {
        this.activeLane = { nodeId, index: Math.max(0, Math.min(laneCountOf(node) - 1, Math.round(index))) };
      }
    }
    this.refreshLaneSelection();
  }
  refreshLaneSelection() {
    let active = this.activeLane;
    if (active) {
      const node = this.findNode(active.nodeId);
      if (!node || node.type !== "shape" || !isSwimlaneShape(node.shape)) {
        active = null;
        this.activeLane = null;
      } else {
        const idx = Math.max(0, Math.min(laneCountOf(node) - 1, active.index));
        if (idx !== active.index) {
          active = { nodeId: active.nodeId, index: idx };
          this.activeLane = active;
        }
      }
    }
    this.nodeEls.forEach((el, id) => {
      const on = !!active && active.nodeId === id;
      el.classList.toggle("has-active-lane", on);
      el.querySelectorAll(".lb-lane-head").forEach((head, i) => {
        head.classList.toggle("is-active", on && i === active.index);
      });
      if (on) {
        const node = this.findNode(id);
        const focus = el.querySelector(".lb-lane-focus");
        if (focus && node) {
          const n = laneCountOf(node) || 1;
          const w = 94 / n;
          focus.style.left = 3 + active.index * w + "%";
          focus.style.width = w + "%";
        }
      }
    });
  }
  selectOnlyNode(id) {
    if (this.activeLane && this.activeLane.nodeId !== id) this.activeLane = null;
    this.selectedNodes = new Set(id ? [id] : []);
    this.selectedEdgeId = null;
    this.refreshSelectionClasses();
  }
  selectOnlyEdge(id) {
    this.activeLane = null;
    this.selectedNodes = new Set();
    this.selectedEdgeId = id || null;
    this.refreshSelectionClasses();
  }
  clearSelection() {
    this.activeLane = null;
    this.selectedNodes = new Set();
    this.selectedEdgeId = null;
    this.refreshSelectionClasses();
  }
  selectAll() {
    this.selectedNodes = new Set(this.doc.nodes.map((n) => n.id));
    this.selectedEdgeId = null;
    this.refreshSelectionClasses();
  }
  pruneSelection() {
    const nodeIds = new Set(this.doc.nodes.map((n) => n.id));
    this.selectedNodes = new Set([...this.selectedNodes].filter((id) => nodeIds.has(id)));
    if (this.selectedEdgeId && !this.doc.edges.some((e) => e.id === this.selectedEdgeId)) {
      this.selectedEdgeId = null;
    }
    if (this.activeLane) {
      const activeNode = this.doc.nodes.find((n) => n.id === this.activeLane.nodeId);
      if (!activeNode || !this.selectedNodes.has(activeNode.id) || !isSwimlaneShape(activeNode.shape)) {
        this.activeLane = null;
      }
    }
  }
  changeLayer(op) {
    if (!this.loadedOnce || this.loadError) return false;
    const hasNodes = this.selectedNodes.size > 0;
    if (!hasNodes && !this.selectedEdgeId) return false;
    const nextNodes = hasNodes ? reorderByLayer(this.doc.nodes, this.selectedNodes, op) : null;
    const nextEdges =
      !hasNodes && this.selectedEdgeId
        ? reorderByLayer(this.doc.edges, new Set([this.selectedEdgeId]), op)
        : null;
    if (!nextNodes && !nextEdges) return false;
    this.mutate((doc) => {
      if (nextNodes) doc.nodes = nextNodes;
      if (nextEdges) doc.edges = nextEdges;
    });
    return true;
  }
  addLayerMenuItems(menu) {
    for (const [op, title, icon] of LAYER_ACTIONS) {
      menu.addItem((m) =>
        m.setTitle(__t(title)).setIcon(icon).onClick(() => this.changeLayer(op))
      );
    }
  }

  /* ---------- history & persistence ---------- */

  pushUndoSnapshot(snapshot) {
    this.undoStack.push(snapshot);
    if (this.undoStack.length > 100) this.undoStack.shift();
  }

  mutate(fn) {
    if (this.editingLane) this.commitLaneEdit();
    this.lastNudgeAt = 0;
    this.pushUndoSnapshot(clone(this.doc));
    this.redoStack = [];
    fn(this.doc);
    this.dirty = true;
    this.scheduleSave();
    this.renderAll();
  }

  undo() {
    if (this.interaction) this.cancelInteraction();
    if (this.undoStack.length === 0) return;
    this.commitTextEdit();
    this.commitLabelEdit();
    this.commitLaneEdit();
    this.redoStack.push(clone(this.doc));
    this.doc = this.undoStack.pop();
    this.pruneSelection();
    this.lastNudgeAt = 0;
    this.dirty = true;
    this.scheduleSave();
    this.renderAll();
  }

  redo() {
    if (this.interaction) this.cancelInteraction();
    if (this.redoStack.length === 0) return;
    this.commitTextEdit();
    this.commitLabelEdit();
    this.commitLaneEdit();
    this.undoStack.push(clone(this.doc));
    this.doc = this.redoStack.pop();
    this.pruneSelection();
    this.lastNudgeAt = 0;
    this.dirty = true;
    this.scheduleSave();
    this.renderAll();
  }

  clearSaveTimer() {
    if (this.saveTimer) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
  }

  scheduleSave() {
    this.clearSaveTimer();
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      this.flushSave();
    }, 400);
  }

  flushSave() {
    this.clearSaveTimer();
    this.saveChain = this.saveChain.then(() => this.writeDirtyOnce()).catch(() => {});
    return this.saveChain;
  }

  async writeDirtyOnce() {
    if (!this.dirty || !this.file || !this.loadedOnce) return;
    const text = serializeDoc(this.doc);
    if (text === this.lastSavedText) {
      this.dirty = false;
      return;
    }
    this.dirty = false;
    this.writing = true;
    try {
      await this.app.vault.modify(this.file, text);
      this.lastSavedText = text;
    } catch (err) {
      this.dirty = true;
      new Notice(__t(`保存失败：${msg(err)}`, `Save failed: ${msg(err)}`));
    } finally {
      this.writing = false;
    }
  }

  handleExternalModify(file) {
    if (!this.file || !file || file.path !== this.file.path) return;
    if (this.dirty || this.saveTimer || this.writing) return;
    this.reloadFromDisk();
  }

  async reloadFromDisk() {
    if (!this.file || !this.loadedOnce) return;
    let text;
    try {
      text = await this.app.vault.read(this.file);
    } catch {
      return;
    }
    if (text === this.lastSavedText) return;
    let parsed;
    try {
      parsed = parseDoc(text);
    } catch {
      return;
    }
    this.lastSavedText = text;
    if (this.editing) this.finishTextEdit(false);
    if (this.editingLabel) this.cancelLabelEdit();
    if (this.editingLane) this.cancelLaneEdit();
    this.cancelInteraction();
    this.doc = parsed;
    this.undoStack = [];
    this.redoStack = [];
    this.lastNudgeAt = 0;
    this.pruneSelection();
    this.renderAll();
  }

  handleVaultModify(file) {
    if (!this.loadedOnce || !file) return;
    for (const node of this.doc.nodes) {
      if (node.type === "note" && node.file === file.path) {
        const el = this.nodeEls.get(node.id);
        if (el && el._noteBody) this.renderNoteBody(node, el._noteBody, this.renderSeq);
      }
    }
  }

  /* ---------- render ---------- */

  renderAll() {
    if (this.loadError || !this.worldEl) return;
    if (this.editingLane) this.commitLaneEdit();
    this.clearHoverSuggestion();
    this.clearGuides();
    this.renderNodes();
    this.renderEdges();
    this.applyDim();
    this.applyTransformNow();
    this.updateToolbar();
    this.updateNodeToolbar();
    this.updateEdgeToolbar();
  }

  clearGuides() {
    this.alignGuides = [];
    if (this.guidesSvg) {
      while (this.guidesSvg.firstChild) this.guidesSvg.removeChild(this.guidesSvg.firstChild);
    }
  }

  autoLayout(direction, opts) {
    const options = opts || {};
    const dir = layoutDir(direction);
    if (!this.loadedOnce || this.loadError || !this.doc.nodes.length) return 0;
    this.commitTextEdit();
    this.commitLabelEdit();
    const positions = layoutPositions(this.doc.nodes, this.doc.edges, {
      direction: dir,
      gapX: options.gapX,
      gapY: options.gapY,
    });
    this.mutate((doc) => {
      for (const n of doc.nodes) {
        const p = positions.get(n.id);
        if (p) {
          n.x = p.x;
          n.y = p.y;
        }
      }
      for (const e of doc.edges) {
        if (e.kind !== "line") {
          delete e.fromSide;
          delete e.toSide;
          delete e.route;
        }
      }
    });
    if (options.fitView !== false) this.fitView();
    return positions.size;
  }

  renderGuides(guides) {
    this.alignGuides = guides || [];
    if (!this.guidesSvg) return;
    while (this.guidesSvg.firstChild) this.guidesSvg.removeChild(this.guidesSvg.firstChild);
    for (const g of this.alignGuides) {
      const line = document.createElementNS(SVG_NS, "line");
      line.classList.add("lb-guide-line");
      if (g.axis === "x") {
        line.setAttribute("x1", String(fmt(g.pos)));
        line.setAttribute("x2", String(fmt(g.pos)));
        line.setAttribute("y1", String(fmt(g.start)));
        line.setAttribute("y2", String(fmt(g.end)));
      } else {
        line.setAttribute("y1", String(fmt(g.pos)));
        line.setAttribute("y2", String(fmt(g.pos)));
        line.setAttribute("x1", String(fmt(g.start)));
        line.setAttribute("x2", String(fmt(g.end)));
      }
      this.guidesSvg.appendChild(line);
    }
  }

  createNodeEl(node) {
    const el = document.createElement("div");
    el.classList.add("lb-node", "lb-color-" + (node.color || "default"));
    el.dataset.id = node.id;
    if (node.type === "note") {
      el.classList.add("lb-type-notecard");
    } else if (node.type === "frame") {
      el.classList.add("lb-type-frame");
    } else {
      el.classList.add("lb-type-shape", "lb-shape-" + node.shape);
    }
    if (node.type !== "frame") {
      if (node.fill && FILL_IDS.has(node.fill)) el.classList.add("lb-fill-" + node.fill);
      if (node.stroke && BORDER_COLOR_IDS.has(node.stroke)) el.classList.add("lb-stroke-" + node.stroke);
      if (node.strokeStyle && BORDER_STYLE_IDS.has(node.strokeStyle)) el.classList.add("lb-border-" + node.strokeStyle);
    }
    if (node.type === "shape") {
      if (node.textColor && TEXT_COLOR_IDS.has(node.textColor)) el.classList.add("lb-textcolor-" + node.textColor);
      if (node.textBg && TEXT_BG_IDS.has(node.textBg)) el.classList.add("lb-textbg-" + node.textBg);
    }
    el.style.left = node.x + "px";
    el.style.top = node.y + "px";
    el.style.width = node.w + "px";
    el.style.height = node.h + "px";

    if (node.type === "frame") {
      const label = document.createElement("div");
      label.className = "lb-frame-label";
      const labelText = document.createElement("span");
      labelText.className = "lb-frame-label-text";
      labelText.textContent = node.text || __t("分区");
      label.appendChild(labelText);
      el.appendChild(label);
      const body = document.createElement("div");
      body.className = "lb-frame-body";
      el.appendChild(body);
      for (const dir of ["nw", "ne", "sw", "se"]) {
        const r = document.createElement("div");
        r.className = "lb-resize";
        r.dataset.dir = dir;
        el.appendChild(r);
      }
      for (const dir of ["n", "e", "s", "w"]) {
        const r = document.createElement("div");
        r.className = "lb-resize-edge";
        r.dataset.dir = dir;
        r.setAttribute("aria-label", __t("拖动分区边线调大小"));
        el.appendChild(r);
      }
      return el;
    }

    if (node.type === "shape") {
      if (!hasShapeGeometry(node.shape) || node.shape === "rect" || node.shape === "pill" || node.shape === "note") {
        const box = document.createElement("div");
        const shapeKey =
          node.shape === "pill" || node.shape === "note" || node.shape === "text" ? node.shape : "rect";
        box.className = "lb-shape-box lb-shape-box-" + shapeKey;
        el.appendChild(box);
      } else {
        const parts = shapePartsForNode(node);
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.classList.add("lb-shape-svg");
        svg.setAttribute("viewBox", "0 0 100 100");
        svg.setAttribute("preserveAspectRatio", "none");
        svg.setAttribute("aria-hidden", "true");
        this.setSvgMarkup(svg, shapeSvgMarkup(node.shape, { parts }));
        el.appendChild(svg);
        // 选中描边用独立 SVG 叠层，避免给形状本体加 CSS filter 导致缩放后发糊
        const sel = document.createElementNS(SVG_NS, "svg");
        sel.classList.add("lb-shape-sel-svg");
        sel.setAttribute("viewBox", "0 0 100 100");
        sel.setAttribute("preserveAspectRatio", "none");
        sel.setAttribute("aria-hidden", "true");
        this.setSvgMarkup(sel, shapeSvgMarkup(node.shape, { parts }));
        el.appendChild(sel);
      }
      if (isSwimlaneShape(node.shape)) {
        const focus = document.createElement("div");
        focus.className = "lb-lane-focus";
        el.appendChild(focus);
        const heads = document.createElement("div");
        heads.className = "lb-lane-heads";
        el.appendChild(heads);
        this.refreshLaneHeads(el, node);
      } else {
        const text = document.createElement("div");
        text.className = "lb-node-text";
        const inner = document.createElement("span");
        inner.className = "lb-text-inner";
        inner.textContent = node.text || "";
        text.appendChild(inner);
        el.appendChild(text);
      }
    } else {
      const head = document.createElement("div");
      head.className = "lb-note-head";
      const ic = document.createElement("span");
      ic.className = "lb-note-ic";
      ic.appendChild(this.makeIcon("noteCard"));
      const nameEl = document.createElement("span");
      nameEl.className = "lb-note-name";
      nameEl.textContent = node.file
        ? node.file.split("/").pop().replace(/\.md$/i, "")
        : __t("未指定笔记");
      head.appendChild(ic);
      head.appendChild(nameEl);
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "lb-note-open";
      openBtn.setAttribute("aria-label", __t("打开笔记"));
      openBtn.title = __t("打开笔记");
      openBtn.appendChild(this.makeIcon("openNote"));
      openBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cur = this.findNode(node.id) || node;
        this.openNoteCard(cur);
      });
      openBtn.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      openBtn.addEventListener("dblclick", (ev) => ev.stopPropagation());
      head.appendChild(openBtn);
      const body = document.createElement("div");
      body.className = "lb-note-body markdown-rendered";
      el.appendChild(head);
      el.appendChild(body);
      el._noteBody = body;
    }

    for (const side of SIDES) {
      const a = document.createElement("div");
      a.className = "lb-anchor";
      a.dataset.side = side;
      a.setAttribute("aria-label", __t("悬停预览节点，点击生成同款节点，拖动可连接到已有节点"));
      el.appendChild(a);
    }
    for (const dir of ["nw", "ne", "sw", "se"]) {
      const r = document.createElement("div");
      r.className = "lb-resize";
      r.dataset.dir = dir;
      el.appendChild(r);
    }
    // 普通形状 / 便签 / 笔记卡片：和分区一样，选中后可直接拖动四条边线改大小。
    // 边的中点是连线锚点，所以边线把手分成两段，让开中点。
    for (const dir of ["n", "e", "s", "w"]) {
      for (const part of ["a", "b"]) {
        const r = document.createElement("div");
        r.className = "lb-resize-edge";
        r.dataset.dir = dir;
        r.dataset.part = part;
        r.setAttribute("aria-label", __t("拖动边线调大小"));
        el.appendChild(r);
      }
    }
    return el;
  }

  renderNodes() {
    this.framesLayerEl.replaceChildren();
    this.nodesLayerEl.replaceChildren();
    this.nodeEls.clear();
    this.renderSeq += 1;
    const seq = this.renderSeq;
    for (const node of this.doc.nodes) {
      const el = this.createNodeEl(node);
      if (this.selectedNodes.has(node.id)) el.classList.add("is-selected");
      (node.type === "frame" ? this.framesLayerEl : this.nodesLayerEl).appendChild(el);
      this.nodeEls.set(node.id, el);
      if (node.type === "note") this.renderNoteBody(node, el._noteBody, seq);
    }
    this.refreshLaneSelection();
  }

  async renderNoteBody(node, el, seq) {
    if (!el) return;
    const f = node.file ? this.app.vault.getAbstractFileByPath(node.file) : null;
    if (!(f instanceof TFile)) {
      el.empty();
      el.addClass("is-missing");
      el.setText(node.file ? __t(`找不到笔记：${node.file}`, `Note not found: ${node.file}`) : __t("未指定笔记"));
      return;
    }
    let md = "";
    try {
      md = await this.app.vault.cachedRead(f);
    } catch {
      return;
    }
    if (seq !== this.renderSeq || !el.isConnected) return;
    el.empty();
    el.removeClass("is-missing");
    try {
      await MarkdownRenderer.render(this.app, md, el, f.path, this);
    } catch {
      /* ignore render errors */
    }
  }

  makeArrow(tip, dir, role) {
    const p = document.createElementNS(SVG_NS, "path");
    p.classList.add("lb-arrow");
    p.dataset.role = role;
    p.setAttribute("d", arrowPath(tip, dir));
    return p;
  }

  renderEdges() {
    while (this.svgEl.firstChild) this.svgEl.removeChild(this.svgEl.firstChild);
    if (this.edgeHandlesSvg) {
      while (this.edgeHandlesSvg.firstChild) this.edgeHandlesSvg.removeChild(this.edgeHandlesSvg.firstChild);
    }
    this.edgeEls.clear();
    if (this.previewEl) this.previewEl = null;
    const map = this.nodeMap();
    for (const edge of this.doc.edges) {
      const geo = edgeGeometry(edge, map);
      if (!geo) continue;
      const g = document.createElementNS(SVG_NS, "g");
      g.classList.add("lb-edge");
      if (edge.color && BORDER_COLOR_IDS.has(edge.color)) g.classList.add("lb-edge-color-" + edge.color);
      if (edge.strokeStyle === "dashed") g.classList.add("lb-edge-dashed");
      g.dataset.id = edge.id;
      const hit = document.createElementNS(SVG_NS, "path");
      hit.classList.add("lb-edge-hit");
      hit.setAttribute("d", geo.d);
      const path = document.createElementNS(SVG_NS, "path");
      path.classList.add("lb-edge-path");
      path.setAttribute("d", geo.d);
      g.appendChild(hit);
      g.appendChild(path);
      const arrows = [];
      if (edge.arrow === "end" || edge.arrow === "both") {
        const a = this.makeArrow(geo.p1, geo.endTravel, "end");
        arrows.push(a);
        g.appendChild(a);
      }
      if (edge.arrow === "both") {
        const a = this.makeArrow(geo.p0, { x: -geo.startTravel.x, y: -geo.startTravel.y }, "start");
        arrows.push(a);
        g.appendChild(a);
      }
      let labelEl = null;
      if (edge.label) {
        labelEl = document.createElementNS(SVG_NS, "text");
        labelEl.classList.add("lb-edge-label");
        labelEl.setAttribute("x", String(fmt(geo.mid.x)));
        labelEl.setAttribute("y", String(fmt(geo.mid.y)));
        labelEl.setAttribute("text-anchor", "middle");
        labelEl.setAttribute("dominant-baseline", "central");
        labelEl.textContent = edge.label;
        g.appendChild(labelEl);
      }
      // 折线连接线：选中后每段中点出现拖柄，可垂直拖动该段改走线
      if (edge.kind === "elbow" && geo.pts && geo.pts.length >= 2) {
        for (let si = 0; si < geo.pts.length - 1; si += 1) {
          const a = geo.pts[si];
          const b = geo.pts[si + 1];
          const sx = b.x - a.x;
          const sy = b.y - a.y;
          if (Math.hypot(sx, sy) < 1) continue;
          const h = document.createElementNS(SVG_NS, "circle");
          h.classList.add("lb-edge-handle");
          h.setAttribute("cx", String(fmt((a.x + b.x) / 2)));
          h.setAttribute("cy", String(fmt((a.y + b.y) / 2)));
          h.setAttribute("r", "5.5");
          h.dataset.edgeId = edge.id;
          h.dataset.seg = String(si);
          h.dataset.axis = Math.abs(sx) >= Math.abs(sy) ? "y" : "x";
          const ttl = document.createElementNS(SVG_NS, "title");
          ttl.textContent = Math.abs(sx) >= Math.abs(sy) ? __t("上下拖动这段线") : __t("左右拖动这段线");
          h.appendChild(ttl);
          g.appendChild(h);
        }
      }
      if (this.selectedEdgeId === edge.id) g.classList.add("is-selected");
      g.addEventListener("pointerenter", () => {
        if (!this.interaction) g.classList.add("is-hover");
      });
      g.addEventListener("pointerleave", () => g.classList.remove("is-hover"));
      this.svgEl.appendChild(g);
      let ends = null;
      if (this.edgeHandlesSvg) {
        const eg = document.createElementNS(SVG_NS, "g");
        eg.classList.add("lb-edge-ends-group");
        eg.dataset.id = edge.id;
        if (this.selectedEdgeId === edge.id) eg.classList.add("is-selected");
        const makeEnd = (end, pt) => {
          const c = document.createElementNS(SVG_NS, "circle");
          c.classList.add("lb-edge-end");
          c.dataset.edgeId = edge.id;
          c.dataset.end = end;
          c.setAttribute("cx", String(fmt(pt.x)));
          c.setAttribute("cy", String(fmt(pt.y)));
          c.setAttribute("r", "5.5");
          const ttl = document.createElementNS(SVG_NS, "title");
          ttl.textContent = edge.kind === "line" ? __t("拖动更改端点") : __t("拖动更改连接点");
          c.appendChild(ttl);
          eg.appendChild(c);
          return c;
        };
        const endFrom = makeEnd("from", geo.p0);
        const endTo = makeEnd("to", geo.p1);
        this.edgeHandlesSvg.appendChild(eg);
        ends = { g: eg, from: endFrom, to: endTo };
      }
      this.edgeEls.set(edge.id, { g, hit, path, arrows, labelEl, mid: geo.mid, ends });
    }
  }

  setEdgeGeometry(edge, geo) {
    const els = this.edgeEls.get(edge.id);
    if (!els || !geo) return;
    els.hit.setAttribute("d", geo.d);
    els.path.setAttribute("d", geo.d);
    for (const a of els.arrows) {
      if (a.dataset.role === "end") {
        a.setAttribute("d", arrowPath(geo.p1, geo.endTravel));
      } else {
        a.setAttribute("d", arrowPath(geo.p0, { x: -geo.startTravel.x, y: -geo.startTravel.y }));
      }
    }
    if (els.labelEl) {
      els.labelEl.setAttribute("x", String(fmt(geo.mid.x)));
      els.labelEl.setAttribute("y", String(fmt(geo.mid.y)));
    }
    if (els.ends) {
      els.ends.from.setAttribute("cx", String(fmt(geo.p0.x)));
      els.ends.from.setAttribute("cy", String(fmt(geo.p0.y)));
      els.ends.to.setAttribute("cx", String(fmt(geo.p1.x)));
      els.ends.to.setAttribute("cy", String(fmt(geo.p1.y)));
    }
    els.mid = geo.mid;
  }

  updateEdgesForNodes(ids) {
    const map = this.nodeMap();
    for (const edge of this.doc.edges) {
      if (!ids.has(edge.from) && !ids.has(edge.to)) continue;
      const geo = edgeGeometry(edge, map);
      if (geo) this.setEdgeGeometry(edge, geo);
    }
  }

  applyNodeStyle(node) {
    const el = this.nodeEls.get(node.id);
    if (!el) return;
    el.style.left = node.x + "px";
    el.style.top = node.y + "px";
    el.style.width = node.w + "px";
    el.style.height = node.h + "px";
  }

  refreshLaneHeads(el, node) {
    const heads = el ? el.querySelector(".lb-lane-heads") : null;
    if (!heads || !node) return;
    heads.replaceChildren();
    const titles = laneTitlesOf(node);
    titles.forEach((title, i) => {
      const head = document.createElement("div");
      head.className = "lb-lane-head";
      head.dataset.lane = String(i);
      head.title = __t("双击重命名；右键插入或删除泳道", "Double-click to rename; right-click to insert or delete");
      const span = document.createElement("span");
      span.className = "lb-lane-title";
      if (title && title.trim()) {
        span.textContent = title;
      } else {
        span.classList.add("is-placeholder");
        span.textContent = __t(`泳道 ${i + 1}`, `Lane ${i + 1}`);
      }
      head.appendChild(span);
      heads.appendChild(head);
    });
  }

  refreshNodeText(id) {
    const node = this.findNode(id);
    const el = this.nodeEls.get(id);
    if (!node || !el) return;
    if (node.type === "frame") {
      const labelText = el.querySelector(".lb-frame-label-text");
      if (labelText) labelText.textContent = node.text || __t("分区");
      return;
    }
    if (isSwimlaneShape(node.shape)) {
      this.refreshLaneHeads(el, node);
      this.refreshLaneSelection();
      return;
    }
    const textEl = el.querySelector(".lb-node-text");
    if (!textEl) return;
    const inner = textEl.querySelector(".lb-text-inner");
    if (inner) inner.textContent = node.text || "";
    else textEl.textContent = node.text || "";
  }

  autoGrowTextNode(node) {
    if (!node || node.type !== "shape") return;
    if (node.shape !== "rect" && node.shape !== "pill" && node.shape !== "note" && node.shape !== "text") return;
    const el = this.nodeEls.get(node.id);
    const textEl = el ? el.querySelector(".lb-node-text") : null;
    if (!textEl) return;
    let changed = false;
    if (node.shape === "text") {
      const cs = getComputedStyle(textEl);
      const ctx = document.createElement("canvas").getContext("2d");
      if (ctx) {
        ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        let widest = 0;
        for (const line of String(node.text || "").split("\n")) {
          widest = Math.max(widest, ctx.measureText(line).width);
        }
        const hpad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
        const wanted = Math.ceil(widest + hpad + 4);
        if (wanted > node.w) {
          node.w = wanted;
          el.style.width = node.w + "px";
          changed = true;
        }
      }
      const fitted = Math.max(28, Math.ceil(textEl.scrollHeight));
      if (Math.abs(fitted - node.h) > 1) {
        node.h = fitted;
        changed = true;
      }
    } else {
      const need = textEl.scrollHeight;
      if (need > node.h + 1) {
        node.h = Math.ceil(need);
        changed = true;
      }
    }
    if (changed) {
      this.applyNodeStyle(node);
      this.updateEdgesForNodes(new Set([node.id]));
    }
  }

  /* ---------- transform ---------- */

  applyTransform() {
    if (this.frameHandle != null) return;
    this.frameHandle = window.requestAnimationFrame(() => {
      this.frameHandle = null;
      this.applyTransformNow();
    });
  }

  applyTransformNow() {
    if (!this.worldEl) return;
    this.worldEl.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.scale})`;
    if (this.zoomLabelEl) this.zoomLabelEl.textContent = `${Math.round(this.scale * 100)}%`;
    if (this.areaEl) this.applyGridBackground();
    this.positionNodeToolbar();
    this.positionEdgeToolbar();
  }

  zoomBy(factor) {
    if (!this.areaEl) return;
    const r = this.areaEl.getBoundingClientRect();
    const cx = r.width / 2;
    const cy = r.height / 2;
    const wx = (cx - this.tx) / this.scale;
    const wy = (cy - this.ty) / this.scale;
    const next = clamp(this.scale * factor, MIN_ZOOM, MAX_ZOOM);
    if (next === this.scale) return;
    this.scale = next;
    this.tx = cx - wx * next;
    this.ty = cy - wy * next;
    this.applyTransform();
  }

  setZoomCentered(next) {
    const r = this.areaEl.getBoundingClientRect();
    const cx = r.width / 2;
    const cy = r.height / 2;
    const wx = (cx - this.tx) / this.scale;
    const wy = (cy - this.ty) / this.scale;
    this.scale = clamp(next, MIN_ZOOM, MAX_ZOOM);
    this.tx = cx - wx * this.scale;
    this.ty = cy - wy * this.scale;
    this.applyTransform();
  }

  fitView() {
    if (!this.areaEl) return;
    if (this.dimState && this.dimState.kind === "focus") this.clearDim();
    const r = this.areaEl.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (this.doc.nodes.length === 0) {
      this.scale = 1;
      this.tx = 0;
      this.ty = 0;
      this.applyTransformNow();
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of this.doc.nodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w);
      maxY = Math.max(maxY, n.y + n.h);
    }
    const pad = 56;
    const bw = Math.max(1, maxX - minX);
    const bh = Math.max(1, maxY - minY);
    this.scale = clamp(Math.min((r.width - pad * 2) / bw, (r.height - pad * 2) / bh), 0.2, 1.2);
    this.tx = (r.width - bw * this.scale) / 2 - minX * this.scale;
    this.ty = (r.height - bh * this.scale) / 2 - minY * this.scale;
    this.applyTransformNow();
  }

  /* ---------- 画板内查找 / 聚焦选中 ---------- */

  zoomToRect(minX, minY, maxX, maxY, opts) {
    if (!this.areaEl) return;
    const r = this.areaEl.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const o = opts || {};
    const pad = o.pad != null ? o.pad : 80;
    const bw = Math.max(1, maxX - minX);
    const bh = Math.max(1, maxY - minY);
    const fit = Math.min((r.width - pad * 2) / bw, (r.height - pad * 2) / bh);
    this.scale = clamp(fit, MIN_ZOOM, o.maxScale != null ? o.maxScale : 1.2);
    this.tx = (r.width - bw * this.scale) / 2 - minX * this.scale;
    this.ty = (r.height - bh * this.scale) / 2 - minY * this.scale;
    this.applyTransformNow();
  }

  // 画板是当前标签页时，把 ⌘/Ctrl+F 接给画板查找（压过 Obsidian 的「搜索当前文件」）；离开标签页即让出
  bindFindScope() {
    if (this.findScopeHook) return;
    this.findScopeHook = true;
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.syncFindScope()));
    this.syncFindScope();
  }

  syncFindScope(active) {
    const isActive =
      active != null ? active : !!(this.app.workspace.activeLeaf && this.app.workspace.activeLeaf.view === this);
    if (isActive && !this.findScope && this.findEl) {
      const scope = new Scope(this.app.scope);
      scope.register(["Mod"], "f", (evt) => {
        evt.preventDefault();
        this.openFind();
        return false;
      });
      this.app.keymap.pushScope(scope);
      this.findScope = scope;
    } else if (!isActive && this.findScope) {
      this.app.keymap.popScope(this.findScope);
      this.findScope = null;
    }
  }

  buildFindBar() {
    const bar = this.contentEl.createDiv({ cls: "lb-toolbar lb-findbar" });
    const icon = bar.createSpan({ cls: "lb-find-icon" });
    icon.appendChild(this.makeIcon("search"));
    this.findInput = bar.createEl("input", {
      cls: "lb-find-input",
      attr: { type: "text", placeholder: __t("查找画板内的文字"), spellcheck: "false", "aria-label": __t("查找画板内的文字") },
    });
    this.findCountEl = bar.createSpan({ cls: "lb-find-count" });
    const navBtn = (iconId, label) => {
      const btn = bar.createEl("button", {
        cls: "lb-tbtn",
        attr: { type: "button", "aria-label": label, title: label },
      });
      btn.appendChild(this.makeIcon(iconId));
      return btn;
    };
    const prevBtn = navBtn("chevronUp", __t("上一处 (Shift+Enter)"));
    prevBtn.addEventListener("click", () => this.revealFindHit(-1));
    const nextBtn = navBtn("chevronDown", __t("下一处 (Enter)"));
    nextBtn.addEventListener("click", () => this.revealFindHit(1));
    const closeBtn = navBtn("close", __t("关闭查找 (Esc)"));
    closeBtn.addEventListener("click", () => this.closeFind());
    this.findInput.addEventListener("input", () => this.updateFind());
    this.findInput.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        this.revealFindHit(e.shiftKey ? -1 : 1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        this.closeFind();
      }
    });
    this.findEl = bar;
  }

  openFind(query) {
    if (!this.findEl) return;
    this.commitTextEdit();
    this.commitLabelEdit();
    this.findOpen = true;
    this.findEl.addClass("is-open");
    if (typeof query === "string") this.findInput.value = query;
    this.updateFind();
    this.findInput.focus();
    this.findInput.select();
  }

  closeFind() {
    this.findOpen = false;
    if (this.findEl) this.findEl.removeClass("is-open");
    if (this.dimState && this.dimState.kind === "find") this.clearDim();
    this.areaEl?.focus({ preventScroll: true });
  }

  // 多个关键词用空格隔开表示“都要包含”；命中的节点高亮，其余元素变暗
  updateFind() {
    if (!this.findInput || !this.findCountEl) return;
    const q = this.findInput.value.trim();
    this.findQuery = q;
    if (!q) {
      if (this.dimState && this.dimState.kind === "find") this.clearDim();
      this.findCountEl.textContent = "";
      return;
    }
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const match = (s) => {
      const hay = String(s || "").toLowerCase();
      return terms.every((t) => hay.includes(t));
    };
    const keepNodes = new Set();
    const keepEdges = new Set();
    const hits = [];
    for (const n of this.doc.nodes) {
      const name = n.type === "note" && n.file ? n.file.split("/").pop() : "";
      if (match([n.text, name].join("\n"))) {
        keepNodes.add(n.id);
        hits.push({ kind: "node", id: n.id, x: n.x, y: n.y });
      }
    }
    const map = this.nodeMap();
    for (const e of this.doc.edges) {
      if (match(e.label)) {
        keepEdges.add(e.id);
        const geo = edgeGeometry(e, map);
        hits.push({ kind: "edge", id: e.id, x: geo ? geo.mid.x : 0, y: geo ? geo.mid.y : 0 });
      } else if (keepNodes.has(e.from) && keepNodes.has(e.to)) {
        keepEdges.add(e.id);
      }
    }
    hits.sort((a, b) => a.y - b.y || a.x - b.x);
    const prev = this.findHits && this.findIndex >= 0 ? this.findHits[this.findIndex] : null;
    this.findHits = hits;
    this.findIndex = prev ? hits.findIndex((h) => h.kind === prev.kind && h.id === prev.id) : -1;
    this.dimState = { kind: "find", keepNodes, keepEdges };
    this.findCountEl.textContent = this.findCountText();
    this.applyDim();
  }

  findCountText() {
    const n = this.findHits ? this.findHits.length : 0;
    if (!n) return __t("没有匹配的内容");
    return this.findIndex >= 0 ? `${this.findIndex + 1}/${n}` : __t(`共 ${n} 处`, `${n} matches`);
  }

  revealFindHit(dir) {
    const hits = this.findHits || [];
    if (!hits.length) return;
    this.findIndex =
      this.findIndex < 0 ? (dir > 0 ? 0 : hits.length - 1) : (this.findIndex + dir + hits.length) % hits.length;
    // 查找期间命中的节点可能已被删除，最多绕一圈找还存在的
    for (let i = 0; i < hits.length; i++) {
      const h = hits[this.findIndex];
      const n = h.kind === "node" ? this.findNode(h.id) : null;
      const e = h.kind === "edge" ? this.findEdge(h.id) : null;
      const geo = e ? edgeGeometry(e, this.nodeMap()) : null;
      if (h.kind === "node" && n) {
        this.zoomToRect(n.x, n.y, n.x + n.w, n.y + n.h, { pad: 160, maxScale: 1 });
        break;
      }
      if (geo) {
        this.zoomToRect(geo.mid.x - 60, geo.mid.y - 40, geo.mid.x + 60, geo.mid.y + 40, { pad: 160, maxScale: 1 });
        break;
      }
      this.findIndex = (this.findIndex + dir + hits.length) % hits.length;
    }
    this.findCountEl.textContent = this.findCountText();
    this.applyDim();
  }

  // 放大到选中内容并让其余元素变暗；Esc 或「适配视图」退出
  focusSelection() {
    if (!this.loadedOnce || this.loadError) return false;
    if (!this.selectedNodes.size) {
      new Notice(__t("先选中要聚焦的节点"));
      return false;
    }
    if (this.findOpen) this.closeFind();
    const keepNodes = new Set(this.selectedNodes);
    const keepEdges = new Set();
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const id of keepNodes) {
      const n = this.findNode(id);
      if (!n) continue;
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w);
      maxY = Math.max(maxY, n.y + n.h);
    }
    if (!Number.isFinite(minX)) return false;
    for (const e of this.doc.edges) {
      if (keepNodes.has(e.from) || keepNodes.has(e.to)) keepEdges.add(e.id);
    }
    this.dimState = { kind: "focus", keepNodes, keepEdges };
    this.applyDim();
    this.zoomToRect(minX, minY, maxX, maxY, { pad: 80, maxScale: 1.2 });
    return true;
  }

  applyDim() {
    const ds = this.dimState;
    const cur =
      ds && ds.kind === "find" && this.findHits && this.findIndex >= 0 ? this.findHits[this.findIndex] : null;
    this.nodeEls.forEach((el, id) => {
      el.classList.toggle("is-dim", !!ds && !ds.keepNodes.has(id));
      el.classList.toggle("is-find-current", !!cur && cur.kind === "node" && cur.id === id);
    });
    this.edgeEls.forEach((els, id) => {
      els.g.classList.toggle("is-dim", !!ds && !ds.keepEdges.has(id));
      els.g.classList.toggle("is-find-current", !!cur && cur.kind === "edge" && cur.id === id);
      els.ends?.g.classList.toggle("is-dim", !!ds && !ds.keepEdges.has(id));
    });
  }

  clearDim() {
    this.dimState = null;
    this.findHits = [];
    this.findIndex = -1;
    if (this.findCountEl && this.findOpen) this.findCountEl.textContent = this.findCountText();
    this.applyDim();
  }

  onWheel(e) {
    if (!this.loadedOnce) return;
    // 浮窗内部滚动（如形状面板）不驱动画布平移/缩放
    if (e.target instanceof Element && e.target.closest(".lb-nt-pop")) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    if (e.ctrlKey || e.metaKey) {
      const r = this.areaEl.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const factor = Math.exp(-e.deltaY * unit * 0.006);
      const next = clamp(this.scale * factor, MIN_ZOOM, MAX_ZOOM);
      if (next === this.scale) return;
      const wx = (px - this.tx) / this.scale;
      const wy = (py - this.ty) / this.scale;
      this.scale = next;
      this.tx = px - wx * next;
      this.ty = py - wy * next;
    } else {
      this.tx -= e.deltaX * unit;
      this.ty -= e.deltaY * unit;
    }
    this.applyTransform();
    if (this.interaction && this.interaction.kind === "marquee") {
      this.interaction.lastClientX = e.clientX;
      this.interaction.lastClientY = e.clientY;
      this.updateMarqueeAtClient(this.interaction, e.clientX, e.clientY);
      this.ensureMarqueeAutoScroll();
    }
  }

  /* ---------- toolbar ---------- */

  setTool(tool) {
    this.clearHoverSuggestion();
    if (isConnectTool(this.tool) && !isConnectTool(tool)) this.cancelConnect();
    if (this.tool === "line" && tool !== "line") this.clearLinePreview();
    if (isConnectTool(tool)) this.connectKind = CONNECT_KIND_BY_TOOL[tool];
    this.tool = tool;
    this.updateToolbar();
    this.areaEl?.focus();
  }

  clearLinePreview() {
    if (this.previewEl) {
      this.previewEl.remove();
      this.previewEl = null;
    }
  }

  toggleConnectMenu() {
    if (!this.connectGroup) return;
    if (this.connectMenuOpen) this.closeConnectMenu();
    else {
      this.connectMenuOpen = true;
      this.connectGroup.classList.add("is-open");
      this.connectTrigger?.setAttribute("aria-expanded", "true");
    }
  }

  closeConnectMenu() {
    this.connectMenuOpen = false;
    this.connectGroup?.classList.remove("is-open");
    this.connectTrigger?.setAttribute("aria-expanded", "false");
  }

  toggleMoreMenu() {
    if (!this.moreGroup) return;
    if (this.moreMenuOpen) {
      this.closeMoreMenu();
      return;
    }
    this.closeNodePopovers?.();
    this.closeEdgePopovers?.();
    this.closeConnectMenu?.();
    this.moreMenuOpen = true;
    this.moreGroup.classList.add("is-open");
    this.moreBtn?.setAttribute("aria-expanded", "true");
    this.updateMoreMenu();
  }

  closeMoreMenu() {
    this.moreMenuOpen = false;
    this.moreGroup?.classList.remove("is-open");
    this.moreBtn?.setAttribute("aria-expanded", "false");
  }

  updateMoreMenu() {
    if (!this.moreGridBtn) return;
    const on = this.isGridBackgroundOn();
    this.moreGridBtn.classList.toggle("is-on", on);
    this.moreGridBtn.setAttribute("aria-checked", on ? "true" : "false");
  }

  isGridBackgroundOn() {
    return !this.plugin?.settings || this.plugin.settings.gridBackground !== false;
  }

  applyGridBackground() {
    if (!this.areaEl) return;
    const on = this.isGridBackgroundOn();
    this.areaEl.classList.toggle("is-grid-off", !on);
    if (on) {
      const gs = 24 * this.scale;
      this.areaEl.style.backgroundSize = `${gs}px ${gs}px`;
      this.areaEl.style.backgroundPosition = `${this.tx}px ${this.ty}px`;
    } else {
      this.areaEl.style.backgroundSize = "";
      this.areaEl.style.backgroundPosition = "";
    }
    this.updateMoreMenu();
  }

  async toggleGridBackground() {
    if (!this.plugin) return;
    this.plugin.settings = this.plugin.settings || {};
    this.plugin.settings.gridBackground = !this.isGridBackgroundOn();
    try {
      await this.plugin.saveData(this.plugin.settings);
    } catch (err) {
      new Notice(__t("保存网格设置失败：") + msg(err));
    }
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      const view = leaf.view;
      if (view && view.applyGridBackground) view.applyGridBackground();
    }
  }

  setConnectTriggerIcon(iconName) {
    if (!this.connectTrigger || this.connectTrigger.dataset.icon === iconName) return;
    const old = this.connectTrigger.querySelector(".lb-ic");
    if (old) old.remove();
    this.connectTrigger.insertBefore(this.makeIcon(iconName), this.connectTrigger.firstChild);
    this.connectTrigger.dataset.icon = iconName;
  }

  updateToolbar() {
    if (!this.toolBtns) return;
    for (const t of TOOLS) {
      this.toolBtns[t.id]?.classList.toggle("is-active", this.tool === t.id);
    }
    for (const t of CONNECTOR_TOOLS) {
      const item = this.toolBtns[t.id];
      if (!item) continue;
      const active = this.tool === t.id;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-checked", active ? "true" : "false");
    }
    for (const style of NOTE_STYLES) {
      const item = this.noteStyleBtns[style.id];
      if (!item) continue;
      const active = this.noteColor === style.id;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-checked", active ? "true" : "false");
    }
    if (this.noteTrigger) this.noteTrigger.dataset.color = this.noteColor || "default";
    if (this.connectTrigger) {
      const activeConn = CONNECTOR_TOOLS.find((t) => t.id === this.tool);
      this.connectTrigger.classList.toggle("is-active", !!activeConn);
      if (activeConn) {
        this.setConnectTriggerIcon(activeConn.id);
        this.connectTrigger.removeAttribute("title");
        this.connectTrigger.setAttribute("aria-label", __t(activeConn.label));
      }
    }
    if (PICKER_SHAPES.includes(this.tool)) this.shapePickCurrent = this.tool;
    this.setShapePickTriggerIcon(this.shapePickCurrent);
    if (this.shapePickBtns) {
      for (const sh of PICKER_SHAPES) {
        const btn = this.shapePickBtns[sh];
        if (!btn) continue;
        const active = this.tool === sh;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-checked", active ? "true" : "false");
      }
    }
    this.shapePickTrigger?.classList.toggle("is-active", PICKER_SHAPES.includes(this.tool));
    if (this.undoBtn) this.undoBtn.disabled = this.undoStack.length === 0;
    if (this.redoBtn) this.redoBtn.disabled = this.redoStack.length === 0;
    if (this.delBtn) {
      this.delBtn.disabled = this.selectedNodes.size === 0 && !this.selectedEdgeId;
    }
    if (this.handBtn) this.handBtn.classList.toggle("is-active", this.tool === "pan");
    this.areaEl?.classList.toggle("is-line-tool", this.tool === "line");
    this.areaEl?.classList.toggle("is-connect-tool", isConnectTool(this.tool));
    this.areaEl?.classList.toggle("is-hand-tool", this.tool === "pan");
  }

  /* ---------- contextual node toolbar ---------- */

  buildNodeToolbar() {
    const tb = this.contentEl.createDiv({
      cls: "lb-node-toolbar",
      attr: { role: "toolbar", "aria-label": __t("元素样式") },
    });
    tb.addEventListener("pointerdown", (e) => e.stopPropagation());
    tb.addEventListener("dblclick", (e) => e.stopPropagation());
    this.nodeToolbarEl = tb;

    const addPopoverItem = (parent, ctl, title, iconBuilder) => {
      const item = parent.createDiv({ cls: "lb-nt-item" });
      item.dataset.ctl = ctl;
      const btn = item.createEl("button", {
        cls: "lb-nt-btn",
        attr: { type: "button", "data-ctl": ctl, title, "aria-label": title },
      });
      iconBuilder(btn);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleNodePopover(item);
      });
      const pop = item.createDiv({ cls: "lb-nt-pop" });
      pop.dataset.title = title;
      pop.addEventListener("click", (e) => e.stopPropagation());
      return { item, btn, pop };
    };

    const addColorPalette = (parent, ctl, title, kind, field, palette, glyphKind) => {
      const { item, btn, pop } = addPopoverItem(parent, ctl, title, (b) => {
        if (glyphKind === "glyph") {
          b.createSpan({ cls: "lb-nt-glyph", text: "A" });
          b.createSpan({ cls: "lb-nt-glyph-bar" });
        } else if (glyphKind === "textBg") {
          b.createSpan({ cls: "lb-nt-glyph lb-nt-glyph-bg", text: "A" });
        } else {
          b.createSpan({ cls: "lb-nt-swatch lb-nt-swatch-" + kind });
        }
      });
      pop.addClass("lb-nt-swatches");
      pop.dataset.kind = kind;
      for (const c of palette) {
        const opt = pop.createEl("button", {
          cls: "lb-nt-color",
          attr: {
            type: "button",
            "data-kind": kind,
            "data-color": c.id,
            title: __t(c.name),
            "aria-label": __t(c.name),
          },
        });
        if (kind === "textColor") opt.createSpan({ cls: "lb-nt-glyph-opt", text: "A" });
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          this.applyNodePatch({ [field]: c.id });
        });
      }
      return item;
    };

    // 0. 样式模板
    const tpl = addPopoverItem(tb, "template", __t("样式模板"), (b) => {
      b.appendChild(this.makeIcon("template"));
    });
    tpl.pop.addClass("lb-nt-templates");
    const tplBtnClick = tpl.btn;
    tplBtnClick.addEventListener("click", () => this.buildTemplatePopover());
    this.ntTemplatePop = tpl.pop;
    tb.insertBefore(tpl.item, tb.firstChild);

    // 1. 切换形状
    const shapeItem = addPopoverItem(tb, "shape", __t("切换形状"), (b) => {}).item;
    // shapeItem contains button + pop; rebuild pop as shape options
    const shapeBtn = shapeItem.querySelector(".lb-nt-btn");
    const shapePop = shapeItem.querySelector(".lb-nt-pop");
    shapePop.addClass("lb-nt-shapes");
    for (const cat of SHAPE_CATEGORIES) {
      if (!cat.shapes.length) continue;
      const catEl = shapePop.createDiv({ cls: "lb-nt-shape-cat" });
      catEl.dataset.category = cat.id;
      catEl.createSpan({ text: __t(cat.name) });
      for (const sh of cat.shapes) {
        const opt = shapePop.createEl("button", {
          cls: "lb-nt-opt lb-nt-shape-opt",
          attr: {
            type: "button",
            "data-kind": "shape",
            "data-value": sh,
            title: __t(SHAPE_LABELS[sh] || sh),
            "aria-label": __t(SHAPE_LABELS[sh] || sh),
          },
        });
        opt.appendChild(this.makeShapePreview(sh));
        opt.addEventListener("click", (e) => {
          e.stopPropagation();
          this.applyNodePatch({ shape: sh });
        });
      }
    }
    this.ntShapeBtn = shapeBtn;
    this.ntShapeItem = shapeItem;
    this.ntShapeSep = tb.createDiv({ cls: "lb-nt-sep" });

    // 1.5 泳道增删（仅选中单个泳道形状时显示）
    const laneGroup = tb.createDiv({ cls: "lb-nt-lanegroup" });
    this.ntLaneGroup = laneGroup;
    laneGroup.createDiv({ cls: "lb-nt-sep" });
    const laneRemove = laneGroup.createEl("button", {
      cls: "lb-nt-btn lb-lane-btn",
      attr: {
        type: "button",
        "data-lane-op": "remove",
        title: __t("删除当前泳道", "Delete current lane"),
        "aria-label": __t("删除当前泳道", "Delete current lane"),
      },
    });
    laneRemove.setText("−");
    laneRemove.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = this.nodeToolbarNodeId;
      if (!id) return;
      const idx = this.activeLane && this.activeLane.nodeId === id ? this.activeLane.index : null;
      this.removeLane(id, idx);
    });
    const laneCount = laneGroup.createSpan({
      cls: "lb-lane-count",
      attr: { title: __t("泳道数量", "Lane count"), "aria-live": "polite" },
    });
    laneCount.setText("1");
    const laneAdd = laneGroup.createEl("button", {
      cls: "lb-nt-btn lb-lane-btn",
      attr: {
        type: "button",
        "data-lane-op": "add",
        title: __t("新增泳道", "Add lane"),
        "aria-label": __t("新增泳道", "Add lane"),
      },
    });
    laneAdd.setText("+");
    laneAdd.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = this.nodeToolbarNodeId;
      if (!id) return;
      const idx = this.activeLane && this.activeLane.nodeId === id ? this.activeLane.index + 1 : null;
      this.insertLane(id, idx);
    });
    this.ntLaneRemove = laneRemove;
    this.ntLaneAdd = laneAdd;
    this.ntLaneCount = laneCount;
    laneGroup.style.display = "none";

    // 2. 填充色 / 边框色 / 边框样式
    addColorPalette(tb, "fill", __t("填充色"), "fill", "fill", FILL_PALETTE);
    addColorPalette(tb, "stroke", __t("边框色"), "stroke", "stroke", BORDER_PALETTE);

    const { item: styleItem, pop: stylePop } = addPopoverItem(tb, "strokeStyle", __t("边框样式"), (b) => {
      b.createSpan({ cls: "lb-nt-line" });
    });
    stylePop.addClass("lb-nt-styles");
    for (const opt of BORDER_STYLE_OPTIONS) {
      const btn = stylePop.createEl("button", {
        cls: "lb-nt-opt lb-nt-style-opt",
        attr: {
          type: "button",
          "data-kind": "strokeStyle",
          "data-value": opt.id,
          "aria-label": __t(opt.name),
        },
      });
      btn.createSpan({ cls: "lb-nt-line-sample", attr: { "data-style": opt.id } });
      btn.createSpan({ cls: "lb-nt-opt-label", text: __t(opt.name) });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.applyNodePatch({ strokeStyle: opt.id });
      });
    }

    // 3. 层级
    const { pop: layerPop } = addPopoverItem(tb, "layer", __t("层级"), (b) => {
      b.appendChild(this.makeIcon("layer"));
    });
    layerPop.addClass("lb-nt-styles");
    for (const [op, label] of [
      ["front", __t("置于顶层")],
      ["forward", __t("上移一层")],
      ["backward", __t("下移一层")],
      ["back", __t("置于底层")],
    ]) {
      const btn = layerPop.createEl("button", {
        cls: "lb-nt-style-opt lb-nt-layer-opt",
        attr: { type: "button", "data-layer": op, title: __t(label) },
      });
      btn.createSpan({ text: __t(label) });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.closeNodePopovers();
        this.changeLayer(op);
      });
    }

    // 4. 文字颜色 / 底色（有内容时显示）
    const textGroup = tb.createDiv({ cls: "lb-nt-textgroup" });
    this.ntTextGroup = textGroup;
    textGroup.createDiv({ cls: "lb-nt-sep" });
    addColorPalette(textGroup, "textColor", __t("文字颜色"), "textColor", "textColor", TEXT_COLOR_PALETTE, "glyph");
    addColorPalette(textGroup, "textBg", __t("文字底色"), "textBg", "textBg", TEXT_BG_PALETTE, "textBg");
  }

  styleTemplateList() {
    const saved = Array.isArray(this.plugin.settings.styleTemplates) ? this.plugin.settings.styleTemplates : [];
    return BUILTIN_TEMPLATES.concat(saved.filter((t) => t && t.id && t.style && typeof t.style === "object"));
  }

  buildTemplatePopover() {
    const pop = this.ntTemplatePop;
    if (!pop) return;
    pop.empty();
    const grid = pop.createDiv({ cls: "lb-tpl-grid" });
    for (const t of this.styleTemplateList()) {
      const btn = grid.createEl("button", {
        cls: "lb-tpl",
        attr: { type: "button", title: t.nameEn ? __t(t.name, t.nameEn) : t.name, "aria-label": t.nameEn ? __t(t.name, t.nameEn) : t.name },
      });
      const prev = btn.createSpan({ cls: "lb-node lb-tpl-prev" });
      const st = t.style || {};
      if (FILL_IDS.has(st.fill)) prev.addClass("lb-fill-" + st.fill);
      if (BORDER_COLOR_IDS.has(st.stroke)) prev.addClass("lb-stroke-" + st.stroke);
      if (st.strokeStyle === "dashed") prev.addClass("lb-border-dashed");
      if (st.strokeStyle === "none") prev.addClass("lb-border-none");
      if (TEXT_COLOR_IDS.has(st.textColor)) prev.addClass("lb-textcolor-" + st.textColor);
      prev.createSpan({ cls: "lb-shape-box lb-shape-box-rect" });
      if (TEXT_BG_IDS.has(st.textBg)) prev.addClass("lb-textbg-" + st.textBg);
      prev.createSpan({ cls: "lb-tpl-t", text: "A" });
      btn.createSpan({ cls: "lb-tpl-name", text: t.nameEn ? __t(t.name, t.nameEn) : t.name });
      if (!t.id.startsWith("builtin:")) {
        const del = btn.createEl("button", {
          cls: "lb-tpl-del",
          attr: { type: "button", title: __t("删除模板"), "aria-label": __t("删除模板") },
        });
        del.appendChild(this.makeIcon("close"));
        del.addEventListener("click", (e) => {
          e.stopPropagation();
          const menu = new Menu();
          menu.addItem((m) =>
            m.setTitle(__t(`删除模板「${t.name}」`, `Delete template "${t.name}"`)).setIcon("trash").onClick(async () => {
              this.plugin.settings.styleTemplates = this.plugin.settings.styleTemplates.filter((x) => x.id !== t.id);
              await this.plugin.saveSettings();
              new Notice(__t("已删除模板：") + t.name);
              this.buildTemplatePopover();
            })
          );
          menu.showAtMouseEvent(e);
        });
      }
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.applyNodePatch(Object.assign({}, t.style));
        this.closeNodePopovers();
      });
    }
    pop.createDiv({ cls: "lb-tpl-sep" });
    const save = pop.createEl("button", {
      cls: "lb-nt-style-opt lb-tpl-save",
      attr: { type: "button" },
    });
    save.createSpan({ text: __t("保存当前样式为模板") });
    save.addEventListener("click", (e) => {
      e.stopPropagation();
      this.closeNodePopovers();
      const target = this.nodeToolbarTargets()[0];
      if (!target) {
        new Notice(__t("请先选中一个节点"));
        return;
      }
      new TemplateNameModal(this.app, this.plugin, target).open();
    });
  }

  toggleNodePopover(item) {
    const wasOpen = item.classList.contains("is-open");
    this.closeNodePopovers();
    if (!wasOpen) {
      item.classList.add("is-open");
      this.nodePopoverOpen = true;
      this.positionNodePopover(item);
      window.requestAnimationFrame(() => {
        if (item.classList.contains("is-open")) this.positionNodePopover(item);
      });
    }
  }

  // 让浮窗始终留在画板可视区内：优先按默认方向展开，放不下就换边并限制高度滚动，绝不把浮窗顶出画布
  positionNodePopover(item) {
    if (!item || !this.nodeToolbarEl) return;
    const pop = item.querySelector(".lb-nt-pop");
    const tb = this.nodeToolbarEl;
    if (!pop || !tb.classList.contains("is-visible")) return;
    const cr = this.contentEl.getBoundingClientRect();
    if (!cr.width || !cr.height) return;
    const gap = 8;
    const pad = 8;
    item.classList.remove("is-pop-flip", "is-pop-left", "is-pop-right");
    pop.style.maxHeight = "none";
    const naturalH = Math.ceil(pop.scrollHeight);
    const minH = 80;
    const maxH = Math.min(naturalH, 520, cr.height - pad * 2);
    const tbRect = tb.getBoundingClientRect();
    const defaultBelow = !tb.classList.contains("is-above");
    const roomBelow = Math.max(0, cr.bottom - tbRect.bottom - gap - pad + 4);
    const roomAbove = Math.max(0, tbRect.top - cr.top - gap - pad + 4);
    const defaultRoom = defaultBelow ? roomBelow : roomAbove;
    const otherRoom = defaultBelow ? roomAbove : roomBelow;
    let flip = false;
    if (maxH > defaultRoom) {
      if (maxH <= otherRoom) flip = true;
      else flip = otherRoom > defaultRoom;
    }
    item.classList.toggle("is-pop-flip", flip);
    const room = flip ? otherRoom : defaultRoom;
    if (naturalH > room) pop.style.maxHeight = Math.max(minH, Math.floor(room)) + "px";
    else pop.style.maxHeight = "";
    const r2 = pop.getBoundingClientRect();
    item.classList.toggle("is-pop-left", r2.left < cr.left + 6);
    item.classList.toggle("is-pop-right", !item.classList.contains("is-pop-left") && r2.right > cr.right - 6);
  }

  repositionOpenNodePopover() {
    const item = this.nodeToolbarEl?.querySelector(".lb-nt-item.is-open");
    if (item) this.positionNodePopover(item);
  }

  closeNodePopovers() {
    this.nodePopoverOpen = false;
    this.nodeToolbarEl
      ?.querySelectorAll(".lb-nt-item.is-open, .lb-nt-item.is-pop-flip, .lb-nt-item.is-pop-left, .lb-nt-item.is-pop-right")
      .forEach((el) => {
        el.classList.remove("is-open", "is-pop-flip", "is-pop-left", "is-pop-right");
        const pop = el.querySelector(".lb-nt-pop");
        if (pop) pop.style.maxHeight = "";
      });
  }

  nodeToolbarTargets() {
    if (this.nodeToolbarNodeId) {
      const n = this.findNode(this.nodeToolbarNodeId);
      return n ? [n] : [];
    }
    if (this.nodeToolbarMultiKey) {
      return this.nodeToolbarMultiKey
        .split(",")
        .map((id) => this.findNode(id))
        .filter((n) => n && (n.type === "shape" || n.type === "note"));
    }
    return [];
  }

  applyNodePatch(patch) {
    const targets = this.nodeToolbarTargets();
    if (targets.length === 0) return;
    this.closeNodePopovers();
    const noteAllowed = new Set(["fill", "stroke", "strokeStyle"]);
    const clean = {};
    for (const key of Object.keys(patch)) {
      const val = patch[key];
      if (val === undefined) continue;
      if (key === "shape") {
        if (!SHAPES.has(val)) continue;
      } else if (key === "fill") {
        if (!FILL_IDS.has(val)) continue;
      } else if (key === "stroke") {
        if (!BORDER_COLOR_IDS.has(val)) continue;
      } else if (key === "strokeStyle") {
        if (!BORDER_STYLE_IDS.has(val)) continue;
      } else if (key === "textColor") {
        if (!TEXT_COLOR_IDS.has(val)) continue;
      } else if (key === "textBg") {
        if (!TEXT_BG_IDS.has(val)) continue;
      } else {
        continue;
      }
      clean[key] = val;
    }
    if (Object.keys(clean).length === 0) return;
    if (clean.shape === "text") {
      clean.fill = "none";
      clean.strokeStyle = "none";
    } else if (clean.shape && targets.every((n) => n.shape === "text")) {
      // 从文本切回有轮廓的形状时，恢复默认填充和边框
      if (clean.fill === undefined) clean.fill = "default";
      if (clean.strokeStyle === undefined) clean.strokeStyle = "default";
    }

    let changed = false;
    for (const n of targets) {
      for (const key of Object.keys(clean)) {
        if (n.type === "note" && !noteAllowed.has(key)) continue;
        if (n[key] !== clean[key]) changed = true;
      }
    }
    if (!changed) return;

    const ids = targets.map((n) => n.id);
    this.mutate((doc) => {
      for (const id of ids) {
        const n = doc.nodes.find((x) => x.id === id);
        if (!n || (n.type !== "shape" && n.type !== "note")) continue;
        const prevShape = n.shape;
        const prevTitles = isSwimlaneShape(prevShape) ? laneTitlesOf(n) : n.text ? [n.text] : [];
        for (const key of Object.keys(clean)) {
          if (n.type === "note" && !noteAllowed.has(key)) continue;
          n[key] = clean[key];
        }
        if (Object.prototype.hasOwnProperty.call(clean, "shape") && n.shape !== prevShape) {
          if (isSwimlaneShape(n.shape)) {
            const count = defaultLaneCount(n.shape);
            n.lanes = count;
            n.laneTitles = Array.from({ length: count }, (_, i) => prevTitles[i] || "");
            syncSwimlaneText(n);
          } else {
            delete n.lanes;
            delete n.laneTitles;
          }
        }
        if (isSwimlaneShape(n.shape) && n.lanes == null) {
          n.lanes = defaultLaneCount(n.shape);
        }
      }
    });
  }

  updateNodeToolbar() {
    const tb = this.nodeToolbarEl;
    if (!tb) return;
    const activeInteraction =
      this.interaction &&
      ["drag", "resize", "create", "create-line", "marquee", "pan", "connect-drag", "edge-bend", "edge-reconnect"].includes(this.interaction.kind);
    let targets = [];
    if (this.loadedOnce && !activeInteraction && this.selectedNodes.size >= 1 && !this.selectedEdgeId) {
      targets = [...this.selectedNodes]
        .map((id) => this.findNode(id))
        .filter((n) => n && (n.type === "shape" || n.type === "note"));
    }
    if (targets.length === 0) {
      tb.classList.remove("is-visible", "is-above");
      this.nodeToolbarNodeId = null;
      this.nodeToolbarMultiKey = null;
      this.nodeToolbarKey = null;
      this.closeNodePopovers();
      return;
    }
    const single = targets.length === 1;
    const node = single ? targets[0] : null;
    const multiKey = single ? null : targets.map((n) => n.id).join(",");
    const nextKey = single ? "n:" + node.id : "m:" + multiKey;
    if (this.nodeToolbarKey !== nextKey) this.closeNodePopovers();
    this.nodeToolbarKey = nextKey;
    this.nodeToolbarNodeId = single ? node.id : null;
    this.nodeToolbarMultiKey = multiKey;
    tb.classList.add("is-visible");
    tb.classList.toggle("is-multi", !single);

    const commonOf = (getter, list) => {
      if (!list.length) return "__mixed";
      const first = getter(list[0]);
      return list.every((n) => getter(n) === first) ? first : "__mixed";
    };
    const shapeNodes = targets.filter((n) => n.type === "shape");
    const hasShape = shapeNodes.length > 0;
    const shape = hasShape ? commonOf((n) => n.shape || "rect", shapeNodes) : "rect";
    const textColor = commonOf((n) => n.textColor || "default", shapeNodes);
    const textBg = commonOf((n) => n.textBg || "none", shapeNodes);
    tb.dataset.shape = shape;
    tb.dataset.fill = commonOf(nodeFillValue, targets);
    tb.dataset.stroke = commonOf(nodeStrokeValue, targets);
    tb.dataset.borderStyle = commonOf((n) => n.strokeStyle || "solid", targets);
    tb.dataset.textColor = textColor;
    tb.dataset.textBg = textBg;

    if (this.ntShapeItem) this.ntShapeItem.style.display = hasShape ? "" : "none";
    if (this.ntShapeSep) this.ntShapeSep.style.display = hasShape ? "" : "none";
    const laneNode = single && node && node.type === "shape" && isSwimlaneShape(node.shape) ? node : null;
    if (this.ntLaneGroup) {
      this.ntLaneGroup.style.display = laneNode ? "" : "none";
      if (laneNode) {
        const lc = laneCountOf(laneNode);
        if (this.ntLaneCount) this.ntLaneCount.setText(String(lc));
        if (this.ntLaneAdd) this.ntLaneAdd.disabled = lc >= MAX_LANES;
        if (this.ntLaneRemove) this.ntLaneRemove.disabled = lc <= 1;
      }
    }
    const iconShape = shape === "__mixed" ? "mixed" : shape;
    if (hasShape && this.ntShapeBtn && this.ntShapeBtn.dataset.shape !== iconShape) {
      this.ntShapeBtn.replaceChildren(this.makeShapePreview(iconShape));
      this.ntShapeBtn.dataset.shape = iconShape;
    }
    const current = {
      shape,
      fill: tb.dataset.fill,
      stroke: tb.dataset.stroke,
      strokeStyle: tb.dataset.borderStyle,
      textColor,
      textBg,
    };
    tb.querySelectorAll(".lb-nt-opt, .lb-nt-color").forEach((btn) => {
      const kind = btn.dataset.kind;
      const val = btn.dataset.value || btn.dataset.color;
      btn.classList.toggle("is-active", !!kind && current[kind] === val);
    });
    const mixedFields = new Set();
    if (shape === "__mixed") mixedFields.add("shape");
    for (const k of ["fill", "stroke", "strokeStyle", "textColor", "textBg"]) {
      if (current[k] === "__mixed") mixedFields.add(k === "strokeStyle" ? "strokeStyle" : k);
    }
    tb.querySelectorAll(".lb-nt-item[data-ctl]").forEach((item) => {
      item.classList.toggle("is-mixed", mixedFields.has(item.dataset.ctl));
    });
    const hasText = shapeNodes.some((n) => n.text && n.text.trim());
    if (this.ntTextGroup) this.ntTextGroup.style.display = hasText ? "" : "none";

    this.positionNodeToolbar(node);
  }

  positionNodeToolbar(nodeArg) {
    const tb = this.nodeToolbarEl;
    if (!tb || !tb.classList.contains("is-visible")) return;
    const cr = this.contentEl.getBoundingClientRect();
    if (!cr.width || !cr.height) return;
    let boxLeft = Infinity;
    let boxRight = -Infinity;
    let boxTop = Infinity;
    let boxBottom = -Infinity;
    if (this.nodeToolbarMultiKey) {
      for (const id of this.nodeToolbarMultiKey.split(",")) {
        const el = this.nodeEls.get(id);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        boxLeft = Math.min(boxLeft, r.left);
        boxRight = Math.max(boxRight, r.right);
        boxTop = Math.min(boxTop, r.top);
        boxBottom = Math.max(boxBottom, r.bottom);
      }
    } else {
      const node = nodeArg || (this.nodeToolbarNodeId ? this.findNode(this.nodeToolbarNodeId) : null);
      if (!node) {
        tb.classList.remove("is-visible");
        return;
      }
      const el = this.nodeEls.get(node.id);
      if (!el) return;
      const r = el.getBoundingClientRect();
      boxLeft = r.left;
      boxRight = r.right;
      boxTop = r.top;
      boxBottom = r.bottom;
    }
    if (!Number.isFinite(boxLeft)) return;
    const tw = tb.offsetWidth || 220;
    const th = tb.offsetHeight || 34;
    const margin = 8;
    const nodeTop = boxTop - cr.top;
    const nodeBottom = boxBottom - cr.top;
    const nodeLeft = boxLeft - cr.left;
    const boxWidth = boxRight - boxLeft;
    let left = nodeLeft + boxWidth / 2 - tw / 2;
    let top = nodeBottom + 10;
    let above = false;
    if (top + th > cr.height - margin) {
      top = nodeTop - th - 10;
      above = true;
    }
    if (top < margin) {
      top = Math.min(cr.height - th - margin, nodeBottom + 10);
      above = false;
    }
    left = Math.max(margin, Math.min(cr.width - tw - margin, left));
    top = Math.max(margin, Math.min(cr.height - th - margin, top));
    tb.style.left = Math.round(left) + "px";
    tb.style.top = Math.round(top) + "px";
    tb.classList.toggle("is-above", above);
    this.repositionOpenNodePopover();
  }

  /* ---------- contextual edge toolbar ---------- */

  buildEdgeArrowIcon(mode) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.classList.add("lb-et-ic");
    const parts = ['<path d="M5 12h14"/>'];
    if (mode === "both") parts.push('<path d="m8 8-3 4 3 4"/>');
    if (mode === "end" || mode === "both") parts.push('<path d="m16 8 3 4-3 4"/>');
    this.setSvgMarkup(svg, parts.join(""));
    return svg;
  }

  buildEdgeToolbar() {
    const tb = this.contentEl.createDiv({
      cls: "lb-node-toolbar lb-edge-toolbar",
      attr: { role: "toolbar", "aria-label": __t("连线样式") },
    });
    tb.addEventListener("pointerdown", (e) => e.stopPropagation());
    tb.addEventListener("dblclick", (e) => e.stopPropagation());
    this.edgeToolbarEl = tb;

    const addPopoverItem = (ctl, title, iconBuilder) => {
      const item = tb.createDiv({ cls: "lb-nt-item" });
      item.dataset.ctl = ctl;
      const btn = item.createEl("button", {
        cls: "lb-nt-btn",
        attr: { type: "button", "data-ctl": ctl, title, "aria-label": title },
      });
      iconBuilder(btn);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleEdgePopover(item);
      });
      const pop = item.createDiv({ cls: "lb-nt-pop" });
      pop.dataset.title = title;
      pop.addEventListener("click", (e) => e.stopPropagation());
      return { item, btn, pop };
    };

    // 1. 连线类型（自由直线不可切换，隐藏）
    const { item: kindItem, btn: kindBtn, pop: kindPop } = addPopoverItem("kind", __t("连线类型"), () => {});
    kindItem.classList.add("lb-et-kind");
    this.etKindItem = kindItem;
    this.etKindBtn = kindBtn;
    kindPop.addClass("lb-nt-styles");
    for (const [val, label, icon] of [
      ["straight", __t("直线连接线"), "connectStraight"],
      ["elbow", __t("折线连接线"), "connectElbow"],
      ["curve", __t("曲线连接线"), "connectCurve"],
    ]) {
      const opt = kindPop.createEl("button", {
        cls: "lb-nt-style-opt lb-et-kind-opt",
        attr: { type: "button", "data-kind": "kind", "data-value": val, title: __t(label) },
      });
      opt.appendChild(this.makeIcon(icon));
      opt.createSpan({ text: __t(label) });
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        this.applyEdgePatch({ kind: val });
      });
    }

    this.etKindSep = tb.createDiv({ cls: "lb-nt-sep" });

    // 2. 箭头
    const { item: arrowItem, btn: arrowBtn, pop: arrowPop } = addPopoverItem("arrow", __t("箭头样式"), () => {});
    arrowItem.classList.add("lb-et-arrow-item");
    this.etArrowBtn = arrowBtn;
    arrowPop.addClass("lb-nt-styles");
    for (const [val, label] of [
      ["none", __t("无箭头")],
      ["end", __t("单向箭头")],
      ["both", __t("双向箭头")],
    ]) {
      const opt = arrowPop.createEl("button", {
        cls: "lb-nt-style-opt lb-et-arrow-opt",
        attr: { type: "button", "data-kind": "arrow", "data-value": val, title: __t(label) },
      });
      opt.appendChild(this.buildEdgeArrowIcon(val));
      opt.createSpan({ text: __t(label) });
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        this.applyEdgePatch({ arrow: val });
      });
    }

    // 3. 线条颜色
    const {
      item: colorItem,
      btn: colorBtn,
      pop: colorPop,
    } = addPopoverItem("edgeColor", __t("线条颜色"), (b) => {
      b.createSpan({ cls: "lb-et-swatch" });
    });
    colorPop.addClass("lb-nt-swatches");
    colorPop.dataset.kind = "edgeColor";
    for (const c of BORDER_PALETTE) {
      const opt = colorPop.createEl("button", {
        cls: "lb-nt-color",
        attr: {
          type: "button",
          "data-kind": "edgeColor",
          "data-color": c.id,
          title: __t(c.name),
          "aria-label": __t(c.name),
        },
      });
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        this.applyEdgePatch({ color: c.id });
      });
    }

    // 4. 线条样式
    const { item: styleItem, pop: stylePop } = addPopoverItem("edgeStyle", __t("线条样式"), (b) => {
      b.createSpan({ cls: "lb-nt-line" });
    });
    stylePop.addClass("lb-nt-styles");
    for (const [val, label] of [
      ["solid", __t("实线")],
      ["dashed", __t("虚线")],
    ]) {
      const opt = stylePop.createEl("button", {
        cls: "lb-nt-style-opt lb-et-style-opt",
        attr: { type: "button", "data-kind": "edgeStyle", "data-value": val, title: __t(label) },
      });
      const sample = opt.createSpan({ cls: "lb-et-line-sample" });
      sample.dataset.style = val;
      opt.createSpan({ text: __t(label) });
      opt.addEventListener("click", (e) => {
        e.stopPropagation();
        this.applyEdgePatch({ strokeStyle: val });
      });
    }

    // 4.5 层级
    const { pop: edgeLayerPop } = addPopoverItem("layer", __t("层级"), (b) => {
      b.appendChild(this.makeIcon("layer"));
    });
    edgeLayerPop.addClass("lb-nt-styles");
    for (const [op, label] of [
      ["front", __t("置于顶层")],
      ["forward", __t("上移一层")],
      ["backward", __t("下移一层")],
      ["back", __t("置于底层")],
    ]) {
      const btn = edgeLayerPop.createEl("button", {
        cls: "lb-nt-style-opt lb-nt-layer-opt",
        attr: { type: "button", "data-layer": op, title: __t(label) },
      });
      btn.createSpan({ text: __t(label) });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.closeEdgePopovers();
        this.changeLayer(op);
      });
    }

    // 5. 编辑说明
    tb.createDiv({ cls: "lb-nt-sep" });
    const labelBtn = tb.createEl("button", {
      cls: "lb-nt-btn lb-et-label-btn",
      attr: { type: "button", "data-ctl": "label", title: __t("编辑连线说明"), "aria-label": __t("编辑连线说明") },
    });
    labelBtn.createSpan({ cls: "lb-nt-glyph lb-et-label-ic", text: "Aa" });
    labelBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (this.selectedEdgeId) this.startEditLabel(this.selectedEdgeId);
    });
    this.etLabelBtn = labelBtn;
  }

  toggleEdgePopover(item) {
    const wasOpen = item.classList.contains("is-open");
    this.closeEdgePopovers();
    if (!wasOpen) {
      item.classList.add("is-open");
      this.edgePopoverOpen = true;
      window.requestAnimationFrame(() => {
        if (!item.classList.contains("is-open") || !this.edgeToolbarEl) return;
        const pop = item.querySelector(".lb-nt-pop");
        if (!pop) return;
        pop.style.setProperty("--pop-shift", "0px");
        const cr = this.contentEl.getBoundingClientRect();
        let r = pop.getBoundingClientRect();
        const overflows = r.top < cr.top + 6 || r.bottom > cr.bottom - 6;
        item.classList.toggle("is-pop-flip", overflows);
        let shift = 0;
        if (r.left < cr.left + 6) shift = cr.left + 6 - r.left;
        else if (r.right > cr.right - 6) shift = cr.right - 6 - r.right;
        if (shift) pop.style.setProperty("--pop-shift", Math.round(shift) + "px");
      });
    }
  }

  closeEdgePopovers() {
    this.edgePopoverOpen = false;
    this.edgeToolbarEl
      ?.querySelectorAll(".lb-nt-item.is-open, .lb-nt-item.is-pop-flip")
      .forEach((el) => el.classList.remove("is-open", "is-pop-flip"));
  }

  applyEdgePatch(patch) {
    const id = this.edgeToolbarEdgeId || this.selectedEdgeId;
    if (!id) return;
    const edge = this.findEdge(id);
    if (!edge) return;
    this.closeEdgePopovers();
    const clean = {};
    let changed = false;
    for (const key of Object.keys(patch)) {
      const val = patch[key];
      if (val === undefined) continue;
      if (key === "kind") {
        if (edge.kind === "line") continue;
        if (!["straight", "elbow", "curve"].includes(val)) continue;
      }
      if (key === "arrow" && !ARROWS.has(val)) continue;
      if (key === "color" && !BORDER_COLOR_IDS.has(val)) continue;
      if (key === "strokeStyle" && !EDGE_STYLES.has(val)) continue;
      clean[key] = val;
      if (edge[key] !== val) changed = true;
    }
    if (!changed) return;
    this.mutate((doc) => {
      const e = doc.edges.find((x) => x.id === id);
      if (e) Object.assign(e, clean);
    });
  }

  updateEdgeToolbar() {
    const tb = this.edgeToolbarEl;
    if (!tb) return;
    const activeInteraction =
      this.interaction &&
      ["drag", "resize", "create", "create-line", "marquee", "pan", "connect-drag", "edge-bend", "edge-reconnect"].includes(this.interaction.kind);
    let edge = null;
    if (this.loadedOnce && !activeInteraction && this.selectedEdgeId && this.selectedNodes.size === 0) {
      edge = this.findEdge(this.selectedEdgeId);
    }
    if (!edge) {
      tb.classList.remove("is-visible", "is-above");
      this.edgeToolbarEdgeId = null;
      this.closeEdgePopovers();
      return;
    }
    const prevId = this.edgeToolbarEdgeId;
    this.edgeToolbarEdgeId = edge.id;
    if (prevId !== edge.id) this.closeEdgePopovers();
    tb.classList.add("is-visible");

    const kind = edge.kind === "line" ? "line" : CONNECTOR_KINDS.has(edge.kind) ? edge.kind : "curve";
    const arrow = ARROWS.has(edge.arrow) ? edge.arrow : edge.kind === "line" ? "none" : "end";
    const color = BORDER_COLOR_IDS.has(edge.color) ? edge.color : "default";
    const strokeStyle = edge.strokeStyle === "dashed" ? "dashed" : "solid";
    tb.dataset.edgeKind = kind;
    tb.dataset.arrow = arrow;
    tb.dataset.edgeColor = color;
    tb.dataset.edgeStyle = strokeStyle;

    const isFreeLine = kind === "line";
    if (this.etKindItem) this.etKindItem.style.display = isFreeLine ? "none" : "";
    if (this.etKindSep) this.etKindSep.style.display = isFreeLine ? "none" : "";
    if (!isFreeLine && this.etKindBtn) {
      const iconName = kind === "straight" ? "connectStraight" : kind === "elbow" ? "connectElbow" : "connectCurve";
      if (this.etKindBtn.dataset.kindIcon !== iconName) {
        this.etKindBtn.replaceChildren(this.makeIcon(iconName));
        this.etKindBtn.dataset.kindIcon = iconName;
      }
    }
    if (this.etArrowBtn && this.etArrowBtn.dataset.arrowIcon !== arrow) {
      this.etArrowBtn.replaceChildren(this.buildEdgeArrowIcon(arrow));
      this.etArrowBtn.dataset.arrowIcon = arrow;
    }

    const current = { kind, arrow, edgeColor: color, edgeStyle: strokeStyle };
    tb.querySelectorAll(".lb-nt-style-opt, .lb-nt-color").forEach((btn) => {
      const k = btn.dataset.kind;
      const val = btn.dataset.value || btn.dataset.color;
      btn.classList.toggle("is-active", !!k && current[k] === val);
    });
    if (this.etLabelBtn) this.etLabelBtn.classList.toggle("has-label", !!(edge.label && edge.label.trim()));

    this.positionEdgeToolbar(edge);
  }

  positionEdgeToolbar(edgeArg) {
    const tb = this.edgeToolbarEl;
    if (!tb || !tb.classList.contains("is-visible")) return;
    const edge = edgeArg || (this.edgeToolbarEdgeId ? this.findEdge(this.edgeToolbarEdgeId) : null);
    if (!edge) {
      tb.classList.remove("is-visible");
      return;
    }
    const rec = this.edgeEls.get(edge.id);
    const mid = rec && rec.mid;
    const cr = this.contentEl.getBoundingClientRect();
    const ar = this.areaEl ? this.areaEl.getBoundingClientRect() : cr;
    if (!mid || !cr.width || !cr.height) return;
    const tw = tb.offsetWidth || 210;
    const th = tb.offsetHeight || 34;
    const margin = 8;
    const mx = ar.left - cr.left + this.tx + mid.x * this.scale;
    const my = ar.top - cr.top + this.ty + mid.y * this.scale;
    let left = mx - tw / 2;
    let top = my + 16;
    let above = false;
    if (top + th > cr.height - margin) {
      top = my - th - 16;
      above = true;
    }
    if (top < margin) {
      top = Math.min(cr.height - th - margin, my + 16);
      above = false;
    }
    left = Math.max(margin, Math.min(cr.width - tw - margin, left));
    top = Math.max(margin, Math.min(cr.height - th - margin, top));
    tb.style.left = Math.round(left) + "px";
    tb.style.top = Math.round(top) + "px";
    tb.classList.toggle("is-above", above);
  }

  /* ---------- import / export ---------- */

  async importDrawio() {
    let content = null;
    let filePath = "";
    const dialog = getElectronDialog();
    if (dialog && dialog.showOpenDialog) {
      try {
        const res = await dialog.showOpenDialog({
          title: __t("导入 draw.io 文件"),
          properties: ["openFile"],
          filters: [{ name: "draw.io", extensions: ["drawio", "xml", "svg"] }],
        });
        const fp = Array.isArray(res) ? res[0] : res.canceled ? null : res.filePaths && res.filePaths[0];
        if (!fp) return;
        const fs = require("fs");
        content = fs.readFileSync(fp, "utf8");
        filePath = fp;
      } catch (err) {
        new Notice(__t("读取 draw.io 文件失败：") + msg(err));
        return;
      }
    } else {
      content = await new Promise((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".drawio,.xml,.svg";
        input.addEventListener("change", () => {
          const f = input.files && input.files[0];
          if (!f) return resolve(null);
          filePath = f.name;
          const fr = new FileReader();
          fr.onload = () => resolve(String(fr.result || ""));
          fr.onerror = () => resolve(null);
          fr.readAsText(f);
        });
        input.click();
      });
      if (content == null) return;
    }
    await this.importDrawioContent(content, filePath);
  }

  async importDrawioContent(content, filePath) {
    try {
      const pages = await parseDrawioContent(content, filePath);
      const allNodes = [];
      const allEdges = [];
      let yShift = 0;
      for (const page of pages) {
        const dy = yShift - page.minY;
        for (const n of page.nodes) allNodes.push({ ...n, y: n.y + dy });
        for (const e of page.edges) {
          if (e.kind === "line") {
            allEdges.push({ ...e, y1: e.y1 + dy, y2: e.y2 + dy });
          } else {
            allEdges.push(e);
          }
        }
        yShift += page.maxY - page.minY + 120;
      }
      if (!allNodes.length) {
        new Notice(__t("这个 draw.io 文件里没有识别到图形"));
        return;
      }
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const n of allNodes) {
        minX = Math.min(minX, n.x);
        minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + n.w);
        maxY = Math.max(maxY, n.y + n.h);
      }
      const r = this.areaEl.getBoundingClientRect();
      const c = this.screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
      const dx = Math.round(c.x - (minX + maxX) / 2);
      const dy = Math.round(c.y - (minY + maxY) / 2);
      for (const n of allNodes) {
        n.x = Math.round(n.x + dx);
        n.y = Math.round(n.y + dy);
      }
      for (const e of allEdges) {
        if (e.kind === "line") {
          e.x1 = Math.round(e.x1 + dx);
          e.x2 = Math.round(e.x2 + dx);
          e.y1 = Math.round(e.y1 + dy);
          e.y2 = Math.round(e.y2 + dy);
        }
      }
      this.mutate((doc) => {
        for (const n of allNodes) doc.nodes.push(n);
        for (const e of allEdges) doc.edges.push(e);
      });
      this.fitView();
      new Notice(__t(`已导入 draw.io：${allNodes.length} 个图形、${allEdges.length} 条连线`, `Imported draw.io: ${allNodes.length} shapes, ${allEdges.length} connectors`));
    } catch (err) {
      new Notice(__t("导入 draw.io 失败：") + msg(err));
    }
  }

  async exportImage() {
    const base = String((this.file && this.file.basename) || __t("画板")).replace(/[\\/:*?"<>|]/g, "_");
    let target = null;
    const dialog = getElectronDialog();
    if (dialog && dialog.showSaveDialog) {
      try {
        const res = await dialog.showSaveDialog({
          title: __t("导出为图片"),
          defaultPath: base + ".png",
          filters: [{ name: __t("PNG 图片"), extensions: ["png"] }],
        });
        const fp = Array.isArray(res) ? res[0] : res.canceled ? null : res.filePath;
        if (!fp) return;
        target = /\.png$/i.test(fp) ? fp : fp + ".png";
      } catch (err) {
        new Notice(__t("打开保存对话框失败：") + msg(err));
        return;
      }
    }
    const dataUrl = this.renderBoardToPng();
    if (!dataUrl) {
      new Notice(__t("画板是空的，没有可导出的内容"));
      return;
    }
    if (target) {
      try {
        const fs = require("fs");
        const b64 = dataUrl.split(",")[1];
        fs.writeFileSync(target, Buffer.from(b64, "base64"));
        new Notice(__t("已导出图片：") + target);
      } catch (err) {
        new Notice(__t("导出图片失败：") + msg(err));
      }
      return;
    }
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = base + ".png";
    document.body.appendChild(a);
    a.click();
    a.remove();
    new Notice(__t("已导出到默认下载目录"));
  }

  renderBoardToPng() {
    const nodes = this.doc.nodes;
    const edges = this.doc.edges;
    if (!nodes.length && !edges.length) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w);
      maxY = Math.max(maxY, n.y + n.h);
    }
    for (const e of edges) {
      if (e.kind !== "line") continue;
      for (const p of [{ x: e.x1, y: e.y1 }, { x: e.x2, y: e.y2 }]) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      }
    }
    if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 100; maxY = 100; }
    const pad = 64;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    const viewW = Math.max(1, maxX - minX);
    const viewH = Math.max(1, maxY - minY);
    let scale = 2;
    const MAX_DIM = 8192;
    const big = Math.max(viewW, viewH);
    if (big * scale > MAX_DIM) scale = Math.min(scale, MAX_DIM / big);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(viewW * scale));
    canvas.height = Math.max(1, Math.ceil(viewH * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const areaCs = getComputedStyle(this.areaEl);
    const bg = areaCs.backgroundColor || "#ffffff";
    const defaultFont = areaCs.fontFamily || "sans-serif";
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scale, scale);
    ctx.translate(-minX, -minY);

    // frames (background first)
    for (const node of nodes) {
      if (node.type !== "frame") continue;
      const el = this.nodeEls.get(node.id);
      const bodyEl = el ? el.querySelector(".lb-frame-body") : null;
      const labelEl = el ? el.querySelector(".lb-frame-label") : null;
      const bcs = bodyEl ? getComputedStyle(bodyEl) : null;
      const lcs = labelEl ? getComputedStyle(labelEl) : null;
      pngRoundRect(ctx, node.x, node.y, node.w, node.h, 10);
      ctx.fillStyle = bcs ? bcs.backgroundColor : "#f7f8fa";
      ctx.fill();
      ctx.strokeStyle = bcs ? bcs.borderTopColor : "#d0d5dd";
      ctx.lineWidth = 1;
      ctx.stroke();
      const title = node.text || __t("分区");
      const fs = lcs ? parseFloat(lcs.fontSize) || 12 : 12;
      const fw = lcs ? lcs.fontWeight : "500";
      const ff = lcs ? lcs.fontFamily : defaultFont;
      ctx.font = `${fw} ${fs}px ${ff}`;
      const tw = Math.min(node.w, Math.max(36, ctx.measureText(title).width + 17));
      const lx = node.x;
      const ly = node.y - 26;
      pngRoundRect(ctx, lx, ly, tw, 22, 6);
      ctx.fillStyle = lcs ? lcs.backgroundColor : "#f2f4f7";
      ctx.fill();
      ctx.strokeStyle = lcs ? lcs.borderTopColor : "#d0d5dd";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.save();
      pngRoundRect(ctx, lx, ly, tw, 22, 6);
      ctx.clip();
      ctx.fillStyle = lcs ? lcs.color : "#667085";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(title, lx + 8, ly + 12);
      ctx.restore();
    }

    // edges
    const map = this.nodeMap();
    for (const edge of edges) {
      const geo = edgeGeometry(edge, map);
      if (!geo) continue;
      const els = this.edgeEls.get(edge.id);
      const pathEl = els && els.path;
      const stroke = pathEl ? getComputedStyle(pathEl).stroke : "#98a2b3";
      ctx.strokeStyle = stroke;
      ctx.fillStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.setLineDash(edge.strokeStyle === "dashed" ? [6, 5] : []);
      ctx.stroke(new Path2D(geo.d));
      ctx.setLineDash([]);
      if (edge.arrow === "end" || edge.arrow === "both") {
        ctx.fill(new Path2D(arrowPath(geo.p1, geo.endTravel)));
      }
      if (edge.arrow === "both") {
        ctx.fill(new Path2D(arrowPath(geo.p0, { x: -geo.startTravel.x, y: -geo.startTravel.y })));
      }
      if (edge.label) {
        const labelEl = els && els.labelEl;
        const lcs = labelEl ? getComputedStyle(labelEl) : null;
        ctx.font = lcs
          ? `${lcs.fontWeight} ${lcs.fontSize} ${lcs.fontFamily}`
          : `13px ${defaultFont}`;
        const tw = ctx.measureText(edge.label).width;
        const m = geo.mid;
        ctx.fillStyle = bg;
        ctx.fillRect(m.x - tw / 2 - 4, m.y - 9, tw + 8, 18);
        ctx.fillStyle = lcs ? lcs.fill : "#667085";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(edge.label, m.x, m.y);
      }
    }

    // nodes
    for (const node of nodes) {
      if (node.type === "frame") continue;
      const el = this.nodeEls.get(node.id);
      if (!el) continue;
      const x = node.x, y = node.y, w = node.w, h = node.h;
      if (node.type === "note") {
        this.drawNoteCardPng(ctx, node, el, bg, defaultFont);
        continue;
      }
      const isSwim = isSwimlaneShape(node.shape);
      const partsForNode = shapePartsForNode(node);
      if (partsForNode) {
        const geoEl =
          el.querySelector(".lb-shape-svg .lb-shape-geo:not([data-swim-head])") || el.querySelector(".lb-shape-geo");
        const cs = geoEl ? getComputedStyle(geoEl) : null;
        const avg = Math.max(0.01, (w + h) / 200);
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(w / 100, h / 100);
        ctx.lineWidth = 1.5 / avg;
        ctx.lineJoin = "round";
        for (const part of partsForNode) {
          const path2d = new Path2D(part.d);
          if (part.head) {
            const headFill = cs ? cs.fill : bg;
            if (headFill && headFill !== "none") {
              ctx.fillStyle = headFill;
              ctx.fill(path2d);
            }
            ctx.save();
            ctx.globalAlpha = 0.08;
            ctx.fillStyle = cs ? cs.stroke : "#98a2b3";
            ctx.fill(path2d);
            ctx.restore();
            continue;
          }
          if (part.fill !== false) {
            const fillCol = part.solid ? (cs ? cs.stroke : "#98a2b3") : cs ? cs.fill : bg;
            if (fillCol && fillCol !== "none") {
              ctx.fillStyle = fillCol;
              ctx.fill(path2d);
            }
          }
          if (node.strokeStyle !== "none") {
            ctx.strokeStyle = cs ? cs.stroke : "#98a2b3";
            const dash = node.strokeStyle === "dashed" ? [6 / avg, 4 / avg] : part.dash ? [4 / avg, 3 / avg] : [];
            ctx.setLineDash(dash);
            ctx.stroke(path2d);
          }
        }
        ctx.restore();
      } else {
        const box = el.querySelector(".lb-shape-box");
        const cs = box ? getComputedStyle(box) : null;
        const radius = node.shape === "pill" ? h / 2 : node.shape === "note" ? 4 : 8;
        pngRoundRect(ctx, x, y, w, h, radius);
        ctx.fillStyle = cs ? cs.backgroundColor : bg;
        ctx.fill();
        if (node.strokeStyle !== "none") {
          ctx.strokeStyle = cs ? cs.borderTopColor : "#98a2b3";
          ctx.lineWidth = 1.5;
          ctx.setLineDash(node.strokeStyle === "dashed" ? [6, 4] : []);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      if (isSwim) {
        const count = laneCountOf(node) || 1;
        const titles = laneTitlesOf(node);
        const heads = el.querySelectorAll(".lb-lane-head");
        const headerTop = y + h * 0.03;
        const headerH = h * 0.2;
        const cellW = (w * 0.94) / count;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < count; i += 1) {
          const raw = titles[i] && titles[i].trim() ? titles[i] : __t(`泳道 ${i + 1}`, `Lane ${i + 1}`);
          const titleEl = heads[i] ? heads[i].querySelector(".lb-lane-title") : null;
          const st = titleEl ? getComputedStyle(titleEl) : null;
          ctx.font = st ? `${st.fontWeight} ${st.fontSize} ${st.fontFamily}` : `600 13px ${defaultFont}`;
          ctx.fillStyle = st ? st.color : "#333";
          const cx = x + w * (0.03 + (0.94 * (i + 0.5)) / count);
          const cy = headerTop + headerH / 2;
          ctx.fillText(raw, cx, cy, Math.max(8, cellW - 12));
        }
        continue;
      }
      const textEl = el.querySelector(".lb-node-text");
      const tcs = textEl ? getComputedStyle(textEl) : null;
      const fontSize = tcs ? parseFloat(tcs.fontSize) || 14 : 14;
      const fontWeight = tcs ? tcs.fontWeight : "500";
      const fontFamily = tcs ? tcs.fontFamily : defaultFont;
      const color = tcs ? tcs.color : "#333";
      ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      const padX = node.shape === "pill" ? 24 : node.shape === "diamond" ? 26 : node.shape === "note" ? 14 : node.shape === "text" ? 6 : 12;
      const padY = node.shape === "diamond" ? 18 : node.shape === "note" ? 12 : node.shape === "text" ? 4 : 10;
      const isLifeline = node.shape === "seqlifeline";
      const isActor = node.shape === "seqactor";
      const alignLeft = node.shape === "note" || node.shape === "text";
      const maxW = Math.max(10, w - padX * 2);
      const lines = wrapCanvasText(ctx, node.text || "", maxW);
      const lh = fontSize * 1.5;
      const innerEl = el.querySelector(".lb-text-inner");
      const ics = innerEl ? getComputedStyle(innerEl) : null;
      const textBgColor = ics ? ics.backgroundColor : "";
      const hasTextBg = !!textBgColor && textBgColor !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(textBgColor);
      const blockH = lines.length * lh;
      const textTop =
        isLifeline || node.shape === "text"
          ? y + padY
          : isActor
            ? y + h - padY - blockH
            : y + h / 2 - blockH / 2;
      if (hasTextBg && lines.length) {
        let twMax = 0;
        for (const line of lines) twMax = Math.max(twMax, ctx.measureText(line).width);
        const bw = twMax + 8;
        const bh = lines.length * lh + 4;
        const bx = alignLeft ? x + padX - 4 : x + w / 2 - bw / 2;
        const by = alignLeft ? textTop - 2 : textTop - 2;
        pngRoundRect(ctx, bx, by, bw, bh, 4);
        ctx.fillStyle = textBgColor;
        ctx.fill();
        ctx.fillStyle = color;
      }
      if (alignLeft) {
        ctx.textAlign = "left";
        let ty = textTop + lh / 2;
        for (const line of lines) {
          if (ty > y + h - padY) break;
          ctx.fillText(line, x + padX, ty);
          ty += lh;
        }
      } else {
        ctx.textAlign = "center";
        let ty = textTop + lh / 2;
        for (const line of lines) {
          ctx.fillText(line, x + w / 2, ty);
          ty += lh;
        }
      }
    }
    return canvas.toDataURL("image/png");
  }

  drawNoteCardPng(ctx, node, el, bg, defaultFont) {
    const x = node.x, y = node.y, w = node.w, h = node.h;
    const cs = getComputedStyle(el);
    pngRoundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = cs.backgroundColor || bg;
    ctx.fill();
    if (node.strokeStyle !== "none") {
      ctx.strokeStyle = cs.borderTopColor || "#d0d5dd";
      ctx.lineWidth = 1.5;
      ctx.setLineDash(node.strokeStyle === "dashed" ? [6, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const headEl = el.querySelector(".lb-note-head");
    const nameEl = el.querySelector(".lb-note-name");
    const headH = headEl ? headEl.offsetHeight || 32 : 32;
    if (node.strokeStyle !== "none") {
      ctx.strokeStyle = cs.borderTopColor || "#d0d5dd";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 1, y + headH);
      ctx.lineTo(x + w - 1, y + headH);
      ctx.stroke();
    }
    ctx.save();
    pngRoundRect(ctx, x, y, w, h, 10);
    ctx.clip();
    const hcs = nameEl ? getComputedStyle(nameEl) : null;
    ctx.font = hcs
      ? `${hcs.fontWeight} ${hcs.fontSize} ${hcs.fontFamily}`
      : `12px ${defaultFont}`;
    ctx.fillStyle = hcs ? hcs.color : "#667085";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const title = nameEl ? nameEl.textContent || "" : "";
    ctx.fillText(title, x + 12, y + headH / 2, w - 24);
    const bodyEl = el._noteBody;
    const bodyText = bodyEl ? String(bodyEl.innerText || bodyEl.textContent || "").trim() : "";
    const bcs = bodyEl ? getComputedStyle(bodyEl) : null;
    const fontSize = 13;
    ctx.font = `${bcs ? bcs.fontWeight : 400} ${fontSize}px ${bcs ? bcs.fontFamily : defaultFont}`;
    ctx.fillStyle = bcs ? bcs.color : "#344054";
    ctx.textAlign = "left";
    const lines = wrapCanvasText(ctx, bodyText, w - 28);
    const lh = fontSize * 1.7;
    let ty = y + headH + 16 + lh / 2;
    for (const line of lines) {
      if (ty > y + h - 10) break;
      ctx.fillText(line, x + 14, ty);
      ty += lh;
    }
    ctx.restore();
  }

  /* ---------- actions ---------- */

  removeFrameKeepContent(frameId) {
    const frame = this.findNode(frameId);
    if (!frame || frame.type !== "frame") return false;
    if (this.editing && this.editing.id === frameId) this.commitTextEdit();
    this.selectedNodes.delete(frameId);
    this.mutate((doc) => {
      doc.nodes = doc.nodes.filter((n) => n.id !== frameId);
    });
    return true;
  }

  deleteSelection() {
    if (this.selectedNodes.size === 0 && !this.selectedEdgeId) return;
    const nodeIds = new Set(this.selectedNodes);
    const edgeId = this.selectedEdgeId;
    this.selectedNodes = new Set();
    this.selectedEdgeId = null;
    this.mutate((doc) => {
      doc.edges = doc.edges.filter(
        (e) => e.id !== edgeId && !nodeIds.has(e.from) && !nodeIds.has(e.to)
      );
      doc.nodes = doc.nodes.filter((n) => !nodeIds.has(n.id));
    });
  }

  copySelection() {
    const hasNodes = this.selectedNodes.size > 0;
    const edge = !hasNodes && this.selectedEdgeId ? this.findEdge(this.selectedEdgeId) : null;
    if (!hasNodes && !edge) return false;
    const nodeIds = new Set();
    if (hasNodes) {
      for (const id of this.withFrameChildren(this.selectedNodes)) nodeIds.add(id);
    } else if (edge && edge.kind !== "line") {
      nodeIds.add(edge.from);
      nodeIds.add(edge.to);
    }
    const nodes = this.doc.nodes.filter((n) => nodeIds.has(n.id)).map((n) => clone(n));
    const edges = this.doc.edges
      .filter((e) => {
        if (edge && e.id === edge.id) return true;
        if (e.kind === "line") return false;
        return nodeIds.has(e.from) && nodeIds.has(e.to);
      })
      .map((e) => clone(e));
    if (!nodes.length && !edges.length) return false;
    const payload = {
      type: "light-board-fragment",
      version: 1,
      sourcePath: this.file ? this.file.path : "",
      nodes,
      edges,
    };
    const text = JSON.stringify(payload);
    LAST_BOARD_CLIPBOARD = text;
    clipboardWriteText(text);
    return true;
  }

  cutSelection() {
    if (!this.copySelection()) return;
    if (this.selectedNodes.size === 0) {
      this.deleteSelection();
      return;
    }
    const ids = this.withFrameChildren(this.selectedNodes);
    this.selectedNodes = new Set();
    this.selectedEdgeId = null;
    this.mutate((doc) => {
      doc.edges = doc.edges.filter((e) => e.kind === "line" || (!ids.has(e.from) && !ids.has(e.to)));
      doc.nodes = doc.nodes.filter((n) => !ids.has(n.id));
    });
  }

  async pasteFromClipboard() {
    if (!this.loadedOnce || this.loadError) return false;
    let text = clipboardReadText();
    if (text == null) {
      try {
        if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.readText) {
          text = await navigator.clipboard.readText();
        }
      } catch {}
    }
    if (!text) text = LAST_BOARD_CLIPBOARD || "";
    let payload = null;
    try {
      payload = JSON.parse(text);
    } catch {}
    if (
      !payload ||
      payload.type !== "light-board-fragment" ||
      !Array.isArray(payload.nodes) ||
      !Array.isArray(payload.edges)
    ) {
      new Notice(__t("剪贴板里没有可粘贴的画板内容"));
      return false;
    }
    let cleanDoc;
    try {
      cleanDoc = parseDoc(
        JSON.stringify({ format: FORMAT, version: 1, nodes: payload.nodes, edges: payload.edges })
      );
    } catch {
      return false;
    }
    if (!cleanDoc.nodes.length && !cleanDoc.edges.length) {
      new Notice(__t("剪贴板里没有可粘贴的画板内容"));
      return false;
    }
    const idMap = new Map();
    const newNodes = cleanDoc.nodes.map((n) => {
      const c = clone(n);
      c.id = uid("n");
      idMap.set(n.id, c.id);
      return c;
    });
    const newEdges = [];
    for (const e of cleanDoc.edges) {
      const c = clone(e);
      c.id = uid("e");
      if (c.kind !== "line") {
        if (!idMap.has(e.from) || !idMap.has(e.to)) continue;
        c.from = idMap.get(e.from);
        c.to = idMap.get(e.to);
      }
      newEdges.push(c);
    }
    if (!newNodes.length && !newEdges.length) return false;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of newNodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + n.w);
      maxY = Math.max(maxY, n.y + n.h);
    }
    for (const e of newEdges) {
      if (e.kind !== "line") continue;
      minX = Math.min(minX, e.x1, e.x2);
      minY = Math.min(minY, e.y1, e.y2);
      maxX = Math.max(maxX, e.x1, e.x2);
      maxY = Math.max(maxY, e.y1, e.y2);
    }
    if (!Number.isFinite(minX)) {
      minX = 0;
      minY = 0;
      maxX = 0;
      maxY = 0;
    }
    const sameBoard = !!(payload.sourcePath && this.file && payload.sourcePath === this.file.path);
    let cx;
    let cy;
    if (sameBoard) {
      cx = (minX + maxX) / 2;
      cy = (minY + maxY) / 2;
    } else if (this.pointerWorld) {
      cx = this.pointerWorld.x;
      cy = this.pointerWorld.y;
    } else {
      const r = this.areaEl.getBoundingClientRect();
      const c = this.screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
      cx = c.x;
      cy = c.y;
    }
    if (this._pasteText !== text) {
      this._pasteText = text;
      this._pasteCount = 0;
    }
    this._pasteCount = (this._pasteCount || 0) + 1;
    const extra = sameBoard ? 28 * this._pasteCount : 24 * (this._pasteCount - 1);
    cx += extra;
    cy += extra;
    const dx = Math.round(cx - (minX + maxX) / 2);
    const dy = Math.round(cy - (minY + maxY) / 2);
    for (const n of newNodes) {
      n.x += dx;
      n.y += dy;
    }
    for (const e of newEdges) {
      if (e.kind === "line") {
        e.x1 += dx;
        e.y1 += dy;
        e.x2 += dx;
        e.y2 += dy;
      } else if (Array.isArray(e.route)) {
        e.route = e.route.map((pt) => ({ x: pt.x + dx, y: pt.y + dy }));
      }
    }
    this.mutate((doc) => {
      doc.nodes.push(...newNodes);
      doc.edges.push(...newEdges);
    });
    this.selectedNodes = new Set(newNodes.map((n) => n.id));
    this.selectedEdgeId = newEdges.length && !newNodes.length ? newEdges[0].id : null;
    this.refreshSelectionClasses();
    return true;
  }

  duplicateSelection() {
    const srcNodes = this.doc.nodes.filter((n) => this.selectedNodes.has(n.id));
    if (srcNodes.length === 0) return;
    const idMap = new Map();
    const copies = srcNodes.map((n) => {
      const c = clone(n);
      c.id = uid("n");
      c.x += 28;
      c.y += 28;
      idMap.set(n.id, c.id);
      return c;
    });
    const newEdges = [];
    for (const e of this.doc.edges) {
      if (idMap.has(e.from) && idMap.has(e.to)) {
        const c = clone(e);
        c.id = uid("e");
        c.from = idMap.get(e.from);
        c.to = idMap.get(e.to);
        if (Array.isArray(c.route)) {
          c.route = c.route.map((pt) => ({ x: pt.x + 28, y: pt.y + 28 }));
        }
        newEdges.push(c);
      }
    }
    this.mutate((doc) => {
      doc.nodes.push(...copies);
      doc.edges.push(...newEdges);
    });
    this.selectedNodes = new Set(copies.map((c) => c.id));
    this.selectedEdgeId = null;
    this.refreshSelectionClasses();
  }

  setColor(color) {
    if (this.selectedNodes.size === 0) return;
    this.mutate((doc) => {
      for (const n of doc.nodes) {
        if (!this.selectedNodes.has(n.id)) continue;
        n.color = color;
        if (n.type === "shape" && n.shape !== "text" && n.shape !== "note") {
          n.fill = color;
          n.stroke = color;
        }
      }
    });
  }

  updateEdge(id, patch) {
    const edge = this.findEdge(id);
    if (!edge) return;
    this.mutate((doc) => {
      const e = doc.edges.find((x) => x.id === id);
      if (e) Object.assign(e, patch);
    });
  }

  nudgeSelected(dx, dy) {
    if (this.selectedNodes.size === 0) return;
    const now = Date.now();
    const coalesce = now - this.lastNudgeAt < 700;
    this.lastNudgeAt = now;
    if (!coalesce) this.pushUndoSnapshot(clone(this.doc));
    this.redoStack = [];
    const moveIds = this.withFrameChildren(this.selectedNodes);
    for (const id of moveIds) {
      const n = this.findNode(id);
      if (!n) continue;
      n.x += dx;
      n.y += dy;
      this.applyNodeStyle(n);
    }
    this.updateEdgesForNodes(moveIds);
    this.updateToolbar();
    this.positionNodeToolbar();
    this.updateEdgeToolbar();
    this.dirty = true;
    this.scheduleSave();
  }

  pickNoteToInsert() {
    const files = this.app.vault
      .getFiles()
      .filter((f) => f.extension.toLowerCase() === "md")
      .sort((a, b) => a.path.localeCompare(b.path));
    if (files.length === 0) {
      new Notice(__t("库里没有 Markdown 笔记"));
      return;
    }
    new NotePickerModal(this.app, files, (file) => this.addNoteCard(file)).open();
  }

  makeFrameNode(x, y, w, h, text) {
    return {
      id: uid("n"),
      type: "frame",
      shape: "frame",
      x: Math.round(x),
      y: Math.round(y),
      w: Math.max(120, Math.round(w)),
      h: Math.max(80, Math.round(h)),
      color: "default",
      text: text || __t("分区"),
    };
  }

  insertFramePreset(preset) {
    if (!this.loadedOnce || this.loadError) return;
    if (!preset || !preset.w || !preset.h) {
      this.setTool("frame");
      return;
    }
    const r = this.areaEl.getBoundingClientRect();
    const c = this.screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
    const node = this.makeFrameNode(c.x - preset.w / 2, c.y - preset.h / 2, preset.w, preset.h, __t("分区"));
    this.mutate((doc) => doc.nodes.unshift(node));
    this.setTool("select");
    this.selectOnlyNode(node.id);
  }

  openMermaidModal() {
    if (!this.loadedOnce || this.loadError) return;
    new MermaidModal(this.app, this).open();
  }

  importMermaid(text) {
    if (!this.loadedOnce || this.loadError) throw new Error(__t("画板还没准备好"));
    const parsed = parseMermaid(text);
    if (!parsed.nodes.length) throw new Error(__t("没有解析出节点"));
    const idMap = new Map();
    const specNodes = parsed.nodes.map((n) => {
      const nid = uid("n");
      idMap.set(n.id, nid);
      return { ...n, id: nid };
    });
    const specEdges = parsed.edges
      .map((e) => ({ ...e, from: idMap.get(e.from), to: idMap.get(e.to) }))
      .filter((e) => e.from && e.to);
    const built = buildDrawDoc(
      emptyDoc(),
      { mode: "replace", nodes: specNodes, edges: specEdges, direction: parsed.direction },
      uid
    );
    const tempNodes = built.doc.nodes;
    const frames = [];
    for (const f of parsed.frames.slice().reverse()) {
      const memberIds = new Set(f.members.map((id) => idMap.get(id)).filter(Boolean));
      const members = tempNodes.filter((n) => memberIds.has(n.id));
      if (!members.length) continue;
      const box = bboxOfNodes(members);
      const pad = 24;
      frames.push({
        id: uid("n"),
        type: "frame",
        shape: "frame",
        x: Math.round(box.x - pad),
        y: Math.round(box.y - pad),
        w: Math.round(box.w + pad * 2),
        h: Math.round(box.h + pad * 2),
        color: "default",
        text: f.title || __t("分区"),
      });
    }
    const allNew = tempNodes.concat(frames);
    const newBox = bboxOfNodes(allNew);
    let dx;
    let dy;
    if (this.doc.nodes.length) {
      const eb = bboxOfNodes(this.doc.nodes);
      dx = Math.round(eb.x + eb.w + 120 - newBox.x);
      dy = Math.round(eb.y - newBox.y);
    } else {
      const r = this.areaEl.getBoundingClientRect();
      const c = this.screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
      dx = Math.round(c.x - (newBox.x + newBox.w / 2));
      dy = Math.round(c.y - (newBox.y + newBox.h / 2));
    }
    for (const n of allNew) {
      n.x += dx;
      n.y += dy;
    }
    this.mutate((doc) => {
      doc.nodes.push(...allNew);
      doc.edges.push(...built.doc.edges);
    });
    this.clearSelection();
    this.fitView();
    return {
      nodeCount: tempNodes.length,
      edgeCount: built.doc.edges.length,
      frameCount: frames.length,
      direction: parsed.direction,
    };
  }

  addNoteCard(file) {
    const r = this.areaEl.getBoundingClientRect();
    const c = this.screenToWorld(r.left + r.width / 2, r.top + r.height / 2);
    const w = 280;
    const h = 220;
    const node = {
      id: uid("n"),
      type: "note",
      shape: "note",
      x: Math.round(c.x - w / 2),
      y: Math.round(c.y - h / 2),
      w,
      h,
      color: "default",
      text: "",
      file: file.path,
    };
    this.mutate((doc) => doc.nodes.push(node));
    this.selectOnlyNode(node.id);
  }

  /* ---------- text editing ---------- */

  fitEditorVertical(ta, node, baseTop, baseBottom) {
    if (node.shape === "note" || node.shape === "text") return 0;
    const cs = getComputedStyle(ta);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const mirror = document.createElement("div");
    const ms = mirror.style;
    ms.position = "fixed";
    ms.left = "-9999px";
    ms.top = "0";
    ms.visibility = "hidden";
    ms.pointerEvents = "none";
    ms.boxSizing = "border-box";
    ms.whiteSpace = "pre-wrap";
    ms.wordBreak = "break-word";
    ms.overflowWrap = "anywhere";
    ms.width = Math.max(10, ta.clientWidth - padL - padR) + "px";
    ms.padding = "0";
    ms.margin = "0";
    ms.border = "0";
    ms.fontFamily = cs.fontFamily;
    ms.fontSize = cs.fontSize;
    ms.fontWeight = cs.fontWeight;
    ms.fontStyle = cs.fontStyle;
    ms.letterSpacing = cs.letterSpacing;
    ms.lineHeight = cs.lineHeight;
    ms.textAlign = cs.textAlign;
    mirror.textContent = ta.value.length ? ta.value : " ";
    document.body.appendChild(mirror);
    const textH = Math.ceil(mirror.getBoundingClientRect().height);
    mirror.remove();
    const avail = ta.clientHeight - baseTop - baseBottom;
    const extra = Math.max(0, Math.floor((avail - textH) / 2));
    ta.style.paddingTop = baseTop + extra + "px";
    ta.style.paddingBottom = baseBottom + "px";
    return textH;
  }

  /* ---------- swimlane lanes ---------- */

  insertLane(nodeId, atIndex) {
    if (this.editingLane) this.commitLaneEdit();
    const node = this.findNode(nodeId);
    if (!node || !isSwimlaneShape(node.shape)) return false;
    const count = laneCountOf(node);
    if (count >= MAX_LANES) {
      new Notice(__t(`最多支持 ${MAX_LANES} 条泳道`, `Up to ${MAX_LANES} lanes`));
      return false;
    }
    const titles = laneTitlesOf(node).map((s) => s || "");
    const at =
      atIndex == null || !Number.isFinite(Number(atIndex))
        ? count
        : Math.max(0, Math.min(count, Math.round(Number(atIndex))));
    titles.splice(at, 0, "");
    this.mutate((doc) => {
      const n = doc.nodes.find((x) => x.id === nodeId);
      if (!n) return;
      n.lanes = count + 1;
      n.laneTitles = titles;
      syncSwimlaneText(n);
    });
    this.selectOnlyNode(nodeId);
    this.setActiveLane(nodeId, at);
    this.startEditLaneTitle(nodeId, at, { selectAll: true });
    return true;
  }

  removeLane(nodeId, atIndex) {
    if (this.editingLane) this.commitLaneEdit();
    const node = this.findNode(nodeId);
    if (!node || !isSwimlaneShape(node.shape)) return false;
    const count = laneCountOf(node);
    if (count <= 1) {
      new Notice(__t("至少保留 1 条泳道", "Keep at least one lane"));
      return false;
    }
    const idx =
      atIndex == null || !Number.isFinite(Number(atIndex))
        ? count - 1
        : Math.max(0, Math.min(count - 1, Math.round(Number(atIndex))));
    const titles = laneTitlesOf(node).map((s) => s || "");
    titles.splice(idx, 1);
    this.mutate((doc) => {
      const n = doc.nodes.find((x) => x.id === nodeId);
      if (!n) return;
      n.lanes = count - 1;
      n.laneTitles = titles;
      syncSwimlaneText(n);
    });
    this.selectOnlyNode(nodeId);
    this.setActiveLane(nodeId, Math.max(0, Math.min(count - 2, idx)));
    return true;
  }

  startEditLaneTitle(nodeId, index, opts) {
    if (this.editing) this.commitTextEdit();
    if (this.editingLabel) this.commitLabelEdit();
    if (this.editingLane) this.commitLaneEdit();
    const node = this.findNode(nodeId);
    if (!node || node.type !== "shape" || !isSwimlaneShape(node.shape)) return;
    const count = laneCountOf(node);
    const idx = Math.max(0, Math.min(count - 1, Math.round(Number(index) || 0)));
    this.selectOnlyNode(nodeId);
    this.setActiveLane(nodeId, idx);
    const el = this.nodeEls.get(nodeId);
    const head = el ? el.querySelector(`.lb-lane-head[data-lane="${idx}"]`) : null;
    if (!head) return;
    el.classList.add("is-lane-editing");
    const titles = laneTitlesOf(node);
    const orig = titles[idx] || "";
    const input = document.createElement("input");
    input.className = "lb-lane-input";
    input.type = "text";
    input.value = orig;
    input.placeholder = __t(`泳道 ${idx + 1}`, `Lane ${idx + 1}`);
    input.spellcheck = false;
    input.setAttribute("aria-label", __t(`泳道 ${idx + 1} 标题`, `Lane ${idx + 1} title`));
    head.appendChild(input);
    const titleEl = head.querySelector(".lb-lane-title");
    if (titleEl) titleEl.style.visibility = "hidden";
    this.editingLane = { nodeId, index: idx, input, orig, titleEl };
    this.setEditingHint(__t("Enter 完成 · Esc 取消"));
    input.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    input.addEventListener("dblclick", (ev) => ev.stopPropagation());
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.cancelLaneEdit();
        this.areaEl?.focus({ preventScroll: true });
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        this.commitLaneEdit();
        this.areaEl?.focus({ preventScroll: true });
      }
    });
    input.addEventListener("blur", () => this.commitLaneEdit());
    window.requestAnimationFrame(() => {
      if (!input.isConnected) return;
      input.focus({ preventScroll: true });
      if (!opts || opts.selectAll !== false) input.select();
      else input.setSelectionRange(input.value.length, input.value.length);
    });
  }

  cancelLaneEdit() {
    const ed = this.editingLane;
    if (!ed) return;
    this.editingLane = null;
    this.setEditingHint(null);
    ed.input.remove();
    if (ed.titleEl) ed.titleEl.style.visibility = "";
    const el = this.nodeEls.get(ed.nodeId);
    if (el) el.classList.remove("is-lane-editing");
  }

  commitLaneEdit() {
    const ed = this.editingLane;
    if (!ed) return;
    this.editingLane = null;
    this.setEditingHint(null);
    const val = ed.input.value.trim();
    ed.input.remove();
    if (ed.titleEl) ed.titleEl.style.visibility = "";
    const el = this.nodeEls.get(ed.nodeId);
    if (el) el.classList.remove("is-lane-editing");
    if (val === ed.orig) return;
    const node = this.findNode(ed.nodeId);
    if (!node || !isSwimlaneShape(node.shape)) return;
    const count = laneCountOf(node);
    const titles = laneTitlesOf(node).map((s) => s || "");
    while (titles.length < count) titles.push("");
    titles[ed.index] = val;
    this.pushUndoSnapshot(clone(this.doc));
    this.redoStack = [];
    this.lastNudgeAt = 0;
    node.laneTitles = titles;
    syncSwimlaneText(node);
    this.refreshNodeText(node.id);
    this.dirty = true;
    this.scheduleSave();
    this.updateToolbar();
    this.updateNodeToolbar();
  }

  startEditText(nodeId, opts) {
    if (this.editing) this.commitTextEdit();
    const rawNode = this.findNode(nodeId);
    if (rawNode && rawNode.type === "shape" && isSwimlaneShape(rawNode.shape)) {
      const idx = this.activeLane && this.activeLane.nodeId === nodeId ? this.activeLane.index : 0;
      this.startEditLaneTitle(nodeId, idx, opts);
      return;
    }
    const node = this.findNode(nodeId);
    if (!node || node.type !== "shape") return;
    const el = this.nodeEls.get(nodeId);
    if (!el || el.querySelector(".lb-text-editor")) return;
    this.selectOnlyNode(nodeId);
    const ta = document.createElement("textarea");
    ta.className = "lb-text-editor";
    ta.value = node.text || "";
    ta.spellcheck = false;
    ta.rows = 1;
    el.classList.add("is-editing");
    el.appendChild(ta);
    const cs0 = getComputedStyle(ta);
    const baseTop = parseFloat(cs0.paddingTop) || 0;
    const baseBottom = parseFloat(cs0.paddingBottom) || 0;
    ta.style.paddingTop = baseTop + "px";
    ta.style.paddingBottom = baseBottom + "px";
    this.editing = { id: nodeId, ta, orig: node.text || "" };
    this.setEditingHint(__t("Enter 换行 · ⌘/Ctrl+Enter 完成 · Esc 取消"));
    const refit = () => this.fitEditorVertical(ta, node, baseTop, baseBottom);
    ta.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    ta.addEventListener("dblclick", (ev) => ev.stopPropagation());
    ta.addEventListener("input", refit);
    ta.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.finishTextEdit(false);
        this.areaEl?.focus({ preventScroll: true });
      } else if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
        ev.preventDefault();
        this.finishTextEdit(true);
        this.areaEl?.focus({ preventScroll: true });
      }
    });
    ta.addEventListener("blur", () => this.finishTextEdit(true));
    window.requestAnimationFrame(() => {
      if (!ta.isConnected) return;
      refit();
      ta.focus({ preventScroll: true });
      const selectAll = !opts || opts.selectAll !== false;
      if (selectAll) ta.select();
      else {
        const len = ta.value.length;
        ta.setSelectionRange(len, len);
      }
    });
  }

  setEditingHint(text) {
    if (!this.hintEl) return;
    const def =
      __t("空格 / 抓手 平移 · ⌘/Ctrl+滚轮 缩放 · 双击编辑 · 悬停/拖动蓝点连线");
    this.hintEl.setText(text || def);
  }

  commitTextEdit() {
    if (this.editing) this.finishTextEdit(true);
  }

  finishTextEdit(commit) {
    const ed = this.editing;
    if (!ed) return;
    this.editing = null;
    this.setEditingHint(null);
    const { id, ta, orig } = ed;
    const val = ta.value;
    const node = this.findNode(id);
    ta.remove();
    const el = this.nodeEls.get(id);
    if (el) el.classList.remove("is-editing");
    if (!commit || !node) {
      this.refreshNodeText(id);
      this.updateNodeToolbar();
      return;
    }
    if (val === orig) {
      this.refreshNodeText(id);
      this.updateNodeToolbar();
      return;
    }
    this.pushUndoSnapshot(clone(this.doc));
    this.redoStack = [];
    this.lastNudgeAt = 0;
    node.text = val;
    this.refreshNodeText(id);
    this.autoGrowTextNode(node);
    this.dirty = true;
    this.scheduleSave();
    this.updateToolbar();
    this.updateNodeToolbar();
  }

  /* ---------- label editing ---------- */

  startEditFrameTitle(nodeId, opts) {
    if (this.editingLabel) this.commitLabelEdit();
    if (this.editingLane) this.commitLaneEdit();
    const node = this.findNode(nodeId);
    if (!node || node.type !== "frame") return;
    this.selectOnlyNode(nodeId);
    const input = document.createElement("input");
    input.className = "lb-label-input lb-frame-title-input";
    input.type = "text";
    input.value = node.text || __t("分区");
    input.placeholder = __t("分区");
    input.style.left = node.x + "px";
    input.style.top = node.y - 27 + "px";
    this.worldEl.appendChild(input);
    this.editingLabel = { frameId: nodeId, input, orig: node.text || __t("分区") };
    this.setEditingHint(__t("Enter 完成 · Esc 取消"));
    input.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    input.addEventListener("dblclick", (ev) => ev.stopPropagation());
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.cancelLabelEdit();
        this.areaEl?.focus({ preventScroll: true });
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        this.commitLabelEdit();
        this.areaEl?.focus({ preventScroll: true });
      }
    });
    input.addEventListener("blur", () => this.commitLabelEdit());
    window.requestAnimationFrame(() => {
      if (!input.isConnected) return;
      input.focus({ preventScroll: true });
      if (!opts || opts.selectAll !== false) input.select();
      else input.setSelectionRange(input.value.length, input.value.length);
    });
  }

  startEditLabel(edgeId) {
    if (this.editingLabel) this.commitLabelEdit();
    const edge = this.findEdge(edgeId);
    const els = this.edgeEls.get(edgeId);
    if (!edge || !els || !els.mid) return;
    this.selectOnlyEdge(edgeId);
    const input = document.createElement("input");
    input.className = "lb-label-input";
    input.type = "text";
    input.value = edge.label || "";
    input.style.left = els.mid.x + "px";
    input.style.top = els.mid.y + "px";
    this.worldEl.appendChild(input);
    this.editingLabel = { edgeId, input, orig: edge.label || "" };
    this.setEditingHint(__t("Enter 完成 · Esc 取消"));
    input.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    input.addEventListener("dblclick", (ev) => ev.stopPropagation());
    input.addEventListener("keydown", (ev) => {
      ev.stopPropagation();
      if (ev.isComposing || ev.keyCode === 229) return;
      if (ev.key === "Escape") {
        ev.preventDefault();
        this.cancelLabelEdit();
        this.areaEl?.focus({ preventScroll: true });
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        this.commitLabelEdit();
        this.areaEl?.focus({ preventScroll: true });
      }
    });
    input.addEventListener("blur", () => this.commitLabelEdit());
    window.requestAnimationFrame(() => {
      if (input.isConnected) {
        input.focus({ preventScroll: true });
        input.select();
      }
    });
  }

  cancelLabelEdit() {
    const ed = this.editingLabel;
    if (!ed) return;
    this.editingLabel = null;
    this.setEditingHint(null);
    ed.input.remove();
  }

  commitLabelEdit() {
    const ed = this.editingLabel;
    if (!ed) return;
    this.editingLabel = null;
    this.setEditingHint(null);
    if (ed.frameId) {
      const raw = ed.input.value.trim();
      ed.input.remove();
      const node = this.findNode(ed.frameId);
      if (!node || node.type !== "frame") return;
      const val = raw || __t("分区");
      if (val === ed.orig) return;
      this.pushUndoSnapshot(clone(this.doc));
      this.redoStack = [];
      node.text = val;
      this.dirty = true;
      this.scheduleSave();
      this.refreshNodeText(ed.frameId);
      this.updateToolbar();
      return;
    }
    const val = ed.input.value.trim();
    ed.input.remove();
    if (val === ed.orig) return;
    this.updateEdge(ed.edgeId, { label: val });
  }

  /* ---------- connect ---------- */

  setSnap(nodeId, side) {
    if (this.snapEl) {
      this.snapEl.classList.remove("is-snap");
      this.snapEl = null;
    }
    if (!nodeId || !side) return;
    const el = this.nodeEls.get(nodeId);
    const anchor = el ? el.querySelector(`.lb-anchor[data-side="${side}"]`) : null;
    if (anchor) {
      anchor.classList.add("is-snap");
      this.snapEl = anchor;
    }
  }

  ensurePreview() {
    if (this.previewEl) return this.previewEl;
    const p = document.createElementNS(SVG_NS, "path");
    p.classList.add("lb-edge-preview");
    this.svgEl.appendChild(p);
    this.previewEl = p;
    return p;
  }

  updateLinePreview(cur) {
    const it = this.interaction;
    if (!it || it.kind !== "create-line") return;
    const p = this.ensurePreview();
    p.setAttribute(
      "d",
      `M ${fmt(it.start.x)} ${fmt(it.start.y)} L ${fmt(cur.x)} ${fmt(cur.y)}`
    );
  }

  finishCreateLine(it) {
    this.clearLinePreview();
    const dx = it.cur.x - it.start.x;
    const dy = it.cur.y - it.start.y;
    if (Math.hypot(dx * this.scale, dy * this.scale) < 10) return;
    const edge = {
      id: uid("e"),
      kind: "line",
      arrow: "none",
      label: "",
      x1: Math.round(it.start.x),
      y1: Math.round(it.start.y),
      x2: Math.round(it.cur.x),
      y2: Math.round(it.cur.y),
    };
    this.mutate((doc) => doc.edges.push(edge));
    this.selectOnlyEdge(edge.id);
    this.setTool("select");
  }

  startConnectFromAnchor(nodeId, side, startX, startY) {
    if (this.editing) this.commitTextEdit();
    if (this.editingLabel) this.commitLabelEdit();
    if (this.editingLane) this.commitLaneEdit();
    this.connectSource = { id: nodeId, side, byHandle: true };
    this.areaEl.addClass("is-connecting");
    this.interaction = { kind: "connect-drag", nodeId, side, startX: startX || 0, startY: startY || 0, moved: false };
  }

  connectPathD(kind, p0, p1, fromSide, toSide) {
    if (kind === "straight") {
      return `M ${fmt(p0.x)} ${fmt(p0.y)} L ${fmt(p1.x)} ${fmt(p1.y)}`;
    }
    if (kind === "elbow") {
      return roundedPath(simplifyPoints(elbowPoints(p0, fromSide, p1, toSide, 22)), 10);
    }
    const n0 = NORMAL[fromSide];
    const n1 = NORMAL[toSide];
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const k = Math.max(28, Math.min(dist * 0.5, 180));
    const c1 = { x: p0.x + n0.x * k, y: p0.y + n0.y * k };
    const c2 = { x: p1.x + n1.x * k, y: p1.y + n1.y * k };
    return `M ${fmt(p0.x)} ${fmt(p0.y)} C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(p1.x)} ${fmt(p1.y)}`;
  }

  /* ---------- edge endpoint reconnect ---------- */

  resolveReconnectTarget(edge, it, pt) {
    if (edge.kind === "line") return null;
    const node = this.hitTestNode(pt, it.fixedNodeId);
    if (!node) return null;
    return { node, side: nearestSide(node, pt) };
  }

  updateReconnectPreview(it, pt) {
    const edge = this.findEdge(it.edgeId);
    if (!edge) return;
    if (edge.kind === "line") {
      const fixed =
        it.end === "to"
          ? { x: num(edge.x1, 0), y: num(edge.y1, 0) }
          : { x: num(edge.x2, 0), y: num(edge.y2, 0) };
      const p0 = it.end === "to" ? fixed : pt;
      const p1 = it.end === "to" ? pt : fixed;
      this.ensurePreview().setAttribute("d", `M ${fmt(p0.x)} ${fmt(p0.y)} L ${fmt(p1.x)} ${fmt(p1.y)}`);
      return;
    }
    const map = this.nodeMap();
    const fixedNode = map.get(it.fixedNodeId);
    if (!fixedNode) return;
    const end = it.end;
    const fixedSide = end === "from" ? it.toSide : it.fromSide;
    const fixedP = anchorPoint(fixedNode, fixedSide);
    const target = this.resolveReconnectTarget(edge, it, pt);
    if (it.hoverNodeId && it.hoverNodeId !== (target && target.node.id)) {
      this.nodeEls.get(it.hoverNodeId)?.classList.remove("is-anchor-active");
    }
    if (target) {
      this.setSnap(target.node.id, target.side);
      this.nodeEls.get(target.node.id)?.classList.add("is-anchor-active");
      it.hoverNodeId = target.node.id;
      it.targetId = target.node.id;
      it.targetSide = target.side;
    } else {
      this.setSnap(null, null);
      it.hoverNodeId = null;
      it.targetId = null;
      it.targetSide = null;
    }
    let candidate;
    let nodes = map;
    if (target) {
      candidate = {
        ...it.baseEdge,
        fromSide: it.fromSide,
        toSide: it.toSide,
        [end]: target.node.id,
        [end + "Side"]: target.side,
      };
    } else {
      const n = unit(fixedP.x - pt.x, fixedP.y - pt.y, { x: 1, y: 0 });
      const cursorSide =
        Math.abs(n.x) >= Math.abs(n.y) ? (n.x >= 0 ? "right" : "left") : (n.y >= 0 ? "bottom" : "top");
      nodes = new Map(map);
      nodes.set("__lb_reconnect__", { id: "__lb_reconnect__", x: pt.x, y: pt.y, w: 0, h: 0 });
      candidate = {
        ...it.baseEdge,
        fromSide: it.fromSide,
        toSide: it.toSide,
        [end]: "__lb_reconnect__",
        [end + "Side"]: cursorSide,
      };
    }
    delete candidate.route;
    const geo = edgeGeometry(candidate, nodes);
    if (geo) this.ensurePreview().setAttribute("d", geo.d);
  }

  finishReconnectDrag() {
    this.areaEl?.removeClass("is-connecting");
    this.clearLinePreview();
    this.setSnap(null, null);
    this.nodeEls.forEach((el) => el.classList.remove("is-anchor-active"));
  }

  clearHoverSuggestion() {
    if (this.suggestLineEl) {
      this.suggestLineEl.remove();
      this.suggestLineEl = null;
    }
    if (this.suggestGhostEl) {
      this.suggestGhostEl.remove();
      this.suggestGhostEl = null;
    }
    if (this.suggestAnchorEl) {
      this.suggestAnchorEl.classList.remove("is-suggest-trigger");
      this.suggestAnchorEl = null;
    }
    this.hoverSuggestion = null;
  }

  clearGhostForHoverSuggestion() {
    if (this.suggestLineEl) {
      this.suggestLineEl.remove();
      this.suggestLineEl = null;
    }
    if (this.suggestGhostEl) {
      this.suggestGhostEl.remove();
      this.suggestGhostEl = null;
    }
    if (this.suggestAnchorEl) {
      this.suggestAnchorEl.classList.remove("is-suggest-trigger");
      this.suggestAnchorEl = null;
    }
  }

  showHoverSuggestion(nodeId, side) {
    if (!this.loadedOnce || this.tool !== "select" || this.editing || this.editingLabel || this.editingLane) {
      this.clearHoverSuggestion();
      return;
    }
    if (this.hoverSuggestion && this.hoverSuggestion.nodeId === nodeId && this.hoverSuggestion.side === side) return;
    const src = this.findNode(nodeId);
    if (!src || !SIDES.includes(side)) {
      this.clearHoverSuggestion();
      return;
    }
    this.clearHoverSuggestion();
    const gap = 64;
    const w = src.w;
    const h = src.h;
    let gx = src.x;
    let gy = src.y;
    if (side === "right") gx = src.x + src.w + gap;
    else if (side === "left") gx = src.x - w - gap;
    else if (side === "bottom") gy = src.y + src.h + gap;
    else if (side === "top") gy = src.y - h - gap;
    gx = Math.round(gx);
    gy = Math.round(gy);
    const toSide = { top: "bottom", bottom: "top", left: "right", right: "left" }[side];
    const kind = this.connectKind || "curve";

    const ghostNode = {
      id: "__lb_suggest__",
      type: src.type,
      shape: src.shape,
      x: gx,
      y: gy,
      w,
      h,
      color: src.color,
      text: "",
    };
    for (const key of ["fill", "stroke", "strokeStyle", "textColor", "textBg", "file"]) {
      if (src[key] !== undefined) ghostNode[key] = src[key];
    }
    const ghostEl = this.createNodeEl(ghostNode);
    ghostEl.classList.add("lb-connect-ghost");
    ghostEl.dataset.id = "__lb_suggest__";
    ghostEl.setAttribute("aria-hidden", "true");
    this.nodesLayerEl.appendChild(ghostEl);
    this.suggestGhostEl = ghostEl;

    const p0 = anchorPoint(src, side);
    const p1 = anchorPoint({ x: gx, y: gy, w, h }, toSide);
    const path = document.createElementNS(SVG_NS, "path");
    path.classList.add("lb-edge-preview", "lb-suggest-line");
    path.setAttribute("d", this.connectPathD(kind, p0, p1, side, toSide));
    this.svgEl.appendChild(path);
    this.suggestLineEl = path;

    const srcEl = this.nodeEls.get(nodeId);
    const anchorEl = srcEl ? srcEl.querySelector(`.lb-anchor[data-side="${side}"]`) : null;
    if (anchorEl) {
      anchorEl.classList.add("is-suggest-trigger");
      this.suggestAnchorEl = anchorEl;
    }
    this.hoverSuggestion = {
      nodeId,
      side,
      toSide,
      kind,
      ghostNode: { ...ghostNode },
      p0,
      p1,
      ghostRect: { x: gx, y: gy, w, h },
    };
  }

  isPointInSuggestionZone(clientX, clientY) {
    const sug = this.hoverSuggestion;
    if (!sug) return false;
    const pt = this.screenToWorld(clientX, clientY);
    const inflate = 12 / this.scale;
    const g = sug.ghostRect;
    if (
      pt.x >= g.x - inflate &&
      pt.x <= g.x + g.w + inflate &&
      pt.y >= g.y - inflate &&
      pt.y <= g.y + g.h + inflate
    ) {
      return true;
    }
    const ax = sug.p0.x;
    const ay = sug.p0.y;
    const bx = sug.p1.x;
    const by = sug.p1.y;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = clamp(((pt.x - ax) * dx + (pt.y - ay) * dy) / len2, 0, 1);
    const cx = ax + dx * t;
    const cy = ay + dy * t;
    return Math.hypot(pt.x - cx, pt.y - cy) * this.scale <= 18;
  }

  updateHoverSuggestionFromEvent(e) {
    if (!this.loadedOnce || this.tool !== "select" || this.editing || this.editingLabel || this.editingLane) {
      this.clearHoverSuggestion();
      return;
    }
    const t = e.target;
    const anchorEl = t && t.closest ? t.closest(".lb-anchor") : null;
    if (anchorEl) {
      const nodeEl = anchorEl.closest(".lb-node");
      const id = nodeEl && nodeEl.dataset.id;
      if (id && this.findNode(id)) {
        this.showHoverSuggestion(id, anchorEl.dataset.side);
        return;
      }
    }
    if (this.hoverSuggestion && this.isPointInSuggestionZone(e.clientX, e.clientY)) return;
    this.clearHoverSuggestion();
  }

  commitHoverSuggestion(sug) {
    if (!sug) return;
    const src = this.findNode(sug.nodeId);
    if (!src) return;
    const nodeId = uid("n");
    const node = { ...sug.ghostNode, id: nodeId };
    const edge = {
      id: uid("e"),
      from: src.id,
      to: nodeId,
      fromSide: sug.side,
      toSide: sug.toSide,
      kind: sug.kind,
      arrow: "end",
      label: "",
    };
    this.clearHoverSuggestion();
    this.mutate((doc) => {
      doc.nodes.push(node);
      doc.edges.push(edge);
    });
    this.selectOnlyNode(nodeId);
  }

  resolveConnectTarget(clientX, clientY) {
    if (!this.connectSource) return null;
    const pt = this.screenToWorld(clientX, clientY);
    const node = this.hitTestNode(pt, this.connectSource.id);
    if (!node) return null;
    return { node, side: nearestSide(node, pt), pt };
  }

  updateConnectPreview(pt) {
    if (!this.connectSource) return;
    const src = this.findNode(this.connectSource.id);
    if (!src) return;
    const p0 = anchorPoint(src, this.connectSource.side);
    const target = this.hitTestNode(pt, this.connectSource.id);
    let p1 = pt;
    let endNormal = unit(p0.x - pt.x, p0.y - pt.y, { x: 1, y: 0 });
    if (target) {
      const side = nearestSide(target, pt);
      this.setSnap(target.id, side);
      p1 = anchorPoint(target, side);
      endNormal = NORMAL[side];
    } else {
      this.setSnap(null, null);
    }
    const kind = CONNECT_KIND_BY_TOOL[this.tool] || this.connectKind || "curve";
    const fromSide = this.connectSource.side;
    let d;
    if (kind === "straight") {
      d = `M ${fmt(p0.x)} ${fmt(p0.y)} L ${fmt(p1.x)} ${fmt(p1.y)}`;
    } else if (kind === "elbow") {
      const n0 = NORMAL[fromSide];
      const stub = 22;
      const a = { x: p0.x + n0.x * stub, y: p0.y + n0.y * stub };
      let pts;
      if (target) {
        const toSide = nearestSide(target, p1);
        pts = elbowPoints(p0, fromSide, p1, toSide, stub);
      } else {
        if (n0.x !== 0) {
          const mx = (a.x + p1.x) / 2;
          pts = [p0, a, { x: mx, y: a.y }, { x: mx, y: p1.y }, p1];
        } else {
          const my = (a.y + p1.y) / 2;
          pts = [p0, a, { x: a.x, y: my }, { x: p1.x, y: my }, p1];
        }
      }
      d = roundedPath(simplifyPoints(pts), 10);
    } else {
      const n0 = NORMAL[fromSide];
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const k = Math.max(28, Math.min(dist * 0.5, 180));
      const c1 = { x: p0.x + n0.x * k, y: p0.y + n0.y * k };
      const c2 = { x: p1.x + endNormal.x * k, y: p1.y + endNormal.y * k };
      d = `M ${fmt(p0.x)} ${fmt(p0.y)} C ${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(p1.x)} ${fmt(p1.y)}`;
    }
    this.ensurePreview().setAttribute("d", d);
  }

  finishConnect(toId, toSide) {
    const src = this.connectSource;
    const kind = CONNECT_KIND_BY_TOOL[this.tool] || this.connectKind || "curve";
    this.cancelConnect();
    if (!src || !src.id || src.id === toId) return;
    if (!this.findNode(src.id) || !this.findNode(toId)) return;
    const edge = {
      id: uid("e"),
      from: src.id,
      to: toId,
      fromSide: SIDES.includes(src.side) ? src.side : undefined,
      toSide: SIDES.includes(toSide) ? toSide : undefined,
      kind,
      arrow: "end",
      label: "",
    };
    this.mutate((doc) => doc.edges.push(edge));
    this.selectOnlyEdge(edge.id);
    this.setTool("select");
  }

  cancelConnect() {
    this.connectSource = null;
    this.interaction = null;
    this.clearHoverSuggestion();
    this.setSnap(null, null);
    if (this.previewEl) {
      this.previewEl.remove();
      this.previewEl = null;
    }
    this.areaEl?.removeClass("is-connecting");
  }

  /* ---------- pointer ---------- */

  onPointerDown(e) {
    if (!this.loadedOnce || this.loadError) return;
    if (this.editing) this.commitTextEdit();
    if (this.editingLabel) this.commitLabelEdit();
    if (this.editingLane) this.commitLaneEdit();
    this.lastNudgeAt = 0;
    this.pointerWorld = this.screenToWorld(e.clientX, e.clientY);

    const t = e.target;
    if (t.closest && t.closest(".lb-label-input")) return;
    if (t.closest && t.closest(".lb-note-open")) return;
    if (this.areaEl && document.activeElement !== this.areaEl) {
      this.areaEl.focus({ preventScroll: true });
    }

    if (e.button === 1 || (e.button === 0 && (this.spaceDown || this.tool === "pan"))) {
      e.preventDefault();
      this.clearHoverSuggestion();
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      this.interaction = {
        kind: "pan",
        startX: e.clientX,
        startY: e.clientY,
        startTx: this.tx,
        startTy: this.ty,
      };
      this.areaEl.addClass("is-panning");
      return;
    }
    if (e.button !== 0) return;

    const anchorEl = t.closest ? t.closest(".lb-anchor") : null;
    const resizeEl = t.closest ? t.closest(".lb-resize") : null;
    const edgeResizeEl = t.closest ? t.closest(".lb-resize-edge") : null;
    const nodeEl = t.closest ? t.closest(".lb-node") : null;
    const laneHeadEl = t.closest ? t.closest(".lb-lane-head") : null;
    const edgeEl = t.closest ? t.closest(".lb-edge") : null;

    const edgeHandleEl = t.closest ? t.closest(".lb-edge-handle") : null;
    if (edgeHandleEl && edgeEl) {
      e.preventDefault();
      e.stopPropagation();
      this.clearHoverSuggestion();
      const edge = this.findEdge(edgeEl.dataset.id);
      if (!edge || edge.kind !== "elbow") return;
      const handleDir = edgeHandleEl.dataset.axis;
      if (!handleDir) return;
      this.selectOnlyEdge(edge.id);
      const geo = edgeGeometry(edge, this.nodeMap());
      if (!geo || !geo.pts || geo.pts.length < 2) return;
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      this.interaction = {
        kind: "edge-bend",
        edgeId: edge.id,
        seg: Number(edgeHandleEl.dataset.seg),
        axis: handleDir,
        start: this.screenToWorld(e.clientX, e.clientY),
        pts: geo.pts.map((p) => ({ x: p.x, y: p.y })),
        base: clone(this.doc),
        moved: false,
        changed: false,
      };
      return;
    }
    const edgeEndEl = t.closest ? t.closest(".lb-edge-end") : null;
    if (edgeEndEl) {
      e.preventDefault();
      e.stopPropagation();
      this.clearHoverSuggestion();
      const edge = this.findEdge(edgeEndEl.dataset.edgeId);
      if (!edge) return;
      this.selectOnlyEdge(edge.id);
      const map = this.nodeMap();
      let fromSide;
      let toSide;
      if (edge.kind !== "line") {
        const a = map.get(edge.from);
        const b = map.get(edge.to);
        if (!a || !b) return;
        ({ fromSide, toSide } = resolveEdgeSides(edge, a, b));
      }
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      const end = edgeEndEl.dataset.end === "from" ? "from" : "to";
      this.interaction = {
        kind: "edge-reconnect",
        edgeId: edge.id,
        end,
        fixedNodeId: end === "from" ? edge.to : edge.from,
        fromSide,
        toSide,
        baseEdge: clone(edge),
        base: clone(this.doc),
        startWorld: this.screenToWorld(e.clientX, e.clientY),
        moved: false,
        targetId: null,
        targetSide: null,
        hoverNodeId: null,
      };
      this.areaEl.addClass("is-connecting");
      return;
    }
    if (this.tool === "line") {
      e.preventDefault();
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      const pt = this.screenToWorld(e.clientX, e.clientY);
      this.interaction = { kind: "create-line", start: pt, cur: pt };
      this.updateLinePreview(pt);
      return;
    }

    if (this.tool !== "select" && !isConnectTool(this.tool)) {
      e.preventDefault();
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      const pt = this.screenToWorld(e.clientX, e.clientY);
      this.interaction = { kind: "create", shape: this.tool, start: pt, cur: pt };
      return;
    }

    if (anchorEl && nodeEl) {
      e.preventDefault();
      e.stopPropagation();
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      const nodeId = nodeEl.dataset.id;
      const side = anchorEl.dataset.side;
      if (
        this.tool === "select" &&
        (!this.hoverSuggestion || this.hoverSuggestion.nodeId !== nodeId || this.hoverSuggestion.side !== side)
      ) {
        this.showHoverSuggestion(nodeId, side);
      }
      this.startConnectFromAnchor(nodeId, side, e.clientX, e.clientY);
      this.updateConnectPreview(this.screenToWorld(e.clientX, e.clientY));
      return;
    }

    if ((resizeEl || edgeResizeEl) && nodeEl) {
      e.preventDefault();
      e.stopPropagation();
      this.clearHoverSuggestion();
      const node = this.findNode(nodeEl.dataset.id);
      if (!node) return;
      if (!this.selectedNodes.has(node.id)) this.selectOnlyNode(node.id);
      const handleEl = resizeEl || edgeResizeEl;
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      this.interaction = {
        kind: "resize",
        id: node.id,
        dir: handleEl.dataset.dir,
        orig: { x: node.x, y: node.y, w: node.w, h: node.h },
        start: this.screenToWorld(e.clientX, e.clientY),
        base: clone(this.doc),
        changed: false,
        moved: false,
        cursor: getComputedStyle(handleEl).cursor,
      };
      if (this.interaction.cursor) this.areaEl.style.cursor = this.interaction.cursor;
      return;
    }

    if (isConnectTool(this.tool)) {
      e.preventDefault();
      const pt = this.screenToWorld(e.clientX, e.clientY);
      const rawNode = nodeEl ? this.findNode(nodeEl.dataset.id) : null;
      const node = rawNode && rawNode.type !== "frame" ? rawNode : null;
      if (this.connectSource) {
        if (node && node.id !== this.connectSource.id) {
          this.finishConnect(node.id, anchorEl ? anchorEl.dataset.side : nearestSide(node, pt));
        } else {
          this.cancelConnect();
        }
      } else if (node) {
        this.connectSource = {
          id: node.id,
          side: anchorEl ? anchorEl.dataset.side : nearestSide(node, pt),
          byHandle: false,
        };
        this.areaEl.addClass("is-connecting");
        this.updateConnectPreview(pt);
      } else {
        this.cancelConnect();
        this.setTool("select");
      }
      return;
    }

    if (nodeEl) {
      e.preventDefault();
      this.clearHoverSuggestion();
      const nid = nodeEl.dataset.id;
      const hitNode = this.findNode(nid);
      if (hitNode && hitNode.type === "shape" && isSwimlaneShape(hitNode.shape)) {
        let laneIdx = null;
        if (laneHeadEl && laneHeadEl.closest(".lb-node") === nodeEl) {
          const parsed = Number(laneHeadEl.dataset.lane);
          if (Number.isFinite(parsed)) laneIdx = parsed;
        }
        if (laneIdx == null) {
          const wp = this.screenToWorld(e.clientX, e.clientY);
          const count = laneCountOf(hitNode) || 1;
          const relX = (wp.x - hitNode.x) / Math.max(1, hitNode.w);
          laneIdx = Math.max(0, Math.min(count - 1, Math.floor(relX * count)));
        }
        this.setActiveLane(nid, laneIdx);
      }
      const additive = e.shiftKey || e.metaKey || e.ctrlKey;
      if (additive) {
        if (this.selectedNodes.has(nid)) {
          this.selectedNodes.delete(nid);
          if (this.activeLane && this.activeLane.nodeId === nid) this.activeLane = null;
          this.refreshSelectionClasses();
          return;
        }
        this.selectedNodes.add(nid);
        this.selectedEdgeId = null;
        this.refreshSelectionClasses();
      } else if (!this.selectedNodes.has(nid)) {
        this.selectOnlyNode(nid);
      } else {
        this.selectedEdgeId = null;
        this.refreshSelectionClasses();
      }
      const orig = new Map();
      for (const id of this.withFrameChildren(this.selectedNodes)) {
        const n = this.findNode(id);
        if (n) orig.set(id, { x: n.x, y: n.y });
      }
      try {
        this.areaEl.setPointerCapture(e.pointerId);
      } catch {}
      this.interaction = {
        kind: "drag",
        start: this.screenToWorld(e.clientX, e.clientY),
        orig,
        base: clone(this.doc),
        moved: false,
      };
      return;
    }

    if (edgeEl) {
      e.preventDefault();
      this.selectOnlyEdge(edgeEl.dataset.id);
      return;
    }

    if (this.hoverSuggestion && !nodeEl && !edgeEl && this.isPointInSuggestionZone(e.clientX, e.clientY)) {
      e.preventDefault();
      const sug = this.hoverSuggestion;
      this.clearHoverSuggestion();
      this.commitHoverSuggestion(sug);
      return;
    }
    this.clearHoverSuggestion();

    const additiveEmpty = e.shiftKey || e.metaKey || e.ctrlKey;
    const baseSel = additiveEmpty ? new Set(this.selectedNodes) : new Set();
    const prevEdge = this.selectedEdgeId;
    if (!additiveEmpty) this.clearSelection();
    try {
      this.areaEl.setPointerCapture(e.pointerId);
    } catch {}
    this.interaction = {
      kind: "marquee",
      start: this.screenToWorld(e.clientX, e.clientY),
      base: baseSel,
      prevEdge,
      pointerId: e.pointerId,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
    };
    this.marqueeEl = this.worldEl.createDiv({ cls: "lb-marquee" });
  }

  updateMarqueeAtClient(it, clientX, clientY) {
    const pt = this.screenToWorld(clientX, clientY);
    const x = Math.min(it.start.x, pt.x);
    const y = Math.min(it.start.y, pt.y);
    const w = Math.abs(pt.x - it.start.x);
    const h = Math.abs(pt.y - it.start.y);
    if (this.marqueeEl) {
      this.marqueeEl.style.left = x + "px";
      this.marqueeEl.style.top = y + "px";
      this.marqueeEl.style.width = w + "px";
      this.marqueeEl.style.height = h + "px";
    }
    const sel = new Set(it.base);
    for (const n of this.doc.nodes) {
      if (n.type === "frame") continue;
      if (n.x < x + w && n.x + n.w > x && n.y < y + h && n.y + n.h > y) sel.add(n.id);
    }
    this.selectedNodes = sel;
    this.selectedEdgeId = null;
    this.refreshSelectionClasses();
  }

  stopMarqueeAutoScroll() {
    if (this.marqueeAutoHandle != null) {
      window.cancelAnimationFrame(this.marqueeAutoHandle);
      this.marqueeAutoHandle = null;
    }
  }

  ensureMarqueeAutoScroll() {
    if (this.marqueeAutoHandle != null) return;
    if (!this.interaction || this.interaction.kind !== "marquee") return;
    this.marqueeAutoHandle = window.requestAnimationFrame(() => this.tickMarqueeAutoScroll());
  }

  tickMarqueeAutoScroll() {
    this.marqueeAutoHandle = null;
    const it = this.interaction;
    if (!it || it.kind !== "marquee" || !this.areaEl) return;
    const r = this.areaEl.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const edge = Math.min(44, Math.max(18, Math.min(r.width, r.height) / 6));
    const dx = it.lastClientX - r.left;
    const dy = it.lastClientY - r.top;
    let sx = 0;
    let sy = 0;
    if (dx < edge) sx = -1;
    else if (dx > r.width - edge) sx = 1;
    if (dy < edge) sy = -1;
    else if (dy > r.height - edge) sy = 1;
    if (!sx && !sy) return;
    const maxSpeed = 16;
    let ratioX = 0;
    let ratioY = 0;
    if (sx === -1) ratioX = Math.min(1, Math.max(0, (edge - dx) / edge));
    else if (sx === 1) ratioX = Math.min(1, Math.max(0, (dx - (r.width - edge)) / edge));
    if (sy === -1) ratioY = Math.min(1, Math.max(0, (edge - dy) / edge));
    else if (sy === 1) ratioY = Math.min(1, Math.max(0, (dy - (r.height - edge)) / edge));
    this.tx -= sx * ratioX * maxSpeed;
    this.ty -= sy * ratioY * maxSpeed;
    this.applyTransformNow();
    this.updateMarqueeAtClient(it, it.lastClientX, it.lastClientY);
    this.ensureMarqueeAutoScroll();
  }

  finishMarquee() {
    this.stopMarqueeAutoScroll();
    const it = this.interaction;
    if (!it || it.kind !== "marquee") return;
    this.interaction = null;
    if (it.pointerId != null) {
      try {
        this.areaEl?.releasePointerCapture(it.pointerId);
      } catch {}
    }
    if (this.marqueeEl) {
      this.marqueeEl.remove();
      this.marqueeEl = null;
    }
    this.refreshSelectionClasses();
  }

  onPointerMove(e) {
    if (this.areaEl) this.pointerWorld = this.screenToWorld(e.clientX, e.clientY);
    const it = this.interaction;
    if (!it) {
      if (this.tool === "select" && !this.connectSource) this.updateHoverSuggestionFromEvent(e);
      else this.clearHoverSuggestion();
      if (isConnectTool(this.tool) && this.connectSource) {
        this.updateConnectPreview(this.screenToWorld(e.clientX, e.clientY));
      }
      return;
    }
    if (it.kind === "pan") {
      this.tx = it.startTx + (e.clientX - it.startX);
      this.ty = it.startTy + (e.clientY - it.startY);
      this.applyTransform();
      return;
    }
    const pt = this.screenToWorld(e.clientX, e.clientY);
    if (it.kind === "edge-reconnect") {
      if (!it.moved) {
        if (Math.hypot((pt.x - it.startWorld.x) * this.scale, (pt.y - it.startWorld.y) * this.scale) < 2) return;
        it.moved = true;
        this.nodeToolbarEl?.classList.remove("is-visible");
        this.edgeToolbarEl?.classList.remove("is-visible");
      }
      this.updateReconnectPreview(it, pt);
      return;
    }
    if (it.kind === "marquee") {
      // 鼠标已经在窗口外松开时可能收不到 pointerup，按钮状态兜底
      if (e.buttons === 0) {
        this.finishMarquee();
        return;
      }
      it.lastClientX = e.clientX;
      it.lastClientY = e.clientY;
      this.updateMarqueeAtClient(it, e.clientX, e.clientY);
      this.ensureMarqueeAutoScroll();
      return;
    }
    if (it.kind === "edge-bend") {
      if (!it.moved) {
        const dd = it.axis === "x" ? pt.x - it.start.x : pt.y - it.start.y;
        if (Math.hypot((pt.x - it.start.x) * this.scale, (pt.y - it.start.y) * this.scale) < 2) return;
        it.moved = true;
        this.nodeToolbarEl?.classList.remove("is-visible");
        this.edgeToolbarEl?.classList.remove("is-visible");
      }
      const rawShift = it.axis === "x" ? pt.x - it.start.x : pt.y - it.start.y;
      const shift = Math.round(rawShift);
      if (shift === 0) return;
      const edge = this.findEdge(it.edgeId);
      if (!edge) return;
      let nextPts = shiftEdgeSegment(it.pts, it.seg, shift);
      nextPts = simplifyPoints(nextPts);
      if (nextPts.length < 2) return;
      const route = nextPts.slice(1, -1).map((q) => ({ x: Math.round(q.x), y: Math.round(q.y) }));
      if (route.length) edge.route = route;
      else delete edge.route;
      it.changed = true;
      const geo = edgeGeometry(edge, this.nodeMap());
      if (geo) this.setEdgeGeometry(edge, geo);
      this.renderEdges();
      return;
    }
    if (it.kind === "drag") {
      let dx = pt.x - it.start.x;
      let dy = pt.y - it.start.y;
      if (!it.moved && Math.hypot(dx * this.scale, dy * this.scale) < 3) return;
      if (!it.moved) {
        it.moved = true;
        this.nodeToolbarEl?.classList.remove("is-visible");
        this.areaEl.classList.add("is-moving-node");
        for (const id of it.orig.keys()) this.nodeEls.get(id)?.classList.add("is-dragging");
      }
      const moving = [];
      for (const [id, o] of it.orig) {
        const n = this.findNode(id);
        if (n) moving.push({ id, x: o.x + dx, y: o.y + dy, w: n.w, h: n.h });
      }
      const others = this.doc.nodes.filter((n) => !it.orig.has(n.id));
      const otherBoxes = others.map((n) => ({ x: n.x, y: n.y, w: n.w, h: n.h }));
      const rawBox = bboxOfNodes(moving);
      const snap = computeAlignSnap(rawBox, otherBoxes, 6 / this.scale);
      dx += snap.dx;
      dy += snap.dy;
      const movingAfter = [];
      for (const [id, o] of it.orig) {
        const n = this.findNode(id);
        if (!n) continue;
        n.x = Math.round(o.x + dx);
        n.y = Math.round(o.y + dy);
        this.applyNodeStyle(n);
        movingAfter.push(n);
      }
      const finalBox = bboxOfNodes(movingAfter);
      const guides = collectAlignGuides(finalBox, otherBoxes, Math.max(0.75, 0.6 / this.scale), 16);
      this.renderGuides(guides);
      this.updateEdgesForNodes(new Set(it.orig.keys()));
      return;
    }
    if (it.kind === "resize") {
      const n = this.findNode(it.id);
      if (!n) return;
      if (!it.moved) {
        if (Math.hypot((pt.x - it.start.x) * this.scale, (pt.y - it.start.y) * this.scale) < 3) return;
        it.moved = true;
        it.hiddenToolbar = true;
        this.nodeToolbarEl?.classList.remove("is-visible");
      }
      const dx = pt.x - it.start.x;
      const dy = pt.y - it.start.y;
      const o = it.orig;
      const minW = 56;
      const minH = 40;
      let x = o.x;
      let y = o.y;
      let w = o.w;
      let h = o.h;
      if (it.dir.includes("e")) w = Math.max(minW, o.w + dx);
      if (it.dir.includes("s")) h = Math.max(minH, o.h + dy);
      if (it.dir.includes("w")) {
        w = Math.max(minW, o.w - dx);
        x = o.x + o.w - w;
      }
      if (it.dir.includes("n")) {
        h = Math.max(minH, o.h - dy);
        y = o.y + o.h - h;
      }
      const others = this.doc.nodes.filter((other) => other.id !== n.id);
      const otherBoxes = others.map((other) => ({ x: other.x, y: other.y, w: other.w, h: other.h }));
      const rawBox = { x, y, w, h };
      const snap = computeResizeAlignSnap(rawBox, it.dir, otherBoxes, 6 / this.scale);
      if (snap.dx) {
        if (it.dir.includes("e")) w += snap.dx;
        else if (it.dir.includes("w")) {
          x += snap.dx;
          w -= snap.dx;
        }
      }
      if (snap.dy) {
        if (it.dir.includes("s")) h += snap.dy;
        else if (it.dir.includes("n")) {
          y += snap.dy;
          h -= snap.dy;
        }
      }
      if (w < minW) {
        if (it.dir.includes("w")) x = o.x + o.w - minW;
        w = minW;
      }
      if (h < minH) {
        if (it.dir.includes("n")) y = o.y + o.h - minH;
        h = minH;
      }
      n.x = Math.round(x);
      n.y = Math.round(y);
      n.w = Math.round(w);
      n.h = Math.round(h);
      it.changed = n.x !== o.x || n.y !== o.y || n.w !== o.w || n.h !== o.h;
      this.applyNodeStyle(n);
      this.updateEdgesForNodes(new Set([n.id]));
      const finalBox = { x: n.x, y: n.y, w: n.w, h: n.h };
      const guides = collectAlignGuides(finalBox, otherBoxes, Math.max(0.75, 0.6 / this.scale), 16);
      this.renderGuides(guides);
      return;
    }
    if (it.kind === "create") {
      it.cur = pt;
      this.updateGhost(it);
      return;
    }
    if (it.kind === "connect-drag") {
      if (!it.moved) {
        if (Math.hypot(e.clientX - (it.startX || 0), e.clientY - (it.startY || 0)) < 3) return;
        it.moved = true;
        this.clearHoverSuggestion();
      }
      this.updateConnectPreview(pt);
      return;
    }
    if (it.kind === "create-line") {
      it.cur = pt;
      this.updateLinePreview(pt);
      return;
    }
  }

  updateGhost(it) {
    if (!this.ghostEl) {
      this.ghostEl = this.worldEl.createDiv({ cls: "lb-ghost" });
    }
    let x;
    let y;
    let w;
    let h;
    const dx = it.cur.x - it.start.x;
    const dy = it.cur.y - it.start.y;
    if (Math.hypot(dx * this.scale, dy * this.scale) <= 8) {
      const def = DEFAULT_SIZES[it.shape] || DEFAULT_SIZES.rect;
      w = def.w;
      h = def.h;
      x = it.start.x - w / 2;
      y = it.start.y - h / 2;
    } else {
      x = Math.min(it.start.x, it.cur.x);
      y = Math.min(it.start.y, it.cur.y);
      w = Math.abs(dx);
      h = Math.abs(dy);
    }
    this.ghostEl.style.left = x + "px";
    this.ghostEl.style.top = y + "px";
    this.ghostEl.style.width = w + "px";
    this.ghostEl.style.height = h + "px";
    this.ghostEl.classList.toggle("is-pill", it.shape === "pill");
    this.ghostEl.classList.toggle("is-diamond", it.shape === "diamond");
    this.ghostEl.classList.toggle("is-note", it.shape === "note");
    this.ghostEl.classList.toggle("is-frame", it.shape === "frame");
    if (it.shape === "note") this.ghostEl.dataset.color = this.noteColor || "default";
    else delete this.ghostEl.dataset.color;
  }

  removeGhost() {
    if (this.ghostEl) {
      this.ghostEl.remove();
      this.ghostEl = null;
    }
  }

  onPointerUp(e) {
    const it = this.interaction;
    if (!it) return;
    try {
      this.areaEl.releasePointerCapture(e.pointerId);
    } catch {}
    if (e.type === "pointercancel" && ["drag", "resize", "pan", "connect-drag", "edge-reconnect"].includes(it.kind)) {
      this.cancelInteraction();
      return;
    }
    if (it.kind === "pan") {
      this.areaEl.removeClass("is-panning");
      this.interaction = null;
      return;
    }
    if (it.kind === "marquee") {
      this.finishMarquee();
      return;
    }
    if (it.kind === "edge-bend") {
      this.interaction = null;
      if (it.changed) {
        this.pushUndoSnapshot(it.base);
        this.redoStack = [];
        this.dirty = true;
        this.scheduleSave();
        this.updateToolbar();
        this.updateNodeToolbar();
        this.updateEdgeToolbar();
      }
      return;
    }
    if (it.kind === "edge-reconnect") {
      this.interaction = null;
      this.finishReconnectDrag();
      const edge = this.findEdge(it.edgeId);
      if (!edge || !it.moved) {
        this.updateEdgeToolbar();
        return;
      }
      const pt = this.screenToWorld(e.clientX, e.clientY);
      const end = it.end;
      if (edge.kind === "line") {
        const x = Math.round(pt.x);
        const y = Math.round(pt.y);
        const changed = end === "from" ? edge.x1 !== x || edge.y1 !== y : edge.x2 !== x || edge.y2 !== y;
        if (!changed) {
          this.updateEdgeToolbar();
          return;
        }
        this.mutate((doc) => {
          const e = doc.edges.find((q) => q.id === edge.id);
          if (!e) return;
          if (end === "from") {
            e.x1 = x;
            e.y1 = y;
          } else {
            e.x2 = x;
            e.y2 = y;
          }
        });
        return;
      }
      const target = this.hitTestNode(pt, it.fixedNodeId);
      if (!target) {
        this.updateEdgeToolbar();
        return;
      }
      const side = nearestSide(target, pt);
      const oldSide = end === "from" ? it.fromSide : it.toSide;
      if (edge[end] === target.id && oldSide === side) {
        this.updateEdgeToolbar();
        return;
      }
      const otherSide = end === "from" ? it.toSide : it.fromSide;
      this.mutate((doc) => {
        const e = doc.edges.find((q) => q.id === edge.id);
        if (!e) return;
        e[end] = target.id;
        e[end + "Side"] = side;
        if (end === "from") e.toSide = otherSide;
        else e.fromSide = otherSide;
        if (e.kind === "elbow") delete e.route;
      });
      return;
    }
    if (it.kind === "drag") {
      this.interaction = null;
      this.clearGuides();
      this.areaEl.removeClass("is-moving-node");
      for (const id of it.orig.keys()) this.nodeEls.get(id)?.classList.remove("is-dragging");
      if (it.moved) {
        this.pushUndoSnapshot(it.base);
        this.redoStack = [];
        this.dirty = true;
        this.scheduleSave();
        this.updateToolbar();
        this.updateNodeToolbar();
      }
      return;
    }
    if (it.kind === "resize") {
      this.interaction = null;
      this.clearGuides();
      this.areaEl.style.cursor = "";
      if (it.changed) {
        this.pushUndoSnapshot(it.base);
        this.redoStack = [];
        this.dirty = true;
        this.scheduleSave();
        this.updateToolbar();
        this.updateNodeToolbar();
      }
      return;
    }
    if (it.kind === "create") {
      this.interaction = null;
      this.removeGhost();
      this.finishCreate(it);
      return;
    }
    if (it.kind === "create-line") {
      this.interaction = null;
      this.finishCreateLine(it);
      return;
    }
    if (it.kind === "connect-drag") {
      const sug = !it.moved ? this.hoverSuggestion : null;
      const matchesSuggestion = sug && sug.nodeId === it.nodeId && sug.side === it.side;
      if (matchesSuggestion) {
        this.cancelConnect();
        this.commitHoverSuggestion(sug);
        return;
      }
      const target = this.resolveConnectTarget(e.clientX, e.clientY);
      if (target) {
        this.finishConnect(target.node.id, target.side);
      } else {
        this.cancelConnect();
      }
      return;
    }
  }

  finishCreate(it) {
    const shape = it.shape;
    const dx = it.cur.x - it.start.x;
    const dy = it.cur.y - it.start.y;
    let x;
    let y;
    let w;
    let h;
    if (Math.hypot(dx * this.scale, dy * this.scale) > 8) {
      x = Math.round(Math.min(it.start.x, it.cur.x));
      y = Math.round(Math.min(it.start.y, it.cur.y));
      w = Math.max(48, Math.round(Math.abs(dx)));
      h = Math.max(40, Math.round(Math.abs(dy)));
    } else {
      const def = DEFAULT_SIZES[shape] || DEFAULT_SIZES.rect;
      w = def.w;
      h = def.h;
      x = Math.round(it.start.x - w / 2);
      y = Math.round(it.start.y - h / 2);
    }
    if (shape === "frame") {
      const node = this.makeFrameNode(x, y, w, h, __t("分区"));
      this.mutate((doc) => doc.nodes.unshift(node));
      this.setTool("select");
      this.selectOnlyNode(node.id);
      this.startEditFrameTitle(node.id, { selectAll: true });
      return;
    }
    const node = {
      id: uid("n"),
      type: "shape",
      shape,
      x,
      y,
      w,
      h,
      color: shape === "note" ? (this.noteColor || "default") : "default",
      text: "",
    };
    if (shape === "text") {
      node.fill = "none";
      node.strokeStyle = "none";
    }
    if (isSwimlaneShape(shape)) node.lanes = defaultLaneCount(shape);
    this.mutate((doc) => doc.nodes.push(node));
    this.setTool("select");
    this.selectOnlyNode(node.id);
    this.startEditText(node.id);
  }

  /* ---------- double click & context menu ---------- */

  onDblClick(e) {
    if (!this.loadedOnce) return;
    if (this.editing || this.editingLabel || this.editingLane) return;
    if (this.tool !== "select") return;
    const t = e.target;
    if (t.closest && t.closest(".lb-note-open")) return;
    const edgeEl = t.closest ? t.closest(".lb-edge") : null;
    if (edgeEl) {
      e.preventDefault();
      this.startEditLabel(edgeEl.dataset.id);
      return;
    }
    const nodeEl = t.closest ? t.closest(".lb-node") : null;
    let node = nodeEl ? this.findNode(nodeEl.dataset.id) : null;
    // 指针捕获后 dblclick 的 target 会落在画布区域，用坐标兜底找节点
    if (!node) node = this.hitTestNode(this.screenToWorld(e.clientX, e.clientY), null, true);
    if (!node) return;
    e.preventDefault();
    if (node.type === "note") {
      this.openNoteCard(node);
    } else if (node.type === "frame") {
      this.startEditFrameTitle(node.id, { selectAll: true });
    } else if (isSwimlaneShape(node.shape)) {
      const count = laneCountOf(node) || 1;
      let laneIdx = null;
      const laneHeadEl = t.closest ? t.closest(".lb-lane-head") : null;
      if (laneHeadEl && laneHeadEl.closest(".lb-node") && laneHeadEl.closest(".lb-node").dataset.id === node.id) {
        const parsed = Number(laneHeadEl.dataset.lane);
        if (Number.isFinite(parsed)) laneIdx = parsed;
      }
      if (laneIdx == null) {
        const pt = this.screenToWorld(e.clientX, e.clientY);
        const relX = (pt.x - node.x) / Math.max(1, node.w);
        laneIdx = Math.max(0, Math.min(count - 1, Math.floor(relX * count)));
      }
      this.selectOnlyNode(node.id);
      this.setActiveLane(node.id, laneIdx);
      this.startEditLaneTitle(node.id, laneIdx, { selectAll: true });
    } else {
      this.startEditText(node.id, { selectAll: true });
    }
  }

  openNoteCard(node) {
    const f = node.file ? this.app.vault.getAbstractFileByPath(node.file) : null;
    if (!(f instanceof TFile)) {
      new Notice(node.file ? __t(`找不到笔记：${node.file}`, `Note not found: ${node.file}`) : __t("这张卡片还没有绑定笔记"));
      return;
    }
    const leaf = this.app.workspace.getLeaf("tab");
    leaf.openFile(f);
  }

  onContextMenu(e) {
    if (!this.loadedOnce || this.editing || this.editingLabel || this.editingLane) return;
    if (isConnectTool(this.tool) || this.tool === "line" || this.tool === "pan") {
      e.preventDefault();
      this.cancelConnect();
      this.clearLinePreview();
      this.cancelInteraction();
      this.setTool("select");
      return;
    }
    const t = e.target;
    const nodeEl = t.closest ? t.closest(".lb-node") : null;
    const laneHeadEl = t.closest ? t.closest(".lb-lane-head") : null;
    const edgeEl = t.closest ? t.closest(".lb-edge") : null;
    const menu = new Menu();

    if (nodeEl) {
      e.preventDefault();
      const id = nodeEl.dataset.id;
      const node = this.findNode(id);
      if (!node) return;
      if (!this.selectedNodes.has(id)) this.selectOnlyNode(id);
      if (node.type === "shape" && isSwimlaneShape(node.shape)) {
        const count = laneCountOf(node) || 1;
        let laneIdx = null;
        if (laneHeadEl && laneHeadEl.closest(".lb-node") === nodeEl) {
          const parsed = Number(laneHeadEl.dataset.lane);
          if (Number.isFinite(parsed)) laneIdx = parsed;
        }
        if (laneIdx == null) {
          const pt = this.screenToWorld(e.clientX, e.clientY);
          const relX = (pt.x - node.x) / Math.max(1, node.w);
          laneIdx = Math.max(0, Math.min(count - 1, Math.floor(relX * count)));
        }
        this.setActiveLane(id, laneIdx);
        const activeIdx = laneIdx;
        menu.addItem((m) =>
          m
            .setTitle(__t("重命名泳道", "Rename lane"))
            .setIcon("pencil")
            .onClick(() => this.startEditLaneTitle(id, activeIdx, { selectAll: true }))
        );
        menu.addItem((m) =>
          m
            .setTitle(__t("在右侧插入泳道", "Insert lane to the right"))
            .setIcon("plus")
            .onClick(() => this.insertLane(id, activeIdx + 1))
        );
        if (count > 1) {
          menu.addItem((m) =>
            m
              .setTitle(__t("删除此泳道", "Delete this lane"))
              .setIcon("trash")
              .onClick(() => this.removeLane(id, activeIdx))
          );
        }
        menu.addSeparator();
      }
      if (node.type === "frame") {
        menu.addItem((m) =>
          m
            .setTitle(__t("编辑分区标题"))
            .setIcon("pencil")
            .onClick(() => this.startEditFrameTitle(node.id, { selectAll: true }))
        );
        menu.addSeparator();
        menu.addItem((m) =>
          m
            .setTitle(__t("移除分区（保留内容）"))
            .setIcon("eraser")
            .onClick(() => this.removeFrameKeepContent(node.id))
        );
        menu.addSeparator();
        this.addFocusMenuItem(menu);
        menu.addItem((m) =>
          m.setTitle(__t("复制 (Cmd/Ctrl+C)")).setIcon("copy").onClick(() => this.copySelection())
        );
        menu.addItem((m) =>
          m.setTitle(__t("创建副本 (Cmd/Ctrl+D)")).setIcon("copy").onClick(() => this.duplicateSelection())
        );
        menu.addItem((m) =>
          m.setTitle(__t("删除")).setIcon("trash").onClick(() => this.deleteSelection())
        );
        menu.showAtMouseEvent(e);
        return;
      }
      if (node.type === "note") {
        menu.addItem((m) =>
          m.setTitle(__t("打开笔记")).setIcon("file-text").onClick(() => this.openNoteCard(node))
        );
        menu.addSeparator();
      }
      for (const c of COLOR_LIST) {
        menu.addItem((m) =>
          m
            .setTitle(__t(`颜色 · ${c.name}`, `Color · ${__t(c.name)}`))
            .setChecked((node.type === "shape" ? nodeFillValue(node) : node.color) === c.id)
            .onClick(() => this.setColor(c.id))
        );
      }
      menu.addSeparator();
      this.addLayerMenuItems(menu);
      menu.addSeparator();
      this.addFocusMenuItem(menu);
      menu.addItem((m) =>
        m.setTitle(__t("复制 (Cmd/Ctrl+C)")).setIcon("copy").onClick(() => this.copySelection())
      );
      menu.addItem((m) =>
        m.setTitle(__t("创建副本 (Cmd/Ctrl+D)")).setIcon("copy").onClick(() => this.duplicateSelection())
      );
      menu.addItem((m) =>
        m.setTitle(__t("删除")).setIcon("trash").onClick(() => this.deleteSelection())
      );
      menu.showAtMouseEvent(e);
      return;
    }

    if (edgeEl) {
      e.preventDefault();
      const id = edgeEl.dataset.id;
      const edge = this.findEdge(id);
      if (!edge) return;
      this.selectOnlyEdge(id);
      menu.addItem((m) =>
        m.setTitle(__t("编辑连线说明")).setIcon("pencil").onClick(() => this.startEditLabel(id))
      );
      if (edge.kind === "elbow" && Array.isArray(edge.route) && edge.route.length) {
        menu.addItem((m) =>
          m
            .setTitle(__t("重置走线"))
            .setIcon("rotate-ccw")
            .onClick(() =>
              this.mutate((doc) => {
                const e = doc.edges.find((x) => x.id === id);
                if (e) delete e.route;
              })
            )
        );
      }
      menu.addSeparator();
      const kindChoices =
        edge.kind === "line"
          ? [["line", __t("直线")]]
          : [
              ["curve", __t("曲线连接线")],
              ["elbow", __t("折线连接线")],
              ["straight", __t("直线连接线")],
            ];
      for (const [kind, name] of kindChoices) {
        menu.addItem((m) =>
          m
            .setTitle(__t(`连线 · ${name}`, `Connector · ${name}`))
            .setChecked(edge.kind === kind)
            .onClick(() => this.updateEdge(id, { kind }))
        );
      }
      menu.addSeparator();
      for (const [arrow, name] of [
        ["end", __t("箭头 · 单向")],
        ["both", __t("箭头 · 双向")],
        ["none", __t("箭头 · 无")],
      ]) {
        menu.addItem((m) =>
          m
            .setTitle(name)
            .setChecked(edge.arrow === arrow)
            .onClick(() => this.updateEdge(id, { arrow }))
        );
      }
      menu.addSeparator();
      this.addLayerMenuItems(menu);
      menu.addSeparator();
      menu.addItem((m) =>
        m.setTitle(__t("复制 (Cmd/Ctrl+C)")).setIcon("copy").onClick(() => this.copySelection())
      );
      menu.addItem((m) =>
        m.setTitle(__t("删除")).setIcon("trash").onClick(() => this.deleteSelection())
      );
      menu.showAtMouseEvent(e);
      return;
    }

    e.preventDefault();
    const pt = this.screenToWorld(e.clientX, e.clientY);
    menu.addItem((m) =>
      m.setTitle(__t("粘贴")).setIcon("clipboard").onClick(() => this.pasteFromClipboard())
    );
    menu.addSeparator();
    menu.addItem((m) =>
      m.setTitle(__t("在此新建便签")).setIcon("sticky-note").onClick(() => this.createShapeAt("note", pt))
    );
    menu.addItem((m) =>
      m.setTitle(__t("在此新建圆角矩形")).setIcon("square").onClick(() => this.createShapeAt("rect", pt))
    );
    menu.addItem((m) =>
      m.setTitle(__t("在此新建全圆角矩形")).setIcon("pill").onClick(() => this.createShapeAt("pill", pt))
    );
    menu.addItem((m) =>
      m.setTitle(__t("在此新建菱形")).setIcon("diamond").onClick(() => this.createShapeAt("diamond", pt))
    );
    menu.addItem((m) =>
      m.setTitle(__t("在此新建文本")).setIcon("type").onClick(() => this.createShapeAt("text", pt))
    );
    menu.addSeparator();
    if (this.selectedNodes.size) this.addFocusMenuItem(menu);
    menu.addItem((m) => m.setTitle(__t("适配视图")).setIcon("maximize").onClick(() => this.fitView()));
    menu.showAtMouseEvent(e);
  }

  addFocusMenuItem(menu) {
    menu.addItem((m) =>
      m.setTitle(__t("聚焦选中")).setIcon("crosshair").onClick(() => this.focusSelection())
    );
  }

  createShapeAt(shape, pt) {
    const def = DEFAULT_SIZES[shape] || DEFAULT_SIZES.rect;
    const node = {
      id: uid("n"),
      type: "shape",
      shape,
      x: Math.round(pt.x - def.w / 2),
      y: Math.round(pt.y - def.h / 2),
      w: def.w,
      h: def.h,
      color: "default",
      text: "",
    };
    if (shape === "text") {
      node.fill = "none";
      node.strokeStyle = "none";
    }
    if (isSwimlaneShape(shape)) node.lanes = defaultLaneCount(shape);
    this.mutate((doc) => doc.nodes.push(node));
    this.selectOnlyNode(node.id);
    this.startEditText(node.id);
  }

  /* ---------- keyboard ---------- */

  cancelInteraction() {
    const it = this.interaction;
    if (!it) {
      this.stopMarqueeAutoScroll();
      if (this.marqueeEl) {
        this.marqueeEl.remove();
        this.marqueeEl = null;
      }
      this.removeGhost();
      this.clearLinePreview();
      this.areaEl?.removeClass("is-panning");
    this.areaEl?.removeClass("is-moving-node");
      this.areaEl && (this.areaEl.style.cursor = "");
      return;
    }
    if (it.kind === "connect-drag") {
      this.cancelConnect();
      return;
    }
    if (it.kind === "edge-bend") {
      this.interaction = null;
      if (it.moved) {
        this.doc = clone(it.base);
        this.pruneSelection();
        this.renderAll();
      } else {
        this.updateEdgeToolbar();
      }
      return;
    }
    if (it.kind === "edge-reconnect") {
      this.interaction = null;
      this.finishReconnectDrag();
      this.updateEdgeToolbar();
      return;
    }
    if (it.kind === "drag" || it.kind === "resize") {
      this.clearGuides();
      this.areaEl?.removeClass("is-moving-node");
      if (this.areaEl) this.areaEl.style.cursor = "";
      if (it.kind === "drag" && it.orig && typeof it.orig.keys === "function") {
        for (const id of it.orig.keys()) this.nodeEls.get(id)?.classList.remove("is-dragging");
      } else if (it.id) {
        this.nodeEls.get(it.id)?.classList.remove("is-dragging");
      }
      if (it.base && it.moved) {
        this.interaction = null;
        this.doc = clone(it.base);
        this.pruneSelection();
        this.renderAll();
        if (this.dirty) this.scheduleSave();
      } else {
        this.interaction = null;
        this.updateNodeToolbar();
      }
      return;
    }
    if (it.kind === "pan") {
      this.tx = it.startTx;
      this.ty = it.startTy;
      this.areaEl?.removeClass("is-panning");
      this.interaction = null;
      this.applyTransformNow();
      return;
    }
    if (it.kind === "marquee") {
      this.selectedNodes = new Set(it.base || []);
      this.selectedEdgeId = it.prevEdge || null;
      this.refreshSelectionClasses();
      this.stopMarqueeAutoScroll();
    }
    if (this.marqueeEl) {
      this.marqueeEl.remove();
      this.marqueeEl = null;
    }
    this.removeGhost();
    this.clearLinePreview();
    this.interaction = null;
    this.areaEl?.removeClass("is-panning");
    this.areaEl?.removeClass("is-moving-node");
    if (this.areaEl) this.areaEl.style.cursor = "";
  }

  onKeyUp(e) {
    if (e.key === " ") {
      this.spaceDown = false;
      this.areaEl?.removeClass("is-space-pan");
    }
  }

  onKeyDown(e) {
    const t = e.target;
    if (
      t &&
      (t.tagName === "TEXTAREA" ||
        t.tagName === "INPUT" ||
        t.tagName === "SELECT" ||
        t.isContentEditable)
    ) {
      return;
    }
    if (!this.loadedOnce || this.loadError) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape" && this.edgePopoverOpen) {
      e.preventDefault();
      this.closeEdgePopovers();
      return;
    }
    if (e.key === "Escape" && this.hoverSuggestion) {
      e.preventDefault();
      this.clearHoverSuggestion();
      return;
    }
    if (e.key === "Escape" && this.nodePopoverOpen) {
      e.preventDefault();
      this.closeNodePopovers();
      return;
    }
    if (e.key === "Escape" && this.moreMenuOpen) {
      e.preventDefault();
      this.closeMoreMenu();
      return;
    }
    if (e.key === "Escape" && this.connectMenuOpen) {
      e.preventDefault();
      this.closeConnectMenu();
      return;
    }
    if (e.key === "Escape" && this.shapePickGroup?.classList.contains("is-open")) {
      e.preventDefault();
      this.shapePickGroup.classList.remove("is-open");
      return;
    }
    const mod = e.metaKey || e.ctrlKey;

    if (e.key === " " && !mod && !e.altKey) {
      this.spaceDown = true;
      this.areaEl?.addClass("is-space-pan");
      e.preventDefault();
      return;
    }
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) this.redo();
      else this.undo();
      return;
    }
    if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      this.redo();
      return;
    }
    if (mod && (e.key === "=" || e.key === "+")) {
      e.preventDefault();
      this.zoomBy(1.15);
      return;
    }
    if (mod && e.key === "-") {
      e.preventDefault();
      this.zoomBy(1 / 1.15);
      return;
    }
    if (mod && e.key === "0") {
      e.preventDefault();
      this.fitView();
      return;
    }
    if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      this.selectAll();
      return;
    }
    if (mod && e.key.toLowerCase() === "c") {
      e.preventDefault();
      this.copySelection();
      return;
    }
    if (mod && e.key.toLowerCase() === "x") {
      e.preventDefault();
      this.cutSelection();
      return;
    }
    if (mod && e.key.toLowerCase() === "v") {
      e.preventDefault();
      this.pasteFromClipboard();
      return;
    }
    if (mod && e.key.toLowerCase() === "d") {
      e.preventDefault();
      this.duplicateSelection();
      return;
    }
    if (!mod && !e.altKey) {
      const toolKey = {
        v: "select",
        r: "rect",
        p: "pill",
        d: "diamond",
        t: "text",
        f: "frame",
        n: "note",
        c: "connectCurve",
        s: "connectStraight",
        e: "connectElbow",
        l: "line",
        h: "pan",
      }[e.key.toLowerCase()];
      if (toolKey) {
        e.preventDefault();
        this.setTool(toolKey);
        return;
      }
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      this.deleteSelection();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      const hadInteraction = !!this.interaction;
      this.cancelInteraction();
      if (this.tool !== "select") this.setTool("select");
      else if (this.findOpen) this.closeFind();
      else if (this.dimState) this.clearDim();
      else if (!hadInteraction) this.clearSelection();
      return;
    }
    if (e.key === "Enter" && !mod) {
      if (this.selectedEdgeId) {
        e.preventDefault();
        this.startEditLabel(this.selectedEdgeId);
        return;
      }
      if (this.selectedNodes.size === 1) {
        e.preventDefault();
        const n = this.findNode([...this.selectedNodes][0]);
        if (n && n.type === "note") this.openNoteCard(n);
        else if (n && n.type === "frame") this.startEditFrameTitle(n.id, { selectAll: true });
        else this.startEditText([...this.selectedNodes][0], { selectAll: true });
      }
      return;
    }
    if (e.key.startsWith("Arrow") && this.selectedNodes.size > 0) {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
      const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
      if (dx !== 0 || dy !== 0) this.nudgeSelected(dx, dy);
    }
  }

  refreshLanguage() {
    if (this.editing) this.commitTextEdit();
    if (this.editingLabel) this.commitLabelEdit();
    if (this.editingLane) this.commitLaneEdit();
    if (this.interaction) this.cancelInteraction();
    if (!this.worldEl) return;
    const findOpen = this.findOpen;
    const findQuery = this.findInput ? this.findInput.value : this.findQuery;
    this.buildShell();
    this.renderAll();
    this.applyGridBackground();
    if (findOpen) this.openFind(findQuery);
    this.areaEl?.focus({ preventScroll: true });
  }
}

/* ---------------- plugin ---------------- */

class LightBoardPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    initUiLanguage(this.settings.language);
    addIcon("light-board-icon", PLUGIN_ICON);
    this.registerView(VIEW_TYPE, (leaf) => new LightBoardView(leaf, this));
    this.registerExtensions(BOARD_EXTS, VIEW_TYPE);
    // 笔记里 ![[x.lbrd]] 由 Obsidian 的 embedRegistry 回调渲染成缩略图
    const registry = this.app.embedRegistry;
    if (registry && typeof registry.registerExtension === "function") {
      for (const ext of BOARD_EXTS) registry.registerExtension(ext, (el, ctx) => renderBoardEmbed(el, ctx));
      this.register(() => {
        if (typeof registry.unregisterExtension === "function") {
          for (const ext of BOARD_EXTS) registry.unregisterExtension(ext);
        }
      });
    }
    this.api = this.buildAiApi();
    this.ribbonIcon = this.addRibbonIcon("light-board-icon", __t("新建画板"), () => this.createNewBoard());
    this.registerBoardCommands();
    this.registerEvent(
      this.app.vault.on("modify", (file) => {
        if (!(file instanceof TFile)) return;
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          const view = leaf.view;
          if (view instanceof LightBoardView) {
            if (isBoardExt(file.extension)) view.handleExternalModify(file);
            view.handleVaultModify(file);
          }
        }
      })
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          const view = leaf.view;
          if (view instanceof LightBoardView) view.handleVaultModify(file);
        }
      })
    );
    this.addSettingTab(new LightBoardSettingTab(this.app, this));
  }

  async loadSettings() {
    const data = (await this.loadData()) || {};
    this.settings = Object.assign(
      { gridBackground: true, newFileFolder: "", language: "auto", styleTemplates: [] },
      data
    );
    if (!["auto", "zh", "en"].includes(this.settings.language)) this.settings.language = "auto";
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  registerBoardCommands() {
    const ids = [
      "new-board",
      "auto-layout",
      "mermaid-draw",
      "fit-view",
      "find-in-board",
      "focus-selection",
      "import-drawio",
      "export-image",
    ];
    for (const id of ids) this.removeCommand(id);
    this.addCommand({
      id: "new-board",
      name: __t("新建画板"),
      callback: () => this.createNewBoard(),
    });
    this.addCommand({
      id: "auto-layout",
      name: __t("自动排版（从上到下）"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view) return false;
        if (!checking) view.autoLayout("TB");
        return true;
      },
    });
    this.addCommand({
      id: "mermaid-draw",
      name: __t("插入 Mermaid 绘图"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view) return false;
        if (!checking) view.openMermaidModal();
        return true;
      },
    });
    this.addCommand({
      id: "fit-view",
      name: __t("适配视图到窗口"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view) return false;
        if (!checking) view.fitView();
        return true;
      },
    });
    this.addCommand({
      id: "find-in-board",
      name: __t("画板内查找 (Cmd/Ctrl+F)"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view) return false;
        if (!checking) view.openFind();
        return true;
      },
    });
    this.addCommand({
      id: "focus-selection",
      name: __t("聚焦选中"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view || !view.selectedNodes.size) return false;
        if (!checking) view.focusSelection();
        return true;
      },
    });
    this.addCommand({
      id: "import-drawio",
      name: __t("导入 draw.io 文件"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view) return false;
        if (!checking) view.importDrawio();
        return true;
      },
    });
    this.addCommand({
      id: "export-image",
      name: __t("导出为图片"),
      checkCallback: (checking) => {
        const view = this.getActiveView();
        if (!view) return false;
        if (!checking) view.exportImage();
        return true;
      },
    });
  }

  refreshLanguage() {
    if (this.ribbonIcon) {
      const label = __t("新建画板");
      this.ribbonIcon.setAttribute("aria-label", label);
      this.ribbonIcon.setAttribute("data-tooltip-position", "right");
    }
    this.registerBoardCommands();
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      const view = leaf.view;
      if (view instanceof LightBoardView && view.refreshLanguage) view.refreshLanguage();
    }
  }

  getActiveView() {
    const view = this.app.workspace.getActiveViewOfType(LightBoardView);
    return view instanceof LightBoardView ? view : null;
  }

  buildAiApi() {
    const findView = (path) => {
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
        const view = leaf.view;
        if (view instanceof LightBoardView && view.file && view.file.path === path) return view;
      }
      return null;
    };
    const baseDir = () => {
      const adapter = this.app.vault && this.app.vault.adapter;
      return adapter && typeof adapter.getBasePath === "function" ? adapter.getBasePath() : "";
    };
    const norm = (value) => {
      const base = baseDir().replace(/\\/g, "/").replace(/\/+$/, "");
      let s = String(value).trim().replace(/\\/g, "/");
      if (base && s.startsWith(base + "/")) s = s.slice(base.length + 1);
      if (/^[A-Za-z]:\//.test(s) || s.startsWith("/")) {
        throw new Error(__t("path 必须是仓库内的相对路径：") + value);
      }
      return s.replace(/^\.\//, "");
    };
    const resolvePath = (input) => {
      if (input != null && String(input).trim()) return norm(input);
      const active = this.getActiveView();
      if (active && active.file) return active.file.path;
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
        const view = leaf.view;
        if (view instanceof LightBoardView && view.file) return view.file.path;
      }
      throw new Error(__t("当前没有打开的画板，请传入 path（仓库内相对路径）"));
    };
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const openView = async (path) => {
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile)) throw new Error(__t("找不到画板：") + path);
      await this.app.workspace.getLeaf("tab").openFile(file);
      for (let i = 0; i < 60; i += 1) {
        const v = findView(path);
        if (v && v.loadedOnce) return v;
        await wait(50);
      }
      throw new Error(__t("画板打开超时：") + path);
    };
    const load = async (path) => {
      const view = findView(path);
      if (view) {
        if (!view.loadedOnce) throw new Error(__t("画板正在加载，请稍后重试"));
        return { doc: clone(view.doc), view };
      }
      const file = this.app.vault.getAbstractFileByPath(path);
      if (!(file instanceof TFile)) return { doc: emptyDoc(), view: null };
      return { doc: parseDoc(await this.app.vault.read(file)), view: null };
    };
    const save = async (path, doc, options) => {
      const opts = options || {};
      const view = findView(path);
      if (view) {
        if (!view.loadedOnce) throw new Error(__t("画板正在加载，请稍后重试"));
        if (view.interaction) view.cancelInteraction();
        view.commitTextEdit();
        view.commitLabelEdit();
        view.commitLaneEdit();
        view.mutate((d) => {
          d.nodes = clone(doc.nodes);
          d.edges = clone(doc.edges);
        });
        view.clearSelection();
        if (opts.fitView !== false) view.fitView();
        await view.flushSave();
        return;
      }
      const text = serializeDoc(doc);
      let file = this.app.vault.getAbstractFileByPath(path);
      if (file instanceof TFile) {
        await this.app.vault.modify(file, text);
      } else {
        const parts = path.split("/");
        parts.pop();
        let cur = "";
        for (const part of parts) {
          cur = cur ? cur + "/" + part : part;
          if (!this.app.vault.getAbstractFileByPath(cur)) await this.app.vault.createFolder(cur);
        }
        file = await this.app.vault.create(path, text);
      }
      if (opts.open === true) {
        const opened = await openView(path);
        if (opts.fitView !== false) opened.fitView();
      }
    };

    return {
      read: async (options) => {
        try {
          const path = resolvePath((options || {}).path);
          const { doc } = await load(path);
          return { ok: true, path, doc };
        } catch (err) {
          return { ok: false, error: msg(err) };
        }
      },
      draw: async (spec) => {
        try {
          if (!spec || typeof spec !== "object") throw new Error(__t("draw 需要一个对象参数"));
          const path = resolvePath(spec.path);
          const base = await load(path);
          const built = buildDrawDoc(base.doc, spec, uid);
          await save(path, built.doc, {
            fitView: spec.fitView !== false,
            open: base.view ? false : spec.open !== false,
          });
          return {
            ok: true,
            path,
            mode: built.mode,
            layoutApplied: built.layoutApplied,
            direction: built.direction,
            nodeCount: built.doc.nodes.length,
            edgeCount: built.doc.edges.length,
            nodes: built.doc.nodes.map((n) => ({
              id: n.id,
              type: n.type,
              shape: n.shape,
              text: n.text,
              file: n.file,
              x: n.x,
              y: n.y,
              w: n.w,
              h: n.h,
            })),
          };
        } catch (err) {
          return { ok: false, error: msg(err) };
        }
      },
      layout: async (options) => {
        try {
          const opts = options || {};
          const path = resolvePath(opts.path);
          const direction = layoutDir(opts.direction);
          const { doc } = await load(path);
          if (!doc.nodes.length) throw new Error(__t("画板里没有节点"));
          const positions = layoutPositions(doc.nodes, doc.edges, {
            direction,
            gapX: opts.gapX,
            gapY: opts.gapY,
          });
          for (const n of doc.nodes) {
            const p = positions.get(n.id);
            if (p) {
              n.x = p.x;
              n.y = p.y;
            }
          }
          for (const e of doc.edges) {
            if (e.kind !== "line") {
              delete e.fromSide;
              delete e.toSide;
              delete e.route;
            }
          }
          await save(path, doc, { fitView: opts.fitView !== false, open: opts.open === true });
          return { ok: true, path, direction, moved: positions.size, nodeCount: doc.nodes.length };
        } catch (err) {
          return { ok: false, error: msg(err) };
        }
      },
      check: async (options) => {
        try {
          const path = resolvePath((options || {}).path);
          const { doc } = await load(path);
          const issues = checkDoc(doc);
          return {
            ok: true,
            path,
            clean: issues.length === 0,
            issueCount: issues.length,
            issues: issues.slice(0, 200),
            nodeCount: doc.nodes.length,
            edgeCount: doc.edges.length,
          };
        } catch (err) {
          return { ok: false, error: msg(err) };
        }
      },
      toMermaid: async (options) => {
        try {
          const path = resolvePath((options || {}).path);
          const { doc } = await load(path);
          return { ok: true, path, mermaid: toMermaid(doc), nodeCount: doc.nodes.length, edgeCount: doc.edges.filter((e) => e.kind !== "line").length };
        } catch (err) {
          return { ok: false, error: msg(err) };
        }
      },
      exportPng: async (options) => {
        try {
          const opts = options || {};
          const path = resolvePath(opts.path);
          if (!opts.out || !String(opts.out).trim()) {
            throw new Error(__t("需要提供 out（PNG 输出路径，绝对路径或相对仓库根目录）"));
          }
          const view = findView(path) || (await openView(path));
          await wait(Number.isFinite(Number(opts.settleMs)) ? Number(opts.settleMs) : 300);
          const dataUrl = view.renderBoardToPng();
          if (!dataUrl) throw new Error(__t("画板是空的，没有可导出的内容"));
          const fs = require("fs");
          const nodePath = require("path");
          const raw = String(opts.out).trim();
          const abs = nodePath.isAbsolute(raw)
            ? raw
            : nodePath.resolve(baseDir() || process.cwd(), raw);
          const out = /\.png$/i.test(abs) ? abs : abs + ".png";
          fs.mkdirSync(nodePath.dirname(out), { recursive: true });
          const buf = Buffer.from(dataUrl.split(",")[1], "base64");
          fs.writeFileSync(out, buf);
          return { ok: true, path, out, bytes: buf.length };
        } catch (err) {
          return { ok: false, error: msg(err) };
        }
      },
    };
  }

  async createNewBoard() {
    const folder = String(this.settings.newFileFolder || "").trim();
    const folderPath = folder ? normalizePath(folder) : "";
    try {
      if (folderPath && !this.app.vault.getAbstractFileByPath(folderPath)) {
        await this.app.vault.createFolder(folderPath);
      }
      const base = folderPath ? `${folderPath}/${__t("未命名")}` : __t("未命名");
      let path = `${base}.lbrd`;
      let i = 1;
      while (this.app.vault.getAbstractFileByPath(path)) {
        path = `${base} ${i}.lbrd`;
        i += 1;
      }
      const file = await this.app.vault.create(path, serializeDoc(emptyDoc()));
      const leaf = this.app.workspace.getLeaf("tab");
      await leaf.openFile(file);
    } catch (err) {
      new Notice(__t(`新建画板失败：${msg(err)}`, `Failed to create board: ${msg(err)}`));
    }
  }
}

class LightBoardSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  openExternal(url) {
    try {
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      new Notice(__t("无法打开链接", "Unable to open link"));
    }
  }

  getSettingDefinitions() {
    const folders = this.app.vault
      .getAllLoadedFiles()
      .filter((f) => f instanceof TFolder && f.path && f.path !== "/")
      .map((f) => f.path)
      .sort((a, b) =>
        a.localeCompare(b, "zh-Hans-CN", { numeric: true, sensitivity: "base" })
      );
    const folderOptions = { "": __t("库根目录", "Vault root") };
    for (const f of folders) folderOptions[f] = f;
    const cur = String(this.plugin.settings.newFileFolder || "").trim();
    if (cur && !folderOptions[cur]) folderOptions[cur] = cur;
    const languageOptions = {
      auto: __t("自动（跟随 Obsidian）", "Auto (follow Obsidian)"),
      zh: "简体中文",
      en: "English",
    };

    return [
      {
        type: "group",
        cls: "lb-settings-group",
        items: [
      {
        name: __t("界面语言", "Interface language"),
        desc: __t("默认跟随 Obsidian。", "Follow Obsidian by default."),
        control: {
          type: "dropdown",
          key: "language",
          defaultValue: "auto",
          options: languageOptions,
        },
      },
      {
        name: __t("新建画板的默认文件夹", "Default folder for new boards"),
        desc: __t(
          "从库内已有文件夹中选择；旧文件不会自动迁移。",
          "Pick an existing vault folder; existing files are not moved."
        ),
        control: {
          type: "dropdown",
          key: "newFileFolder",
          defaultValue: "",
          options: folderOptions,
        },
      },
      {
        name: __t("显示网格背景", "Show grid background"),
        desc: __t(
          "画布点阵网格，与右上「更多」同步。",
          "Dot grid on the canvas; synced with the top-right More menu."
        ),
        control: { type: "toggle", key: "gridBackground", defaultValue: true },
      },
        ],
      },
      {
        type: "group",
        heading: __t("支持", "Support"),
        cls: "lb-settings-group",
        items: [
      {
        name: __t("问题反馈", "Feedback"),
        desc: __t(
          "遇到问题或有优化建议，请在 GitHub 提交 Issue。",
          "Found a bug or have a suggestion? Open an issue on GitHub."
        ),
        render: (setting) => {
          setting.addButton((button) =>
            button
              .setButtonText(__t("提交反馈", "Submit feedback"))
              .onClick(() => this.openExternal(ISSUES_URL))
          );
        },
      },
      {
        name: __t("关于", "About"),
        desc: `v${this.plugin.manifest.version} · rockdork`,
        render: (setting) => {
          setting.addButton((button) =>
            button
              .setButtonText(__t("GitHub 仓库", "GitHub repository"))
              .onClick(() => this.openExternal(REPO_URL))
          );
        },
      },
        ],
      },
    ];
  }

  /* 旧版 Obsidian 不支持 getSettingDefinitions 时，用经典 Setting 渲染同一份设置。 */
  display() {
    const { containerEl } = this;
    containerEl.empty();
    const flat = [];
    for (const groupDef of this.getSettingDefinitions()) {
      if (groupDef.type === "group" || groupDef.type === "list") {
        for (const item of groupDef.items || []) flat.push(item);
      } else {
        flat.push(groupDef);
      }
    }
    for (const def of flat) {
      const setting = new Setting(containerEl).setName(def.name).setDesc(def.desc);
      if (!def.control) {
        if (def.render) def.render(setting);
        continue;
      }
      const control = def.control;
      if (control.type === "toggle") {
        setting.addToggle((toggle) =>
          toggle
            .setValue(this.plugin.settings[control.key] !== false)
            .onChange(async (value) => {
              await this.setControlValue(control.key, value);
            })
        );
      } else if (control.type === "dropdown") {
        setting.addDropdown((dropdown) => {
          for (const [value, label] of Object.entries(control.options)) {
            dropdown.addOption(value, label);
          }
          dropdown
            .setValue(String(this.plugin.settings[control.key] || ""))
            .onChange(async (value) => {
              await this.setControlValue(control.key, value);
            });
        });
      }
    }
  }

  async setControlValue(key, value) {
    switch (key) {
      case "language": {
        this.plugin.settings.language = ["zh", "en"].includes(value) ? value : "auto";
        initUiLanguage(this.plugin.settings.language);
        await this.plugin.saveSettings();
        this.plugin.refreshLanguage();
        if (typeof this.update === "function") this.update();
        else this.display();
        break;
      }
      case "gridBackground": {
        this.plugin.settings.gridBackground = !!value;
        await this.plugin.saveSettings();
        for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
          const view = leaf.view;
          if (view instanceof LightBoardView) view.applyGridBackground();
        }
        break;
      }
      case "newFileFolder": {
        this.plugin.settings.newFileFolder = String(value || "").trim();
        await this.plugin.saveSettings();
        this.refreshDomState?.();
        break;
      }
      default:
        await super.setControlValue(key, value);
    }
  }
}

module.exports = LightBoardPlugin;
module.exports._test = {
  parseDoc,
  parseLbEmbedSize,
  parseLbSizeToken,
  lbEmbedViewportSize,
  lbEmbedFitScale,
  lbEmbedTransform,
  lbEmbedZoomAt,
  lbEmbedPanBy,
  toMermaid,
  renderBoardEmbedAsync,
  serializeDoc,
  emptyDoc,
  edgeGeometry,
  elbowPoints,
  roundedPath,
  chooseSides,
  nearestSide,
  anchorPoint,
  arrowPath,
  drawioColor,
  drawioStyle,
  drawioText,
  parseDrawioXml,
  parseDrawioContent,
  wrapCanvasText,
  bboxOfNodes,
  computeAlignSnap,
  computeResizeAlignSnap,
  collectAlignGuides,
  layoutPositions,
  buildDrawDoc,
  checkDoc,
  layoutDir,
  reorderByLayer,
  parseMermaid,
};