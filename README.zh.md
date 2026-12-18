# Light Board · 轻量无限画板

[English](README.md) | **简体中文**

Obsidian 里的轻量无限画板，数据存为单个本地 `.lbrd` JSON 文件。无账号、无外部服务、无构建步骤。

关键词：Obsidian 画板、无限画布、形状、便签、笔记卡片、分区、连线、Mermaid 导入、draw.io 导入、PNG 导出。

## 功能

- **形状**：圆角矩形、全圆角矩形、菱形、文本、便签、圆柱、平行四边形、梯形、三角形、六边形、星形、云朵、箭头、十字、泳道、时序图图形
- **分区**：可带标题、可调大小的背景分区；可「移除分区（保留内容）」
- **便签与笔记卡片**：便签是普通形状；笔记卡片渲染库内 Markdown 笔记，并可点击打开
- **连线**：曲线、折线、直线连接线，支持连线说明、箭头、线型与颜色；也支持独立直线。悬停节点边缘拖蓝色锚点连线；选中折线后可拖每段中点的圆形手柄修正走线，右键可「重置走线」
- **直接拖边调大小**：选中的形状、便签、文本、笔记卡片和分区，都有四个角把和四条边的拖拽把手
- **编辑**：双击改文字、对齐参考线与吸附、框选、复制 / 粘贴 / 创建副本、层级调整、撤销 / 重做、自动保存
- **导入导出**：Mermaid flowchart / stateDiagram / subgraph 转成画板原生元素；导入 draw.io 文件；导出 PNG 图片
- **画布**：点阵网格背景（与画板右上角「更多」里的开关同步）、缩放 / 平移 / 适配视图、键盘快捷键
- **中英双语界面**：默认跟随 Obsidian 语言——简体中文显示中文，其他语言一律显示英文；也可在插件设置中手动指定简体中文或 English
- **设置**：界面语言、新建画板的默认文件夹、网格背景、问题反馈（GitHub Issues）、关于 / GitHub 仓库
- **对 AI 友好**：`.lbrd` 是纯 JSON，字段有文档；脚本可通过 `app.plugins.plugins["light-board"].api` 读取、绘制、检查、导出画板

## 安装

### 手动安装

将以下文件放入你的库目录：

```text
<你的库>/.obsidian/plugins/light-board/
├── main.js
├── manifest.json
├── styles.css
└── FORMAT.md          （可选：数据格式与 AI 使用说明）
```

重启 Obsidian，或在「第三方插件」中启用 **Light Board**。

#### BRAT（可选）

在 BRAT 中添加仓库 `rockdork/light-board`，即可安装最新 GitHub Release。

## 使用

1. 点左侧功能区图标或命令「新建画板」创建 `.lbrd` 文件，也可在任意文件夹新建 `.lbrd` 文件。
2. 用左侧工具栏添加形状、分区、便签与连线；点击形状工具后在画布点击即可创建，也可从形状菜单拖出。
3. 选中形状后会显示样式工具栏；拖四角把手或四条边上的把手就能改大小；双击改文字。
4. 悬停选中节点的边缘出现蓝色锚点，拖到另一个节点即可连线。
5. 选中折线后拖每段中点的圆形手柄可固定走线；右键连线可改类型、箭头、颜色或「重置走线」。
6. 右键画布可快速新建 / 粘贴 / 适配视图；右上角「更多」里有网格背景、导入 draw.io、导出为图片。

## 设置

| 设置项 | 说明 |
|---|---|
| 界面语言 | `自动`（跟随 Obsidian）/ `简体中文` / `English`；修改后即时生效 |
| 新建画板的默认文件夹 | 从库内已有文件夹中选择（含「库根目录」）；旧文件不会自动迁移 |
| 显示网格背景 | 画布点阵网格，与右上「更多」同步 |
| 问题反馈 | 打开 GitHub Issues |
| 关于 | 显示当前版本，打开 GitHub 仓库 |

## 平台支持

仅支持桌面端 Obsidian（`isDesktopOnly: true`），需要 Obsidian 1.8.7 或更高版本。draw.io 压缩数据使用浏览器内置的 `DecompressionStream` 解压。

## 已知限制

- 仅支持桌面端，无移动端布局。
- 不做账号、协作、云同步或内置 AI 服务。

## 隐私与数据访问说明

- 画板数据只保存在本地库的 `.lbrd` 文件中；插件没有遥测、账号、上传或远程同步。
- **外部链接**：在插件设置页点击「提交反馈」或 GitHub 仓库按钮时，会在浏览器打开 GitHub；不点击不会发起任何网络访问。
- **库内笔记**：笔记卡片引用并渲染当前库内的 Markdown 笔记，点击后在 Obsidian 标签页中打开。
- **库外文件访问**：导入 draw.io 时只读取你在系统文件选择框中选择的文件；导出图片只写入你在保存对话框中选择的位置。
- **剪贴板**：只有在你使用复制 / 剪切 / 粘贴时才读写系统剪贴板。

## 数据格式与 AI 使用

数据格式、字段说明与脚本 API 见 [FORMAT.md](FORMAT.md)。

## 开发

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

## 反馈

发现 bug 或有优化建议，可在插件设置页点击「提交反馈」，或访问：

<https://github.com/rockdork/light-board/issues>

## 许可

本项目使用 [MIT License](LICENSE)。

部分图标路径样式参考自 [Lucide](https://lucide.dev/) 与 [Feather Icons](https://feathericons.com/)，许可声明见 [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md)。
