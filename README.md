# Astra Workspace 3.0

An offline project planner with a shared task model for the main table, Kanban and Gantt views. The sample boards include a product launch, a thermal module build and a client delivery.

[Download ZIP](https://github.com/love-joanne/astra-project-lab/archive/refs/heads/main.zip) · [中文初版](legacy/v1/README.md) · [Gantt](docs/gantt.png) · [Schedule impact](docs/impact.png)

![Grouped task table with owners, status, priority and dependencies](docs/table.png)

<details>
<summary>Kanban, Gantt, item details and schedule preview</summary>

![Kanban with editable cards](docs/kanban.png)
![Gantt view with dependency connectors](docs/gantt.png)
![Item details, subitems and related items](docs/details.png)
![A two-day delay and its effects on downstream tasks](docs/impact.png)

</details>

**Quick start**  Download and extract the entire ZIP. Open the top-level `index.html` in Chrome or Edge. For the original Chinese prototype, open `legacy/v1/index.html`. Before switching folders or browsers, export the workspace you want to keep.

中文版初版保留在 [legacy/v1](legacy/v1/)。从旧版迁移时，先在原浏览器、原文件位置导出 JSON，再在 3.0 的 **Import and export** 菜单中导入。

A local, English-language project workspace for desktop browsers. The three boards, people and updates are fictional. The interface, illustrations and scheduling engine are independent implementations.

## 快速开始

1. 先解压整个 ZIP 文件。保留同一文件夹中的 HTML、CSS 和四个 JS 文件。
2. 用 Chrome 或 Edge 双击打开 `index.html`，无需安装、登录或启动服务器。
3. 左侧可切换项目。主表、看板和甘特图共用项目数据。更改任务名、负责人、状态或时间后，切换视图就能看到结果。
4. 试一下改期。打开 **Thermal module build → Gantt**，把 **Machine the heat spreader** 的任务条向右拖两天。拖动时显示联动结果，松手整批生效。按 **Ctrl+Z** 撤销整批变更。也可点 **Dependencies → Open preview → 2 days** 查看所有变化，再决定是否应用。
5. 数据只存在当前设备的当前浏览器中。在移动文件夹、换浏览器或清理浏览器数据前，用顶栏 **Import and export → Export workspace** 备份。旧版 Flexible 导出的 JSON 可用 **Import JSON…** 作为新项目打开。

## Working with projects

- **Navigation**. Open Home for project summaries, My Work for items assigned to the selected local profile, or the star to pin a favorite. The sidebar plus creates a board. Use a board’s menu to rename, duplicate, export or archive it. Archived boards can be restored.
- **Main Table**. Click an item name to edit it, select a field to change it, or use a group’s Add item line and press Enter. Hover a row for its menu and detail button. Select several checkboxes for bulk changes. Add one level of subitems, move rows or groups by dragging, and resize columns at their right edge. Dragging an item while sorted returns the board to manual order.
- **Kanban**. Drag a card between status columns or reorder cards. Choose Card fields to show editable properties and Divide by to display swimlanes by group.
- **Gantt**. Drag the center of a bar to move an item and either end to change its duration. Hover for linked items. Use Auto fit, Day, Week, Month, Today or the zoom controls. Click a bar to open details.
- **Item panel**. Details shows fields, subitems and related work. Updates stores local notes. Activity Log records changes. Update drafts stay in memory during this session. Press Update to save a note.
- **Views**. Search, Person, Filter and Sort work across views of a board. Use Clear to reset filters and sorting. View settings beside the tabs picks the board’s default opening view. Switch the avatar to try a different local profile.
- **Shortcuts**. Ctrl+K searches all active boards. Ctrl+Z undoes the last workspace edit outside text fields. Escape closes a panel or cancels a drag. Up to 25 actions can be undone in the current session. A reload clears undo history.

## Scheduling

Dates use whole calendar days including both endpoints. Finish-to-start links require a successor to start at least one day after the latest predecessor finishes. A gap absorbs a delay. A collision pushes the successor forward by just enough days to retain its duration. The same rule applies through all dependent items, even when hidden by a filter. Moving a predecessor earlier does not pull other items forward. There is no working-day calendar.

Changes made in date or dependency dialogs wait for confirmation. Dragging in Gantt and the Move +2 days shortcut apply directly and can be undone as one action. Select View impact in the confirmation message to inspect the change. Circular links, missing predecessors and invalid dates are rejected. A parent and its subitems have separate schedules unless explicitly linked.

## Files and data

- Each copy uses browser local storage under `astra.workspace.v3.local`. Earlier prototypes use separate keys. The sample dates are based on the local calendar when a fresh workspace opens.
- **Export workspace** saves a v3 JSON snapshot of all boards, including archived boards, preferences and posted notes. Restoring it replaces the entire current workspace after confirmation. Export the current one first if it must be kept.
- **Export current board** saves one v3 board. Importing a board or a legacy Flexible / Astra v1 `kedu.prototype` file creates an additional board. Legacy items keep their names, owners, statuses, ranges and dependencies. They start in one group with Medium priority.
- Use a single editing tab. If another tab saves changes, the older tab pauses saving. Export any unsaved changes before reloading. If storage is unavailable, full or unreadable, use Export workspace before leaving the page.
- The app works offline with the bundled files. It has no cloud sync, sign-in, live collaboration or external notifications. All profiles share the same local workspace. JSON exports are plain text.
- Bounds are 100 boards, 500 items including subitems and 500 groups per board, dates from 2000 through 2100, and imports up to 20 MB. The browser’s actual storage quota may be lower.
