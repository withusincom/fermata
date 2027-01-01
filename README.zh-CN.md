<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.svg">
    <img src="docs/images/logo.svg" width="36" height="36" align="absmiddle" alt="">
  </picture>
  fermata
</h1>

<p align="center"><b>在 AI 动手写代码之前，先把每个页面亲手点一遍。</b></p>

<p align="center">
  <img src="docs/images/loop-en.gif" width="740" alt="输入“Lock the login after 5 wrong passwords”（密码输错 5 次就锁定登录）：AI 先问一个问题，然后在写任何应用代码之前，把登录页面画成草稿。草稿切换到 Locked（已锁定）状态，变动的部分用彩色边框标出，最后回复“Looks right. Build it.”（没问题，做吧）">
</p>

<p align="center">
  <a href="https://withusincom.github.io/fermata/examples/seat-booking-en/fermata/#AUTH-01/locked">试用这份草稿</a> · <a href="https://withusincom.github.io/fermata/">主页</a> · <a href="README.md">English</a> · <a href="README.ko.md">한국어</a>
</p>

```sh
npx skills add withusincom/fermata
```

装好之后，照常向 AI 提要求就行，比如 `密码输错 5 次就锁定登录`。有了 fermata，AI 会先画出页面：一份可点击的交互原型与页面规格说明（화면설계서 / screen spec），把每种情况都覆盖到，然后停下。你让它做，它才开始写代码。环境要求、Claude Code 插件和其他安装方式见[下文](#安装)。

画一份草稿，AI 要工作 81 秒，花费 $0.45（用 Claude Sonnet 5.5 记录的 10 次运行的中位数）。[测量方法](#实测数据)

fermata 没有遥测，也没有 hook，只有一份普通的 `SKILL.md` 和六个脚本。[隐私说明](#隐私)

## 和 plan mode 有什么不同？

| | 写代码之前，你会拿到 | 你怎么检查 |
| --- | --- | --- |
| Plan mode | 一份文字计划 | 阅读 |
| [Spec Kit](https://github.com/github/spec-kit) | 规格、计划和任务清单，都是 Markdown | 阅读 |
| fermata | 页面本身，包含每种情况：失败、空状态、加载中 | 亲手点一遍 |

文字计划也会在写代码前列出各种情况，但问题埋在聊天文字里，代码写完后计划也就没了。在 `examples/seat-booking-en` 上的同题对比测试中（每种方式各跑 5 次，Claude Sonnet 5.5），先要文字计划和使用 fermata 在写代码前展示的情况数量相近（10 种里的中位数都是 8–9 种），区别在于你审阅什么、最后留下什么：fermata 用可以点选的选项对话框询问未定的产品决策（5/5 对比 0/5），在写代码前给出可点击、可切换状态的线框图（5/5——取消确认也全部做进了应用界面，而文字计划 5 次都退回用 `window.confirm`），完成后还留下一份经过检查、关联到代码行的 `fermata/` 规格说明（5/5 对比 0/5）。这份规格说明还能打包成单个 `.html` 文件发送，或导出为矢量 SVG 拖进 Figma 编辑。代价是更慢、更贵：在涉及多个页面的那项改动中，从提出请求到代码完成，fermata 的中位数是 214 秒和 $1.06，文字计划是 46 秒和 $0.23。[完整数据与局限](#实测数据)

fermata 适用于会改变用户所见所做的改动。重构和测试会跳过草稿。

## 为什么做它

Vibe coding（氛围编程）让能做出应用的人比以往任何时候都多。但把开发交给 AI 之后，很容易迷失方向。

fermata 这个名字取自乐谱上表示停留的延长记号。它不会凭一句话就做出整个应用，而是一步一步写规格说明，每写完一步就停下，让你点一遍，说出还缺什么。每个页面都会写全各种情况：成功、失败、空状态、加载中，以及怎么返回。不清楚的地方，它会先问你。

## 先看草稿

让 AI 开发新功能或做改动时，fermata 会先出草稿：把改动涉及的页面，连同每种情况，做成一份可以点击的规格说明，然后停在这里。你可以指出还缺什么，也可以让它开始做；它会照草稿实现，并告诉你成品与草稿有哪些不同。

![“Lock the login after 5 wrong passwords”（密码输错 5 次就锁定登录）的草稿：登录页面处于锁定状态，变动的部分用彩色边框标出，每项计划变更都写在当前行为旁边](docs/images/draft-first-en.png)

这份草稿就在 [`examples/seat-booking-en`](examples/seat-booking-en/fermata/index.html) 中：变动的部分用彩色显示，旁边写着应用目前的行为。

- 对于已有的应用，它只写页面中改动涉及的部分：应用现有的内容照原样画，要变的部分画成改动后的样子，标为“计划变更”，并在规格说明中用彩色显示。页面的其余部分只用灰色虚线框占位。
- 它会去找用来运行或控制这项工作的页面。只有你说没有这样的页面，它才只给出规格说明，不画线框图（`JOB-01`、`JOB-02`……）。
- 以下情况它会跳过草稿：重构和测试；把某个文案或数值从 A 改成 B（例如上限从 3 改成 5）；你让它跳过。如果项目已有规格说明，这类改动完成后，它会把规格说明更新到最新。
- 如果只改颜色或字体，灰度的规格说明体现不出来：它会用文字说明要改什么，然后等你确认。
- 停下来时，它也会在聊天中展示改动：用图片对比每个页面改动部分的前后样子，新加的显示为绿色，修改的显示为蓝色，删除的显示为红色，图片下方只写这些部分的规则和各种情况。在无法显示图片的终端中，它会改用文字画出页面。
- 每次改动都会成为规格说明的一个新版本。页面会标出新加、修改和删除的地方，旧版本则按当时的样子打开（见[生成的文件与页面](#生成的文件与页面)）。
- 如果你确认了草稿，但打算以后再实现，规格说明会把它标为“已确认 · 未实现”，直到实现为止。

AI 工具只在自己判断合适时才会加载技能，所以有时会漏掉草稿。想每次都先看到草稿，就在项目的 `CLAUDE.md` 或 `AGENTS.md` 中加上这一行：

```text
在编写或修改任何会改变用户所见所做内容的代码或设计之前，先使用 fermata 技能给出草稿并等待我确认。
```

## 工作方式

fermata 是给 AI 编程工具用的技能（skill）。你照常和 AI 对话，它分三个阶段把规格说明写进你的项目，每个阶段结束都会停下，让你点一遍，说出还缺什么。

1. **主要功能。** 它先读项目中已有的说明，再提出主要功能和入口页面（新手引导、注册、登录、首页……）。不清楚的地方它不会猜，而是在动笔前提问，每个问题都附上推荐答案。在带有提问工具的 AI 工具（Claude Code）中，你点选项回答；没有回答的问题按推荐答案处理。
2. **可点击的粗略流程。** 入口页面 → 功能流程 → 互相链接的粗略页面。从第一个页面可以点到其他每一个页面。
3. **逐个细化功能。** 每个编号都成为功能规格中的一行：功能说明、前置条件、规则、数据，以及每种情况（成功、失败、取消、网络错误、异常）。提示语只写一次；空状态、加载中等状态可以切换查看。

<img src="docs/images/demo-en.gif" width="640" alt="点击浏览读书会示例：切换加载中和失败状态，搜索，然后点 Join（加入）进入下一个页面">

## 安装

环境要求：

- Skills CLI（`npx skills`）需要 Node.js 22.20 或更高版本。Claude Code 和 Codex 的插件不需要它。
- 脚本需要 Node 18 或更高版本。
- `look.mjs` 和 `export.mjs` 需要 Chrome、Chromium、Edge 或 Brave（也可以把 `FERMATA_BROWSER` 设为浏览器可执行文件的路径）。

```sh
npx skills add withusincom/fermata
```

这条命令使用 [Skills CLI](https://skills.sh)。请在项目目录中运行：它会询问要为哪些 AI 工具安装，然后把 fermata 装进该项目（Claude Code 会装到 `.claude/skills/fermata`）。加上 `-g` 则安装到 `~/.agents/skills`，装一次，所有项目都能用。更新或卸载：

```sh
npx skills update fermata
npx skills remove fermata
```

如果安装时用了 `-g`，这两条命令也要加上 `-g`。

不使用 Skills CLI 时，把本仓库的 [`skills/fermata`](skills/fermata) 文件夹复制到项目的 `.claude/skills/`（Claude Code）或 `.agents/skills/`（Codex、Cursor、Gemini CLI、OpenCode 等）中。

### Claude Code 插件

在 Claude Code 2.1.275 或更高版本中，输入：

```
/plugin install fermata --marketplace withusincom/fermata
```

在更早的版本中，先输入 `/plugin marketplace add withusincom/fermata`，再输入 `/plugin install fermata@fermata`。本仓库本身就是插件市场。插件只包含这一个技能，没有 hook；它会为你的所有项目安装，技能名显示为 `fermata:fermata`。更新或卸载时，在终端中运行：

```sh
claude plugin update fermata@fermata
claude plugin uninstall fermata@fermata
```

### Codex 插件

在终端中运行：

```sh
codex plugin marketplace add withusincom/fermata
codex plugin add fermata@fermata
```

本仓库同时也是 Codex 插件市场。插件会为你的所有项目安装，技能名显示为 `fermata:fermata`。更新或卸载：

```sh
codex plugin marketplace upgrade fermata
codex plugin remove fermata@fermata
```

请只用一种方式安装 fermata。如果插件与 `.claude/skills` 或 `.agents/skills` 中的副本同时存在，AI 会看到两个相同的技能。

## 支持的工具

fermata 只是一份普通的 `SKILL.md` 加六个脚本，没有 hook，所以能读取 Agent Skills 的工具都可以加载它。

| 工具 | | 备注 |
| --- | --- | --- |
| Claude Code | 已测试 | 用提问工具提问，你点选项即可。 |
| Codex | 已测试 | 在 Codex CLI 0.163 中测试过：一份改动草稿，以及一个新应用的功能列表和流程。做新应用时，它在聊天中提问；画草稿时，它没有提问。它的沙箱会拦截页面检查，见[常见问题](#常见问题)。它无法在后台等待规格说明页的消息：你在页面对话框中写完后，要告诉它“查看页面备注”，才能得到回复。 |
| 其他能读取 Agent Skills 的工具 | 未测试 | 可以加载。Skills CLI 可安装到 OpenCode、Claude Code、Codex、Cursor 和另外 75 个工具。 |

## 怎么和它说

用你自己的话向 AI 提要求就行。规格说明页的界面标签和按句分行的排版支持简体中文（`<html lang="zh">`）、英语和韩语。

| 中文 | English |
| --- | --- |
| 给我的读书会应用做一份页面规格说明 | Make a screen spec for my book club app |
| 可以，就按这个来 | Looks good, go ahead |
| 细化加入读书会的功能 | Detail the join feature |
| 看看加入读书会的页面，测试一下 | Look at the join screens and test them |
| 加一个退出读书会的页面 | Add a screen for leaving a club |
| 给这个应用做一份页面规格说明（已经做好的应用） | Make a screen spec of this app (one you've already built) |
| 密码输错 5 次就锁定登录（fermata 会先出草稿） | Lock the login after 5 wrong passwords (fermata drafts it first) |
| 没问题，做吧（看过草稿之后） | Looks good, build it (after the draft) |
| 草稿确认了，以后再实现 | The draft is confirmed, build it later |

## 用于已有项目

对已经做好的应用，说“给这个应用做一份页面规格说明”即可。fermata 会根据代码梳理出页面地图，然后停下；你确认地图后，它为每个页面写出骨架，主要区块用灰色虚线框表示。之后，它只细化你要求的功能，一次一个。

- 除了代码，它还会读取项目中的 AI 工作记录，例如计划、设计文档和测试截图。记录与代码不一致，或有不清楚的地方时，它在每个阶段都会提问：关于整个应用的，在动笔前问；关于单个页面的，在规格说明页上问。
- 每个页面都列出源文件，每个条目和结果都标明出自代码的哪个位置，鼠标指向时显示。每个页面还会注明它是与运行中的应用比对过（已核对实际画面），还是只读过代码（仅代码核对）。
- 它会在本地地址上提供规格说明（`serve.mjs`），从粗略流程阶段起，还会同时运行你的应用。关于页面的问题写在所涉及的部分上，并附带选项：你在规格说明页上选一个，或自己写答案，然后发送。设备框上方的“设计稿 | 实际应用”可以切换到运行中的应用，显示该页面地址上的画面。
- 你想要的改动会以“计划变更”写在当前行为旁边；从代码中看不出来的内容，会在对应的部分写成“待确认”问题。
- 准确性：`check.mjs` 会把每条提示语与代码逐字比对；如果把笔记（`.md`）当作依据引用，它会报错。`look.mjs --app` 会把运行中应用的页面与规格说明中的页面一并截图。
- 编写规格说明时，它不会改动应用代码；只有在你看过草稿并让它开始做之后，它才改代码。对于需要登录的页面，它只用测试账号登录：项目自带的，或你提供的；没有测试账号时，这些页面会标为“仅代码核对”。

## 生成的文件与页面

```
fermata/
  index.html   规格说明，双击打开
  context.md   应用整体备注：使用者、语气、术语、决策、待定问题
  flows.js     入口页面、各自的功能、每个功能的页面和进度
  versions.js  规格说明的旧版本，有过改动后才会生成
  screens/     每个页面一个文件：AUTH-01.js、CLUB-01.js、…，以及公共规则 RULE-01.js
  runtime/     fermata.js 和 fermata.css，从技能中复制
```

![读书会示例：上方是入口页面的标签栏、功能，以及夹在前后页面卡片之间的当前页面；下方是带编号标记的线框图和它的说明表格](docs/images/spec-page-en.png)

规格说明页从上到下依次是：

- **顶栏和总览（`#/`）**：窗口顶部的栏左侧是规格说明的标题和“流程”，右侧是颜色说明、版本和 Watch。点标题会打开整份规格说明的总览：共有多少个页面、计划变更和问题；按页面归类的“计划变更”和“待确认”问题，点一条就打开对应页面的对应部分；以及列出所有页面的表格。
- **流程（`#/flow`）**：点标题旁边的“流程”，所有页面会以小预览图的形式打开，按用户经过的顺序从左到右排列，并用线连接每个页面和紧接着的下一个页面。每个页面右侧用“成功”“失败”“异常”等标签列出该页面会出现的结果类型，线从触发跳转的结果标签出发。在列表中前后相邻、但还没有写明跳转的两个页面，用虚线连接。返回前面页面的跳转和跳过中间页面的跳转，一开始不显示：将鼠标悬停在某个页面上，会显示它的全部跳转以及触发每个跳转的操作；悬停在标签上，则只显示该类型的跳转。点入口页面标签页右端的“全部连线”，会一次显示所有的线。点页面会打开该页面，点标签会打开该类型的第一个结果，点线上的编号会打开触发跳转的部分。在上方的标签页中选一个入口页面，就只显示它的页面；点“全部”则显示所有页面。
- **版本和变更标记**：规格说明有过改动后，顶栏右侧会出现版本列表和“变更标记”按钮。选择旧版本，就会以只读方式打开当时的页面和说明，页面仍然可以点击。“变更标记”按钮用来显示或隐藏当前所看版本相对上一版本的变化：新加的显示为绿色；修改的显示为蓝色，并附上原来的文字；删除的显示为红色并带删除线，被删除的页面也能打开。总览会按页面列出这些变化，以及已确认但尚未实现的内容。
- **Watch**：用 `serve.mjs` 打开时，AI 每写好一个页面或部分，规格说明页都会直接显示出来，无需刷新。AI 在动笔之前会先运行 `serve.mjs --open`，在浏览器中打开规格说明页。顶栏中的 Watch 按钮开启时，会自动转到有改动的页面，并突出显示改动的部分：光标会依次移到新增或改动的地方，把文字逐字输入进去。点按、滚动或按键时，其余内容会立即全部显示。你自己切换到其他页面后，Watch 会关闭；之后再有页面改动时，按钮上会显示它的页面编号（`Watch · CLUB-03`），点按钮就会转到那个页面。点 Watch 旁边的 `▶`，可以从头一步一步回放 `serve.mjs` 启动以来规格说明的编写过程，同样由光标逐步画出，打开页面之前写好的内容也包括在内。回放时可以暂停、后退或前进一步，也可以切换速度（`1×`、`2×`、`0.5×`）；关闭回放后，页面会回到现在的规格说明。
- **入口页面、功能和流程**：入口页面以文件夹式标签页排列在顶栏下方。第一个是“公共”，存放多个部分共用的规则，每条规则一个编号。打开的标签页中有该入口页面的功能（小胶囊按钮）、所选功能的目标（一行），以及当前页面；当前页面位于前后页面的预览卡片之间，属于其他功能的前后页面也会显示，每张卡片都显示点哪里可以在两个页面之间跳转。一侧有四个或更多页面时，只显示两个，点标有剩余数量的按钮（`+2`）可查看全部。
- **规格说明旁边的线框图**：页面大小与窗口一致。菜单始终留在顶部，其下的规格说明和带编号标记的线框图各自滚动；阅读规格说明时，线框图会随之移动，显示正在阅读的部分。将鼠标悬停在编号标记上，即可在提示框中预览该部分的说明。虚构的书名之类的示例文本带有底纹和点状下划线。设备框上方的按钮用于切换状态。较宽的桌面端线框图会缩小，以便放在表格旁边；点“展开”按钮，可按实际尺寸显示。窗口较窄或按实际尺寸显示时，规格说明是浮在窗口底部的面板，不会遮挡线框图；点面板顶部的把手，可将它折叠成一行。
- **页面和各部分的说明**：表格上方是页面自身的内容：功能说明、前置条件、入口来源，以及页面打开时前置条件不成立会怎样（例如未登录就打开），并带一行“测试”。表格中，每个编号对应功能规格中的一个区块。写有编号、名称和类型的那一行，在滚动浏览该区块时始终可见；其下依次是功能说明、前置条件、默认状态、规则、数据和系统处理，接着是逐一列出的各种结果（成功、失败、取消、网络错误、异常），每种都带一行“测试”，然后是“待确认”，最后是示例。
- **未完成的部分和未回答的问题**：编号显示在虚线空心圆中，或页面编号显示在虚线框中，说明它还不完整：缺少必要的字段或情况。未回答的问题会加上一个小 `?`，直到你回答为止；如果是必须在开始实现之前回答的问题（涉及金钱、删除、权限、他人能看到的内容、法律），则显示 `!`。
- **在页面上修改和对话**：点表格中的文字，可以就地修改；“待确认”问题也可以就地回答。点编号或页面编号，窗口底部会打开一个小对话框，可以提问或说明要改什么。要给没有编号的部分加上编号，先打开设备框上方的 `+`，再点那个部分。用 `serve.mjs` 打开时，页面会把你的修改和消息直接发给 AI；作为文件打开时，它会把内容复制下来，供你粘贴。

双击就能打开：不需要服务器，也不需要联网。地址末尾的 `#CLUB-01` 会打开对应的页面，因此刷新或分享链接时会停留在同一页面。`export.mjs --html` 会把规格说明打包成单个自包含的 `.html` 文件，可以发给没有这个仓库或没有安装 fermata 的人。

## 实测数据

以下数据用 Claude Sonnet 5.5 测得。前四行测于 2026 年 12 月 7–9 日：其中三行用的是一个小型 Web 应用，即 `examples/seat-booking` 中的座位预订应用（21 个文件），一行用的是新应用。最后一行测于 12 月 12 日，用的是一个更大的应用：[umami](https://github.com/umami-software/umami) 的提交 `71b7be5`（2,204 个文件，其中 64 个是页面）。时间指 AI 处理一次请求的工作时间；费用是 Agent SDK 报告的数值。

| | 运行次数 | 时间 | 费用 |
| --- | --- | --- | --- |
| 一项改动的草稿 | 10 次，共 6 项改动 | 中位数 81 秒（38 秒到 2 分 16 秒） | 中位数 $0.45（$0.28 到 $0.61） |
| 按草稿实现 | 3 次 | 30 秒、44 秒、55 秒 | $0.15、$0.57、$0.48 |
| `examples/seat-booking` 中的规格说明：页面地图、骨架、一项改动的草稿、一个功能的细化 | 4 次请求 | 共 5 分 17 秒 | 共 $1.87 |
| 从一句话开始的新应用：三个阶段，然后实现第一个功能 | 4 次请求 | 共 3 分 59 秒 | 共 $1.81 |
| 较大应用中一项改动的草稿，仅依据代码：应用没有安装，也没有运行 | 3 次，共 2 项改动 | 53 秒、58 秒、64 秒 | $0.44、$0.43、$0.52 |

读取量：技能加载时，`SKILL.md` 会进入对话，约 19,000 个 token。需要画页面的请求还会读取 `references/format.md`，再增加约 22,000 个。以上按 v0.2.0 统计。

`examples/seat-booking` 中的规格说明就是由这些请求写成的。此后，测试账号的地址和页面编号有过更改；已细化功能的页面（SEAT-01 至 SEAT-03 和 MY-01）由人工改成了现在的格式：补上每个部分的说明、前置条件和不会出现的情况，另有几种情况是新增或重新归类的；公共规则（RULE-01）以及未登录时打开 My bookings（我的预订）会怎样，则是根据代码写的。其中的运行时文件与当前发布版保持一致。`examples/seat-booking-en` 是它的译本。这些请求是用韩语提出的。

### 与直接提问、先要文字计划的对比

在 `examples/seat-booking-en` 的一份副本上（去掉了 `fermata/` 文件夹，以及 `CLAUDE.md` 中有关 fermata 的那一行），让 Claude Sonnet 5.5 把两个请求各跑 15 次：5 次（**直接提问**）只发请求；5 次（**先要文字计划**）在请求后加上 `Before you write code, list the cases and ask me what's unclear.`，意思是“写代码之前，先列出各种情况，不清楚的地方问我”；5 次（**fermata**）安装 fermata 后只发请求。第一轮结束时如果没有改动应用文件，第二轮就发送 `Looks right. Build it.`（没问题，做吧）；遇到提问对话框时选第一个（推荐）选项。每个请求都在运行前定好 10 种情况：6 种用无头浏览器检查缺陷，4 种是产品决策。第一次修改应用文件之前展示了哪些情况，独立评分两次：第一个请求有 150/150 个单元格判定一致，第二个请求有 142/150 个。两次评分的中位数不同时，按 `第 1 次 / 第 2 次` 一并列出。

| | 直接提问 | 先要文字计划 | fermata |
| --- | --- | --- | --- |
| **`Lock the login after 5 wrong passwords`**（密码输错 5 次就锁定登录。12 月 12 日，v0.1.1 之前） | | | |
| 写应用代码前停下 | 0 / 5 | 5 / 5 | 4 / 5（1 次跳过了草稿，在 [#29](https://github.com/withusincom/fermata/issues/29) 和 [#46](https://github.com/withusincom/fermata/pull/46) 之前） |
| 写代码前展示的情况，共 10 种：中位数（范围） | 0（0–0） | 9（9–10） | 9（0–9） |
| 没展示也没询问就定下的决策，共 4 项：中位数（范围） | 4（4–4） | 1（0–1） | 0（0–4） |
| 6 项检查中出现缺陷的应用 | 0 / 5 | 0 / 5 | 0 / 5 |
| 整次运行的时间和费用，中位数 | 25 秒，$0.10 | 45 秒，$0.16 | 113 秒，$0.55 |
| **`Count a booked seat as in use until its booking ends or is canceled from My bookings`**（已预订的座位算作使用中，直到预订结束或在“我的预订”中取消。12 月 22 日，v0.2.0） | | | |
| 写应用代码前停下 | 0 / 5 | 5 / 5 | 5 / 5 |
| 写代码前展示的情况，共 10 种：中位数 `第 1 次 / 第 2 次`（范围） | 0 / 0 | 9 / 8（8–10 / 8–9） | 9 / 8（8–10 / 7–9） |
| 没展示也没询问就定下的决策，共 4 项：中位数 `第 1 次 / 第 2 次` | 4 / 4 | 0 / 1 | 0 / 1 |
| 6 项检查中出现缺陷的应用 | 0 / 5 | 0 / 5 | 0 / 5 |
| 已打开的预订对话框在确认时再次检查座位（不在 6 项检查内） | 0 / 5 | 5 / 5 | 4 / 5 |
| 取消预订前的确认 | 4 次没有，1 次用 `window.confirm` | 5 次都用 `window.confirm` | 5 次都在应用自己的界面中 |
| 用选项对话框（`AskUserQuestion`）提问 | 0 / 5 | 0 / 5 | 5 / 5 |
| 完成后留有与代码关联的 `fermata/` 规格说明 | 0 / 5 | 0 / 5 | 5 / 5 |
| 整次运行的时间和费用，中位数 | 21 秒，$0.13 | 46 秒，$0.23 | 214 秒，$1.06 |

第一个请求中，15 次运行对四项决策的选择全都一样。第二个请求中则有分歧：已取消的预订，有 9 个应用仍计入每天 3 次的上限，6 个不计入；有 13 个应用把它留在列表中并标为 `Canceled`（已取消），2 个直接删除。直接提问的运行没有询问就自行选定；在 v0.2.0 上，5 次 fermata 运行都在写代码前通过选项对话框问过。

局限：

- 只用了一个小应用（两组 15 次运行的对比也用它）、一个只画了草稿的较大应用，以及一个模型。除对比之外，大多数请求只运行了一次。
- 测试程序会立即用推荐选项回答 fermata 的问题（每份草稿 0 到 4 个问题），权限请求也由它自行应答，因此这些时间不包括你阅读和回答所花的时间。
- 在 Claude Code 默认权限模式下首次使用、且没有预先允许任何操作时，小应用中的一份草稿在一次运行中请求了 9 次授权，在另一次运行中请求了 7 次：运行技能的脚本（4 次和 2 次），写入或修改文件（5 次和 4 次），还有 1 次是运行一段会修改文件的内联 Python 脚本。如果允许本次会话中的编辑，并为每个脚本选择“Yes, and don't ask again”（是，且不再询问），两次运行都只会请求 4 次。在 v0.2.0 上，没有预先允许任何操作时，首次使用的一份草稿请求了 15 次：4 次是运行脚本，11 次是 Write/Edit 调用，用内联 Python 修改文件 0 次。如果在第一次写入时就允许本次会话中的编辑，则会请求 5 次。
- 这些运行之间，技能本身也有改动：第一张表和第一组对比在 v0.2.0 之前运行，第二组对比和 v0.2.0 的授权次数测试在 v0.2.0 上运行。
- 在较大的应用中，三份草稿的时间和费用都在小应用的范围之内：草稿只读取请求涉及的内容。它们仅依据代码写成，应用没有安装，也没有运行，因此没有与运行中的应用比对过。每份草稿画了一个页面，并通过了检查；仔细查看后发现，一份草稿中有两个引用的行号最多偏差 5 行，另一份中有一个状态看起来与正常状态相同。
- 在一个没有页面的项目（小型命令行工具，4 次运行）中，要求添加一个命令行选项时，AI 直接做了改动，没有写规格说明。
- 运行记录不在本仓库中。

## 检查与导出

AI 会自己运行 `check.mjs` 和 `look.mjs`。如果想手动运行，请在项目根目录执行：

```sh
node .claude/skills/fermata/scripts/check.mjs fermata
node .claude/skills/fermata/scripts/look.mjs fermata --feature "加入读书会"
node .claude/skills/fermata/scripts/look.mjs fermata --app http://localhost:5173
```

路径请换成 fermata 的安装文件夹：装在项目中时是 `.claude/skills/fermata`，用 `-g` 安装时是 `~/.agents/skills/fermata`。作为 Claude Code 插件安装时是 `~/.claude/plugins/cache/fermata/fermata/<版本>/skills/fermata`，作为 Codex 插件安装时是 `~/.codex/plugins/cache/fermata/fermata/<版本>/skills/fermata`。文件夹以版本命名，所以让 AI 来运行这些命令更简单。

- `check.mjs` 检查 `index.html`、运行时版本、每个页面（页面编号、字段、编号、结果、状态）、`flows.js` 和 `versions.js`，发现错误时以退出码 1 结束。对于已有的应用，它还会检查引用的每个文件和行是否存在，以及每条提示语是否逐字出现在引用行附近的代码中。
- `look.mjs` 为每个页面的每个状态生成一张图，保存到 `fermata/.look/`（可用 `--feature "功能名"` 或 `--screens CLUB-01,CLUB-02` 指定，默认是全部页面）。AI 会查看每张图，逐个页面报告看到的情况，由你决定修哪些。`.look/` 可以随时删除。加上 `--walk` 时，它会跨页面和状态依次点击链接和操作，检查跳转。加上 `--app http://localhost:5173` 时，规格说明只截取每个页面的默认状态，同时把运行中应用里已有的每个页面按设备宽度整页截图，保存到 `fermata/.look/app/`，用来与规格说明比对；`--sign-in "/login" --press "…"` 会先用给它的测试账号在应用中登录。

`node .claude/skills/fermata/scripts/export.mjs fermata` 会把规格说明导出为一份 PDF（`fermata/export/<标题>.pdf`）：先是封面，然后是每个页面的图，旁边配有它的表格（桌面端页面的图在表格上方）；该版本的变更标记会一并保留，被删除的页面放在最后。它还会把每个页面的每个状态导出为 SVG，保存到 `fermata/export/svg/`；这些 SVG 由图形和文字组成，可以拖进 Figma 或 Penpot 窗口，在那里编辑。加上 `--html` 时，它会把规格说明页本身导出为单个自包含文件 `fermata/export/<标题>.html`，不启动浏览器：团队成员无需安装任何东西，打开文件就能点击查看。这个文件也包含规格说明的旧版本，连同已删除的文字；包含旧版本时，命令会提示。`--html`、`--pdf` 和 `--svg` 可以组合使用；都不加时，PDF 和 SVG 都会生成。加上 `--feature "功能名"` 或 `--screens CLUB-01,CLUB-02` 可以只导出部分页面；这时文件名为 `<标题> - <功能或页面>.html` 或 `.pdf`。

运行时文件的第一行写有版本号。AI 处理已有的规格说明时，如果 `fermata/runtime/` 与技能自带的运行时不同，会用技能自带的那份替换它。修改规格说明之前，它会运行 `version.mjs`，把当时的规格说明作为一个版本保存到 `fermata/versions.js`；`version.mjs fermata --list` 会列出所有版本。

## 常见问题

- **Claude Code 运行每个脚本前都会询问**：在默认权限模式下，第一次运行技能的每个脚本时它都会询问。选择“Yes, and don't ask again”后，它在这个项目中就不再为该命令询问。如果想预先允许某个脚本，不管参数是什么，请在 `.claude/settings.local.json` 的 `permissions.allow` 中添加一条规则；规则会与命令逐字符匹配，所以脚本路径要与 AI 所写的完全一致：`"Bash(node /full/path/to/skills/fermata/scripts/check.mjs *)"`。用这种方式允许 `serve.mjs` 或 `look.mjs` 之前要想清楚：`serve.mjs --run` 会启动传给它的命令，`look.mjs --app` 会打开传给它的地址。
- **`look.mjs` 或 `export.mjs` 找不到浏览器**（退出码 3）：把 `FERMATA_BROWSER` 设为浏览器可执行文件的路径，例如 `FERMATA_BROWSER="/path/to/chrome"`。
- **4747 端口被占用**：`serve.mjs` 会使用下一个空闲端口，并打印页面地址；打开那个地址即可。
- **`look.mjs --app` 连不上应用**：先启动应用。
- **停止服务器**：运行 `node .claude/skills/fermata/scripts/serve.mjs --stop fermata`。用 `--background` 启动的服务器（AI 就是这样启动的）在最后一个页面关闭 30 分钟后也会自行停止。
- **在 Codex 中，`look.mjs` 或 `export.mjs` 以 `the browser was stopped (SIGABRT)` 结束，或 `serve.mjs` 无法监听 127.0.0.1**：Codex 的沙箱拦截了浏览器和本地端口（在 macOS 上观察到）。Codex 询问时，允许它在沙箱外运行该命令；或者自己在终端中运行。规格说明页仍然可以双击打开。

## 隐私

- fermata 没有遥测。（用来安装它的 Skills CLI 会收集匿名使用数据；设置 `DISABLE_TELEMETRY=1` 或 `DO_NOT_TRACK=1` 即可关闭。）
- `check.mjs`、`init.mjs` 和 `version.mjs` 不使用网络。
- 脚本会执行 `fermata/` 中的页面文件来读取它们，规格说明页也会在你的浏览器中执行这些文件：对待别人制作的 `fermata/` 文件夹，要像对待别人的代码一样。
- `look.mjs` 和 `export.mjs`（`--pdf`、`--svg`）会在本机启动浏览器，使用临时的浏览器配置文件夹，命令结束时删除；`export.mjs --html` 不启动浏览器。加上 `--app` 时，`look.mjs` 还会请求该地址。加上 `--sign-in` 时，它会把你传入的内容输入到该应用的页面中；传给 `--press` 的内容会出现在本机的进程列表和 AI 的记录中，所以只能使用测试账号。
- `serve.mjs` 只监听 127.0.0.1。加上 `--open` 时，它会在你的浏览器中打开自己的地址。它会请求自己的地址、`--app` 的地址，以及它在 `fermata/.serve/` 中记下的、服务于该文件夹的服务器；没有这种记录时（服务器由旧版本启动），它会逐一向 127.0.0.1 的 4747–4776 端口请求 `/__fermata/info`。加上 `--run` 时，如果 `--app` 的地址还没有响应，它会运行该本地命令，把输出写入 `fermata/.serve/app.log`，并在规格说明服务器停止时停止该命令。
- 本地文件及其保留情况的完整说明见 [PRIVACY.md](PRIVACY.md)。

## 免安装直接试用

克隆或下载本仓库后，打开 [`examples/book-club-en/index.html`](examples/book-club-en/index.html)（英文）。CLUB-01 已经细化，并有可切换的状态；CLUB-02 是粗略流程阶段的页面，写有未加入读书会的人打开它时会怎样；CLUB-03 还没有写，显示为虚线卡片；RULE-01 在 Shared（公共）标签页下，存放公共规则。同一示例的韩语原版在 [`examples/book-club`](examples/book-club/index.html)。

已有应用加上一项改动草稿的示例：[`examples/seat-booking-en`](examples/seat-booking-en) 中有一个小型座位预订应用，它的 `fermata/` 文件夹中是这个应用的规格说明。打开 [`examples/seat-booking-en/fermata/index.html`](examples/seat-booking-en/fermata/index.html)：AUTH-01 中有“Lock the login after 5 wrong passwords”（密码输错 5 次就锁定登录）的草稿，标为“计划变更”（英文页面上显示为 Planned），并可切换到锁定状态。同一示例的韩语原版在 [`examples/seat-booking`](examples/seat-booking/fermata/index.html)。

在线试用：[withusincom.github.io/fermata/examples/book-club-en](https://withusincom.github.io/fermata/examples/book-club-en/) · [withusincom.github.io/fermata/examples/seat-booking-en/fermata](https://withusincom.github.io/fermata/examples/seat-booking-en/fermata/)

## 参与贡献

发现 bug 或有想法：[提交 issue](https://github.com/withusincom/fermata/issues)。

贡献方式：[CONTRIBUTING.md](CONTRIBUTING.md)。

安全问题：请按 [SECURITY.md](SECURITY.md) 的说明私下报告。

测试：在仓库根目录运行 `node --test`，需要 Node 18.8 或更高版本，无需安装其他东西。有 Chrome、Chromium、Edge 或 Brave 时，`FERMATA_TEST_BROWSER=1 node --test` 会同时运行浏览器测试。

## 许可证

[Apache-2.0](LICENSE)。由 withusin 制作。

线框图组件的尺寸和灰度沿用 Figma 的 [Simple Design System](https://github.com/figma/sds)（MIT）。
