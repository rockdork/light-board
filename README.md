# Light Board · Lightweight Infinite Whiteboard

[简体中文](README.zh.md) | **English**

A lightweight infinite whiteboard inside Obsidian, stored in a single `.lbrd` JSON file. No account, no external service, no build step.

Keywords: Obsidian whiteboard, infinite canvas, shapes, sticky notes, note cards, frames, connectors, Mermaid import, draw.io import, PNG export.

## Features

- **Shapes**: rounded rectangle, pill, diamond, text, sticky note, cylinder, parallelogram, trapezoid, triangle, hexagon, star, cloud, block arrow, plus, swimlanes, and sequence-diagram shapes
- **Frames**: resizable background frames with titles; remove a frame and keep its contents
- **Sticky notes and note cards**: sticky notes are plain shapes; note cards render a Markdown note from the vault and open it in a new tab
- **Connectors**: straight, elbow and curve connectors with optional labels, arrows, line style and color; free lines also supported. Drag connector anchors on node edges, drag the round handle on an elbow segment to fix its routing, or reset routing from the context menu
- **Direct resizing**: every selected shape, sticky note, text, note card and frame has corner handles as well as draggable edges on all four sides
- **Editing**: inline text editing, alignment guides and snapping, marquee selection, copy / paste / duplicate, layer ordering, undo / redo, auto-save
- **Style templates**: apply restrained one-click templates (Plain / Ink / Slate / Dashed / Highlight / Azure) or save the current style as your own
- **Embed in notes**: `![[board.lbrd]]` shows a read-only thumbnail; click to open the board. Size the viewport with `![[board.lbrd|480]]` / `![[board.lbrd|480x320]]`; zoom with the toolbar buttons or `Ctrl(⌘)+wheel`, drag to pan, use fit-to-window; auto-refreshes when the board changes while keeping zoom/pan
- **Find & focus**: `Cmd/Ctrl+F` searches the board, highlighting matching nodes / connector labels and dimming the rest; Enter jumps to the next match. Select nodes and choose **Focus selection** to zoom to them and dim everything else; Esc exits
- **Import / export**: Mermaid flowcharts, state diagrams and `subgraph` blocks become native board elements; import draw.io files; export the board as PNG
- **Customizable canvas**: dot grid background (also toggleable from the board's More menu), zoom / pan / fit view, keyboard shortcuts
- **Bilingual interface**: follows Obsidian's language by default — Simplified Chinese shows Chinese, all other languages show English. You can also force 简体中文 or English in plugin settings
- **Settings**: interface language, default folder for new boards, grid background, feedback (GitHub Issues), and about / GitHub repository
- **AI friendly format**: `.lbrd` is plain JSON with a documented schema; an `app.plugins.plugins["light-board"].api` bridge lets scripts read, draw, check and export boards, and convert a board back to Mermaid

## Installation

### Manual installation

Copy the following files into your vault:

```text
<your-vault>/.obsidian/plugins/light-board/
├── main.js
├── manifest.json
├── styles.css
└── FORMAT.md          (optional: data format and AI usage notes)
```

Restart Obsidian, then enable **Light Board** under Community plugins.

#### BRAT (optional)

Add the repository `rockdork/light-board` in BRAT to install the latest GitHub release.

## Usage

1. Click the ribbon icon or run **New board** to create a `.lbrd` file, or create a `.lbrd` file in any folder.
2. Use the left toolbar to add shapes, frames, sticky notes and connectors. Click a shape once to draw it, or drag shapes from the tool menu.
3. Select a shape to see its style toolbar; drag its corner handles or any of the four edge handles to resize it. Double-click to edit text.
4. Hover over a selected node's edge to show the blue anchors; drag an anchor to another node to connect.
5. Drag the round handle on an elbow connector segment to fix the routing; right-click a connector to change its type, arrow, color or reset routing.
6. Right-click the canvas for quick actions; use the top-right **More** menu for the grid toggle, draw.io import and PNG export.

## Settings

| Setting | Description |
|---|---|
| Interface language | `Auto` (follows Obsidian), `简体中文`, `English`; applies immediately |
| Default folder for new boards | Pick an existing vault folder (including Vault root); existing files are not moved |
| Show grid background | Dot grid on the canvas; synced with the top-right More menu |
| Feedback | Opens GitHub Issues |
| About | Shows the current version and opens the GitHub repository |

## Platform

Desktop Obsidian only (`isDesktopOnly: true`), Obsidian 1.8.7 or later. Analysis of draw.io compressed data uses the browser's built-in `DecompressionStream`.

## Known limitations

- Desktop only; no mobile layout.
- No account, collaboration, cloud sync, or embedded AI service.

## Privacy and data access

- Board data is stored only in the local `.lbrd` file in your vault. The plugin has no telemetry, accounts, uploads, or remote sync.
- **External links**: Clicking **Submit feedback** or the GitHub repository button opens GitHub in your browser. No network request is made unless you click.
- **Vault notes**: Note cards reference Markdown notes inside the current vault and render their contents. Notes are opened in an Obsidian tab.
- **Files outside the vault**: draw.io import reads only the file you choose in the system file picker. PNG export writes only to the location you choose in the save dialog.
- **Clipboard**: copy / cut / paste on the board reads and writes the system clipboard only when you use those actions.

## Data format and AI usage

The data format, field reference and script API are documented in [FORMAT.md](FORMAT.md).

## Development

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

## Feedback

Found a bug or have a suggestion? Open plugin settings and click **Submit feedback**, or visit:

<https://github.com/rockdork/light-board/issues>

## License

[MIT License](LICENSE).

Some icon path styles are inspired by [Lucide](https://lucide.dev/) and [Feather Icons](https://feathericons.com/). See [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md) for their license notices.
