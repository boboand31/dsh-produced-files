# 产出文件（dsh-produced-files）

在聊天输入框下方加一个「产出文件」文件夹按钮，点开后是一个跨会话的产出概览面板，列出通过 DSH 产出的各类文件（Word、PDF、PPT、Excel、图片、代码/文本及其他类型）和产出的文件夹，并可按类型筛选显示。

![产出文件插件界面示意：按会话分组，同一列表中混合展示 Word 文档、PPT 演示文稿与图片等产出](docs/preview.png)

*界面示意（示例数据）：列表中混合展示 Word 文档（蓝色 W）、PPT 演示文稿（橙色 P）与图片（青绿色图标），并按会话分组、自动着色；还支持 PDF、Excel、代码/文本、其他文件与文件夹。*

## 安装

**环境要求**：DeepSeek Harness `0.3.0-rc.2` ～ `0.3.x`，以及 `0.4.0-alpha.1` ～ `0.4.x`（`0.3.0-rc.5` 上实测；`0.4.0-alpha.1` 按官方升级指南与源码完成适配）；Desktop 或 Web 版均可。DSH `0.2.x` 的用户请使用 [v0.2.0 Release](https://github.com/boboand31/dsh-produced-files/releases/tag/v0.2.0)。点击文件夹行打开系统文件管理器：Windows 用 `explorer.exe`，macOS 用 `open`，Linux 用 `xdg-open`。

### 方式一：从 GitHub 直接安装（推荐）

在 DSH 侧边栏打开 **Plugins（插件）**，点击 **Add plugin（添加插件）**，在输入框中填入 Git 地址：

```
github:boboand31/dsh-produced-files
```

确认安装；装完如果未自动启用，在 Plugins 页面打开该插件的开关。刷新 DSH 窗口后，输入框下方就会出现「产出文件」按钮。

也可以在会话里让 agent 调用插件管理工具：

```
plugin_manager(action: "install_bundle", target: "github:boboand31/dsh-produced-files")
```

> 提示：此方式需要主机能够访问 GitHub；DSH `0.3.x` 的桌面/Web 配置自带插件管理器。如果安装时提示无法访问 GitHub 或超时，请改用方式二。

### 方式二：下载 Release 压缩包安装

1. 打开 [Releases](https://github.com/boboand31/dsh-produced-files/releases) 页面，下载最新版本的 `dsh-produced-files-<版本>.zip`；
2. 解压到任意目录；压缩包内有一层 `dsh-produced-files/` 文件夹，请找到其中包含 `package.json` 的那一层；
3. 在 DSH 的 **Plugins（插件）** 页面点击 **Add plugin（添加插件）**，粘贴该文件夹的**绝对路径**（例如 `D:\plugins\dsh-produced-files`）并确认安装；
4. 刷新 DSH 窗口。如果插件没有自动启用，在 Plugins 页面打开它的开关。

也可以让 agent 调用 `plugin_manager(action: "install_bundle", target: "<解压后的绝对路径>")`。

### 从源码安装 / 手动更新

```bash
git clone https://github.com/boboand31/dsh-produced-files.git
```

然后在 DSH 的 **Add plugin** 中填入克隆目录的绝对路径；或者在 Plugins 页面移除旧版本后重新安装。插件没有构建步骤，也不需要安装任何 npm 依赖。

### 卸载

在 **Plugins（插件）** 页面打开「产出文件」的卡片并移除（Remove），或者让 agent 调用：

```
plugin_manager(action: "remove_bundle", target: "dsh-produced-files")
```

## 功能

- 「产出文件」按钮显示在输入框下方的 dock 区域；有数据后按钮上会带产出总数（文件 + 文件夹）。
- 面板汇总**所有会话**的产出，按最近一次产出的时间倒序排列，并支持：
  - 「全部 / 本会话」范围切换；
  - 按文件名、完整路径、交付说明、会话标题或工作目录搜索；
  - 右上角 **「分组」** 开关（位于最左）：按会话把产出分组，同一会话的文件收进带颜色的分组标题下；组头显示同色圆点、彩色会话名、`N 个文件`、最新时间和折叠箭头；组内行不再重复会话行；每行最左侧有 3px 同色竖条。分组偏好保存在浏览器本地，默认开启；
  - 点击分组标题里的 **会话名** 可筛选到该会话（再次点击取消）；关闭「分组」后恢复平铺列表，此时每行的会话名是可点击的彩色胶囊，同样可以点选筛选；选中后在工具栏下方出现「会话：<标题> ✕」筛选条，右侧有「仅显示该会话」提示和「清除筛选」按钮；切换「全部 / 本会话」范围会清除会话筛选；
  - 右上角 **「筛选」** 按钮（位于分组与刷新之间）：弹出的面板中可按类型勾选要显示的产出——Word、PDF、PPT、Excel、图片、代码/文本、其他、文件夹，每个类型旁显示数量，并提供「全选」和「仅文档」两个快捷选项；筛选偏好保存在浏览器本地，下次打开仍然生效；
  - 「隐藏缺失」开关（默认打开）隐藏磁盘上已不存在的文件，并显示缺失数量（只统计当前类型筛选下可见的文件）；
  - 点击文件行，在右侧边栏预览（Office、PDF、图片、代码等由宿主预览器处理）；
  - 点击文件夹行，在系统文件管理器中打开该文件夹；
  - 行尾有两个按钮：左侧「复制路径」和右侧「显示文件位置」；「显示文件位置」的图标与行为与右侧边栏打开文件时右上角的同名按钮一致——在 DSH 0.3 / 0.4 中均通过 `desktopFiles.open({ path, action: "reveal" })` 在系统文件管理器中定位并选中该文件或文件夹，失败提示也一致，不会关闭面板（插件会按 DSH 版本自动解析 `remote:desktopFiles` 或 `remote.desktopFiles` 服务）；
  - 刷新按钮重新扫描会话日志。
- 面板关闭再打开（包括预览后再次打开）时会保留搜索词、范围、会话筛选和分组折叠状态、滚动位置（同会话内）；切换到另一个会话时重置为「全部」、空搜索并清除会话筛选和折叠状态。
- 键盘：打开后焦点落在搜索框，Tab / Shift+Tab 在面板内循环，Esc 优先关闭筛选弹层，再按一次关闭面板并回到「产出文件」按钮。

## 显示规则

Host 返回所有通过 DSH 产出的文件和推断出的产出文件夹；面板按扩展名把文件分为以下类型，供「筛选」使用（大小写不敏感）：

- Word：`.doc` `.docx` `.docm` `.dot` `.dotx`
- PDF：`.pdf`
- PowerPoint：`.ppt` `.pptx` `.pptm` `.pps` `.ppsx`
- Excel：`.xls` `.xlsx` `.xlsm` `.xlsb`
- 图片：`.png` `.jpg` `.jpeg` `.gif` `.webp` `.bmp` `.svg` `.ico` `.tif` `.tiff` `.avif` `.heic` `.heif`
- 代码/文本：`.py` `.js` `.mjs` `.cjs` `.jsx` `.ts` `.tsx` `.json` `.md` `.txt` `.html` `.css` `.scss` `.yml` `.yaml` `.toml` `.sh` `.bat` `.ps1` `.c` `.cpp` `.h` `.java` `.go` `.rs` `.rb` `.php` `.sql` `.xml` `.qml` `.ipynb` 等常见代码、脚本、配置与文本文件（完整列表见 `client.js` 的 `CODE_EXTENSIONS`）
- 其他：不在上述分类中的文件（如 `.zip`、`.csv`、`.exe` 等）
- 文件夹：推断出的产出文件夹

**产出文件夹**：对「交付（present）的文件」以及 Word / PDF / PPT / Excel 文档，向上找到最近的通用容器（会话工作目录、用户主目录、Desktop / Documents / Downloads / Pictures 等及其中文名、OneDrive 目录，或盘符根），取容器下的第一层目录作为文件夹条目；`_` 或 `.` 开头的目录以及 `node_modules`、`dist`、`build` 等目录会被忽略。例如工作区下 `教程项目/_scripts/*.py` 中的交付文档会让 `教程项目` 出现在列表里，而 `_scripts` 不会被列为文件夹。
文件夹条目的会话、来源标签和时间只聚合「使其成为文件夹条目的证据文件」（交付文件或上述文档）；行内「含 N 个文件」按当前可见（受类型筛选与「隐藏缺失」影响）的所列文件实时统计，没有可见文件时不显示数量。

每行显示名称、类型标识、来源标签（文件夹 / 交付 / 写入 / 编辑 / 变更）、说明、完整路径、会话标题、时间；文件另显示大小。Word 为蓝色 W，PDF 为红色 PDF，PowerPoint 为橙色 P，Excel 为绿色 X，图片为青绿色图片标识，代码/文本为深灰色 `<>` 标识，其他为灰色省略号标识，文件夹为文件夹图标。磁盘上已不存在的文件会标注「已不存在」且不可预览。

每个会话按会话 ID 哈希到色相分配一个稳定颜色，并与当前文字颜色混合以保证浅色/深色主题下的可读性；同一会话在分组标题、行首 3px 色条、平铺列表的会话胶囊和会话筛选条上使用同一颜色。分组按组内最新产出的时间倒序排列，组内仍按时间倒序；分组标题左侧的会话名可点击筛选，右侧箭头可折叠/展开该组；带 `__none__`（无会话信息）的条目不能按会话筛选。筛选「图片」或「代码/文本」时，颜色和分组能让人一眼分辨哪些文件来自同一次会话。

## 数据来源

Host 端插件通过 `ctx.sessionPersistence` 读取已持久化的会话日志，统计：

1. `deliverables/presented` 事件：用 `present` 工具声明的交付文件；
2. 成功的 `write` / `edit` 调用，以及 `str_replace_editor` 的 create / str_replace / insert / undo_edit 命令；
3. 当前 Host 进程内仍保留的 `workspaceChanges.summary(...)` 变更摘要（会包含 git 快照覆盖到的、由 shell 命令改动的文件）。

结果按绝对路径去重并合并，Host 返回所有产出文件和推断出的产出文件夹；类型筛选完全在浏览器端进行，不会改变扫描结果。

## 已知限制

- **未记录的文件不会出现**：用 `pwsh` / Python 等脚本生成、但没有调用 `present`、也没有进入当前 Host 变更摘要的文件不会出现在列表里（Host 重启后历史回合的变更摘要也不可用）。用 `present` 交付、`write` / `edit` 工具写入或编辑、或进入变更摘要的文件（包括图片、代码等）都会出现。
- 文件夹条目是启发式推断（「包含交付文件或 Word/PDF/PPT/Excel 文档的第一层目录」），不代表模型明确声明过该文件夹为交付物。
- 列表只记录路径与元数据，不保存文件内容；文件被移动或删除后无法预览。
- 预览依赖文件所属会话仍存在于会话存储中，且文件仍在磁盘上。
- 打开文件夹由 Host 调用系统文件管理器（Windows 为 `explorer.exe`），需要 Host 进程有权限启动该进程；该接口只接受当前列表中已有的路径，并要求 `Content-Type: application/json`、拒绝跨源的 HTTP `Origin`。文件行的「显示文件位置」和右侧边栏预览的同一按钮一样依赖 Host 桌面能力，Host 不支持时会提示“无法显示文件位置，请重试”。
- 路由 `GET /api/dsh-produced-files` 与 `POST /api/dsh-produced-files/reveal` 在 DSH 0.3 中声明 `auth: 'required'`，与宿主其他 API 一样需要 DSH 浏览器会话的 Peer 认证，并受 Host / Origin 来源校验保护；未认证请求会被拒绝。
- Host 会在内存中按会话缓存扫描结果，以会话持久化的 revision 判断是否需要重新读取；只读取有变化的会话日志。

## 作者

boboand31（GitHub：[@boboand31](https://github.com/boboand31)）

如果觉得好用，欢迎点个 Star ⭐；也欢迎提 Issue 或 PR。

## 版本记录

- **v0.4.1**：修复在 DSH `0.3.x` 上点击行尾「显示文件位置」（小文件夹图标）只提示「无法显示文件位置，请重试」、不打开系统文件管理器的问题。原因是解析 `desktopFiles` 服务时，未注入命名空间的上下文直接读取 `ctx.remote.desktopFiles` 会被 Cordis 拒绝并抛错，导致已通过 `ctx.get` 找到的服务没被使用；现在每个查找都单独隔离并安全回退。已在 DSH `0.3.0-rc.5` 上实测可以打开文件管理器并定位文件；`0.4.x` 的 `remote:desktopFiles` 解析路径保持不变。
- **v0.4.0**：兼容 DSH `0.4.x`（`0.4.0-alpha.1` 起），同时继续支持 `0.3.x`。DSH 0.4 把 Cordis 关联服务键从 `remote.desktopFiles` 改为 `remote:desktopFiles`；客户端不再写死带版本的注入键，而是在点击时按顺序解析 `remote:desktopFiles`（0.4）与 `remote.desktopFiles`（0.3），`inject` 只保留通用的 `remote`。`engines.dsh` 更新为 `>=0.3.0-rc.2 <0.4.0 || >=0.4.0-alpha.1 <0.5.0-0`。功能与 v0.3.0 相同。
- **v0.3.0**：适配 DSH `0.3.x`——「显示文件位置」改用 `remote.desktopFiles.open({ path, action: "reveal" })`（文件与文件夹都在系统文件管理器中定位选中）；HTTP 路由声明 `auth: 'required'`；`engines.dsh` 更新为 `>=0.3.0-rc.2 <0.4.0-0`。功能与 v0.2.0 相同，DSH `0.2.x` 用户请继续使用 v0.2.0。
- **v0.2.0**：支持全类型文件（Word / PDF / PPT / Excel / 图片 / 代码文本 / 其他）与产出文件夹；按类型筛选；按会话分组、可点击会话名筛选、行首同色竖条、可折叠分组；行尾「复制路径」+「显示文件位置」（与右侧边栏预览按钮同接口）；会话专属颜色标签与文件类型图标。
- **v0.1.0**：首个版本，仅列出 Word / PDF / PPT / Excel 文档与产出文件夹，支持筛选（仅文档）、隐藏缺失、右侧边栏预览与打开文件夹。
