/* fermata 0.9.1 */
/*
 * fermata runtime: one screen spec page.
 * Top: from flows.js, the entry pages as tabs; under the selected one, its features, the selected
 *      feature's `goal` in a faint line, and the
 *      current screen between the screens that lead to it and those it leads to, of any feature,
 *      the selected one's first (waysRound), and the units with no screen right beside it in a
 *      feature's list. They stand in the height of one card on every screen, a line to each: one
 *      with a small preview, two or three stacked without, and of more, two and how many more
 *      (+N), which opens them all in a box over the page (openMore);
 *      or else a tab per screen (when there are two or more). `#S-01` in the address opens that screen.
 *      It all stays at the window's top, on the line of entry pages, or of tabs, the spec's title
 *      first, which opens the overview (below), after it the flow page (below), the spec's versions
 *      (with versions.js, below), Watch (served by serve.mjs, below) and what the colors on the page now stand for
 *      (markKey), and at its right end the current screen's id and name once the screen's head has
 *      scrolled out of view.
 * Left: the screen's wireframe in a device frame, with numbered badges, and a toolbar above it:
 *       Spec | App (below), then its `states`, and last the button that adds a number (below);
 *       on a desktop's wireframe shown smaller, before that button, how much of its size it shows.
 * Right: the screen's own block, as a part's: its id, name and version on the first line; under
 *        them its fields (what it does, its `purpose`; what must be true for it, `pre`; where it is
 *        entered from: the other screens' parts that move to it, back moves left out, each screen's
 *        id a link to it, a menu many screens share once, last, its screens in its tooltip), its
 *        `want`, its own outcomes by case (what happens as it opens, each with how to test it
 *        last), and its `unsure`;
 *        then the description table built from `items` (none without items), a part a block, one
 *        under another: on its first line its number, name and kind; under them, as
 *        wide as the table, its fields in a functional spec's order (what it does `desc`, its own
 *        `pre`, default, rules, data, processing `process`; `na`, the cases it can't have, not
 *        shown), its `want`, its outcomes by case (byCase), each with how to test it last, then
 *        its `unsure`, and last its `example`.
 *        A screen the app has today (`source`) also shows whether it was checked in the running
 *        app; its files and where the code says each thing (`from`) show only as a tooltip, on
 *        that line or that part's name; `want` and `unsure` show as tagged boxes, the code places
 *        in brackets in their texts only in the tooltip too. Each outcome: its tag and `when` on a
 *        first line, what happens after `when` when it is one sentence, and under them when it is
 *        more. A text of sentences shows a sentence a line (linesOf), its asides in brackets faint,
 *        and on screen without the full stop that ends it.
 *        The page is as tall as the window, and the spec and the device each scroll in a pane of
 *        their own (layOut, paneOf); as the spec is read, a device taller than its pane goes with it
 *        (trackPart). A desktop's wireframe is shown smaller to leave the spec its room, and at its
 *        own size above the spec on asking, or when it would be too small; there, and on a narrow
 *        page, the spec is an island at the window's bottom, under the device and never over it,
 *        which folds to its first line (fold). In a window lower than 480px the window scrolls it all.
 * Pressing a badge, or a number in the table, picks that part: a box in ink around it on the
 * screen, a ring on its badge and its row's number, and its block in the spec on a light gray
 * ground with an ink rule down its left, its row scrolled into view, or, from the table, the
 * part; and the talk box opens for it (below). The screen's id opens it for
 * the screen, its own block on the same ground. The numbers in the table and the screen's id take
 * the keyboard's focus too, and Enter or Space presses them. The same number again, Esc, or
 * another screen lets it go; another state of the screen keeps it. None of it on paper or in look
 * mode.
 * On a screen with two states or more, the spec, the badges and the boxes show only what the state
 * picked has (markStates): the outcomes that are in it, by the `states` they name, by setup running
 * them, by their id or by their `how` (statesOfOutcome), and their parts. The wireframe hides what
 * names other states, by `data-state` on an element or `states` on its part, before setup runs. A
 * question, a part or an outcome gone to from elsewhere on the page opens in a state that has it
 * (inStateOf). On paper and in look mode, all of it.
 * A mouse or a pen on a badge, not pressed, shows its part's row in a card beside it, to read only:
 * no undo, choices or line to write in (showTip).
 * The part being read (readingPart) is tinted amber on the wireframe, under the boxes above, and its
 * badge ringed and its row marked in the same color: the part whose row the pointer or the
 * keyboard's focus is on, else the one picked, else the one at the reading line as the spec scrolls.
 * None at the spec's top, on paper or in look mode.
 * What isn't in the app yet shows in the page's color (--fm-want in fermata.css): the `want`
 * tag, the number of a part with a `want` on itself or an outcome, a box around a part with its
 * own, and a dot beside the id of a screen that has a `want` or is new. Look mode shows none of it
 * but with `&marks` (below).
 * A change confirmed and still to be built (`unbuilt`) shows the same way in a color of its own: a
 * tag alone when it is `true`, a tagged box when it says what is left.
 * With versions.js (version.mjs writes it), the line at the top has a button with the version on the
 * page, which opens a list of the spec's versions, the latest 20 (openVerMenu). One
 * kept before opens to read only: no text to change, question to answer, talk box, number to add
 * or App (canNote), and what the user wrote on the spec as it is now stays as it was. What a
 * version changed since the one before shows until it is turned off: what it added in green, what
 * it changed in blue with what that said before, and what it took out in red, struck through. A
 * part is the same one by its outcomes' ids, its kind and name, or its number (twinsOf), so a
 * number that only moved up isn't a change, nor is what a build writes (`from`, `want`,
 * `unbuilt`…). A part taken out has a row with none of what the page finds a part's row by; a
 * screen taken out opens as it was, to read only (deletedScreens). Of either, what it does shows,
 * and the rest of it on asking (goneRest). Where a number or a box could
 * have more than one color, the version's comes first, then a `want`'s, then an `unbuilt`'s.
 * What isn't written exactly or whole yet is gray and dashed: a `wf-rough` box on the wireframe
 * (fermata.css alone), the card and tab of a skeleton, a screen with `wf-rough` and no items, and
 * the number of a part whose row isn't whole yet (partGaps: what check.mjs warns about on a
 * detailed feature's screens, held here on every screen but a unit with no screen), on its badge
 * and in the table, an open dashed circle (in the page's color when the part has a `want` on it);
 * and so, dashed, the id in the head of a screen whose own block isn't whole yet (screenGaps: a
 * `pre` with no outcome or `na` for when it isn't true).
 * A question (`unsure`) with no answer yet puts a small "?" on the top right of the number of its
 * part (one on itself or an outcome), on its badge and in the table, or of the id of its screen
 * (one of its own), in its head, its card and its tab; a "!" in its place while one of them is to
 * be answered before building (`risky: true`). Once each of those questions has an answer, sent
 * or not, the mark goes. First in the spec, those numbers and that id again, each pressed to go to
 * its question (unsureBar). None of it in look mode, but the badges' with `&marks` (below).
 * A unit with no screen (`device: "none"`) shows only the right side, centred: no device, badges,
 * states or Spec | App, and its setup never runs.
 * The overview (`#/`, an address no screen can have): in place of a screen, the spec's title and a
 * line of counts, what the version changed, what is confirmed and not built, what is planned and
 * what is to confirm, by screen, and a table of every screen.
 * The flow page (`#/flow`): in place of a screen, all of them as small cards, by entry page, each to
 * the right of those that lead to it, with the edges between them (edgesOf) as lines: a move a
 * solid one, two screens no move joins yet a dashed one. Right beside a card, a tag for each type of
 * outcome it has, from which the line of a move of that type leaves. At first only the lines to each
 * screen's next ones show (thinFlow), with no numbers. The screen pointed at, or focused, stands out
 * with all its edges, a tag with those of its type, each with its part's number and its `when`; a
 * button shows every line at once (flowLines). A card opens its screen, a tag the first outcome of
 * its type there, a number that part of the screen it is on. There the entry pages over it choose
 * what it shows, one of them or all.
 * Look mode (`index.html?look#S-01`): only the device, for look.mjs's screenshots. With
 * `&press=…` it first presses parts in order, by number (`4`, `1=text`) or by place on the image
 * (`@512,830`, `@512,830=text`), and shows no badges (look.mjs --walk). With `&marks` (look.mjs
 * --parts and --preview) the badges have their colors, boxes, "?" and "!" as above, and a screen
 * the version took out shows as it was; with `&marks=before` (--before) the version kept before
 * shows in its place, the parts changed since in blue and those taken out since in red. A screen it
 * doesn't have isn't replaced by the first: <html> says which shows, and a height of 0 for none.
 * Served by serve.mjs: with --app (<meta name="fermata-app">), a screen the app has today with an
 * address in it gets Spec | App in the toolbar, and App shows the app there in the device;
 * serve.mjs --show (<meta name="fermata-events">) moves the page to a screen. Opened as a file,
 * neither shows.
 * Watch: served by serve.mjs (<meta name="fermata-watch">), the page shows the spec's files as they
 * are written, with no reload, from the first one on: until then an empty device stands on it. While
 * Watch, on the line at the top, is on, the page goes to the one screen that changed, and the first
 * part of it that did stands out: a cursor goes to each part that is new or says otherwise, presses
 * there, and the part shows, its text typed (actOnScreen), until the user presses, scrolls or types.
 * It waits while the user is in the middle of something
 * (isUserBusy), and is off once they go to another screen on their own: the screen they are on is
 * then drawn again in place, and Watch names the one that changed; pressed, it goes there. Opened
 * as a file, and in look mode, none of it.
 * Replay: beside Watch, once serve.mjs has two steps of the spec or more, those an earlier serve.mjs
 * kept too, a button shows them in turn from the first, each on the screen it changed, in place of the
 * spec as it is now, drawn by the same cursor: to read only, with the address, the title and what Watch
 * has to say left as they were. In its place then a bar: play or pause, a step back and on, which step it
 * is, how fast, which opens a list of the speeds (openSpeedMenu), and close.
 * Closed, or once the user goes anywhere, the page is as it was, with what was written meanwhile.
 * Notes: the user can change the table's texts in place (names, purpose, the lines of a screen's
 * pre and of a part's desc, pre, default, rules, data, process and example, and an outcome's when,
 * text and message, a screen's own outcomes included), and answer a question (`unsure`) under it, by
 * picking one of its choices or writing an answer; a text shown a sentence a line shows whole
 * while it is changed. The spec's files never change: each is a note, kept in this browser until
 * sent, and drawn dashed in the page's color. Served by serve.mjs, the bar at the bottom sends
 * them to the server for the agent, and the page shows them as sent until serve.mjs --done reloads
 * it; opened as a file, it copies them as text to paste to the agent. Look mode shows none of it.
 * The talk box, at the window's bottom, under the spec beside the device, else in the middle: on
 * its first line the part, the screen or the number to add, under it what the user and the AI said
 * there in turn, and a line to write a question or request in. Served, Send posts it at once as a
 * memo; three dots wait under it until the AI answers (serve.mjs --reply, an event) or is done
 * with it (then a check after it, when it didn't answer), and what was said stays (GET
 * /__fermata/talk). A memo the AI hasn't read yet
 * (serve.mjs --notes or --wait prints it) 3 s after it was sent says so in place of the dots, with
 * what to tell it in chat. Opened as a file, Send copies it as a note to paste to the agent.
 * Adding a number: with the toolbar's last button on, the screen's setup hears nothing, the
 * innermost element under the pointer that shows is tinted, and pressing it puts the next number
 * on it, dashed in the page's color, and opens the talk box for it, to say what it does; the box's
 * first line lists it and the elements it is in, out to the screen's frame, and pressing one moves
 * the number there. An element in a numbered part gets a number in that part; an element with a
 * number of its own is picked, as its badge is; pressing the screen's frame itself opens the box
 * for what to add to the screen there. Once sent, the dashed number stays until the AI is done
 * (the page reloads). Neither in look mode or print.
 *
 * Classic script (no modules, no build) so it also runs from file://.
 *   fermata.screen("S-01", { name, purpose, pre, outcomes, na, device, version, updated, states,
 *                            html, items, setup, source, route, url, seen, want, unbuilt, unsure })
 */
(() => {
  "use strict";

  const BADGE = 22; // keep in sync with --fm-badge in fermata.css
  const NO_BUBBLE = new Set(["focus", "blur", "mouseenter", "mouseleave", "load", "error", "scroll"]);
  const CONTROLS = "input, select, textarea, button";
  const AREA_H = 72; // an element this high is a region, not a row (placeBadges)
  // A route's parameters (:id, [id], [...slug], {id}, *), as look.mjs reads them.
  const ROUTE_PARAM = /:[\p{L}\p{N}_]+|\[[^\]]*\]|\{[^}]*\}|\*/u;
  const HOT_MS = 5000; // how long a part named by serve.mjs --show --n stands out
  // A part of one name that moves to a screen from this many other screens or more is a menu they
  // share (a sidebar, a tab bar): its ways in show once, not a line per screen.
  const MENU_SCREENS = 4;

  // Look mode: fermata.css hides all but the device, and each badge placement writes what look.mjs
  // reads on <html> (sayShown): the page's height, to size its screenshot, and the screen that shows.
  const PARAMS = new URLSearchParams(location.search);
  const LOOK = PARAMS.has("look");
  // `&marks`: with the colors, boxes, "?" and "!" the device has on the page, which look mode leaves
  // out. `&marks=before`: on the version kept before, what was changed or taken out since (useBefore).
  const MARKS = LOOK && PARAMS.has("marks");
  const BEFORE = MARKS && PARAMS.get("marks") === "before";
  if (LOOK) document.documentElement.classList.add("fm-look");
  // Badges are placed before the next frame; in look mode on a timer instead, because a
  // headless browser may read the page without drawing a frame (look.mjs's height pass).
  const nextFrame = LOOK ? (fn) => setTimeout(fn) : (fn) => requestAnimationFrame(fn);
  const cancelFrame = LOOK ? (id) => clearTimeout(id) : (id) => cancelAnimationFrame(id);
  // The page's height from its top, as look mode writes it.
  const pageHeight = (s) => Math.ceil(s.page.getBoundingClientRect().bottom + window.scrollY);
  function sayShown(s, height) {
    const html = document.documentElement;
    html.setAttribute("data-fm-height", String(height));
    html.setAttribute("data-fm-screen", s.id);
    html.setAttribute("data-fm-state", s.state || "");
  }

  const LABELS = {
    ko: {
      no: "번호", item: "항목", desc: "설명", what: "기능 설명",
      rules: "규칙", default: "기본 상태", data: "데이터", process: "시스템 처리",
      pre: "사전조건", entered: "들어오는 곳",
      how: "테스트", example: "예시", toast: "토스트", missing: "아직 없는 화면", before: "이전 화면", after: "다음 화면",
      screens: (n) => `${n}개 화면`,
      more: (n) => `외 ${n}개 화면`,
      codeOnly: "코드로만 확인", checked: "실제 화면 확인", fresh: "새 화면", added: "새로 추가", want: "변경 예정", unsure: "확인 필요",
      unbuilt: "확정 · 미구현",
      // What a version changed: the button that shows it, what a text said before, and its tags.
      verDiff: "변경 표시", verWas: "이전", ver: { add: "추가", mod: "수정", del: "삭제" },
      delMore: "상세 보기", delLess: "접기", // the rest of what was taken out, shown and put away
      verChanges: (v) => `v${v} 변경 내역`,
      spec: "설계서", live: "실제 앱", newTab: "새 탭에서 열기",
      // The button that shows a desktop's wireframe at its own size, or fitted beside the spec again:
      // the word on it, and what it does (its tooltip).
      expand: "펼치기", collapse: "접기", full: "실제 크기로 보기", fit: "설명 옆에 맞춰 보기",
      fold: "설명 접고 펴기", // the grip of the spec under the device
      sample: "예시 문구", // the tooltip of a sample value in the wireframe (wf-sample)
      // The overview: its line of counts, the title over its table and the table's heads.
      count: {
        screens: (n) => `화면 ${n}`, want: (n) => `변경 예정 ${n}`, unsure: (n) => `확인 필요 ${n}`,
        unbuilt: (n) => `미구현 ${n}`, changes: (n) => `변경 ${n}`,
      },
      flow: "흐름", all: "전체", allLines: "모든 선", // the flow page, every entry page on it, and every line
      screenList: "화면", screen: "화면", parts: "항목", version: "버전", updated: "수정일",
      send: "보내기", copy: "복사", copied: "복사했어요", sendFailed: "보내지 못했어요", sent: "보냄", undo: "되돌리기",
      reply: "직접 입력", close: "닫기", addNumber: "번호 추가",
      replay: "다시 보기", play: "재생", pause: "일시정지", prevStep: "이전 단계", nextStep: "다음 단계", speed: "재생 속도",
      ask: "묻거나 바꿀 것을 적어 주세요", askNew: "무슨 기능인지 적어 주세요", askHere: "여기에 더할 것을 적어 주세요",
      unread: "AI가 아직 읽지 않았어요. 채팅에서 'fermata 메모 확인해줘'라고 말해 주세요.", noAnswer: "처리됨, 답 없음",
      // What an element is, in a word, where a number to add can move (stepText).
      step: {
        row: "행", list: "목록", item: "항목", bar: "막대", text: "글", title: "제목", button: "버튼", link: "링크",
        input: "입력", select: "선택", toggle: "토글", area: "영역", message: "문구", table: "표", cell: "칸",
        image: "그림", label: "라벨", line: "선", form: "양식", menu: "메뉴",
      },
      kind: {
        input: "입력", button: "버튼", link: "링크", toggle: "토글", select: "선택",
        list: "목록", item: "목록 항목", message: "문구", display: "표시", area: "영역",
      },
      // An outcome of no type in particular (other) has no tag.
      type: {
        success: "성공", failure: "실패", error: "통신 오류", exception: "예외", loading: "로딩", empty: "빈 상태",
        other: "", back: "취소", info: "안내",
      },
    },
    en: {
      no: "No.", item: "Item", desc: "Description", what: "What it does",
      rules: "Rules", default: "Default state", data: "Data", process: "System processing",
      pre: "Precondition", entered: "Entered from",
      how: "Test", example: "Example", toast: "toast", missing: "not built yet", before: "Screens before", after: "Screens after",
      screens: (n) => `${n} screen${n === 1 ? "" : "s"}`,
      more: (n) => `${n} more screen${n === 1 ? "" : "s"}`,
      codeOnly: "From code only", checked: "Checked in the app", fresh: "New screen", added: "New", want: "Planned", unsure: "To confirm",
      unbuilt: "Confirmed · Unbuilt",
      verDiff: "Changes", verWas: "Was", ver: { add: "Added", mod: "Changed", del: "Removed" },
      delMore: "Details", delLess: "Hide",
      verChanges: (v) => `Changes in v${v}`,
      spec: "Spec", live: "App", newTab: "Open in a new tab",
      expand: "Expand", collapse: "Collapse", full: "Show at actual size", fit: "Fit beside the spec",
      fold: "Fold or unfold the spec",
      sample: "Sample text",
      count: {
        screens: (n) => `${n} screen${n === 1 ? "" : "s"}`, want: (n) => `${n} planned`, unsure: (n) => `${n} to confirm`,
        unbuilt: (n) => `${n} unbuilt`, changes: (n) => `${n} changed`,
      },
      flow: "Flow", all: "All", allLines: "All lines",
      screenList: "Screens", screen: "Screen", parts: "Parts", version: "Version", updated: "Updated",
      send: "Send", copy: "Copy", copied: "Copied", sendFailed: "Couldn't send", sent: "Sent", undo: "Undo",
      reply: "Your answer", close: "Close", addNumber: "Add a number",
      replay: "Replay", play: "Play", pause: "Pause", prevStep: "Previous step", nextStep: "Next step", speed: "Playback speed",
      ask: "Ask, or say what to change", askNew: "Say what it does", askHere: "Say what to add here",
      unread: "Your agent hasn't read this yet. Tell it in chat: check the fermata notes.", noAnswer: "Done, no answer",
      step: {
        row: "Row", list: "List", item: "Item", bar: "Bar", text: "Text", title: "Title", button: "Button", link: "Link",
        input: "Input", select: "Select", toggle: "Toggle", area: "Area", message: "Message", table: "Table", cell: "Cell",
        image: "Image", label: "Label", line: "Line", form: "Form", menu: "Menu",
      },
      kind: {
        input: "Input", button: "Button", link: "Link", toggle: "Toggle", select: "Select",
        list: "List", item: "List item", message: "Message", display: "Display", area: "Area",
      },
      type: {
        success: "Success", failure: "Failure", error: "Network error", exception: "Exception", loading: "Loading", empty: "Empty",
        other: "", back: "Cancel", info: "Info",
      },
    },
    zh: {
      no: "编号", item: "项目", desc: "说明", what: "功能说明",
      rules: "规则", default: "默认状态", data: "数据", process: "系统处理",
      pre: "前置条件", entered: "入口来源",
      how: "测试", example: "示例", toast: "提示", missing: "尚未创建的页面", before: "上一页面", after: "下一页面",
      screens: (n) => `${n} 个页面`,
      more: (n) => `其余 ${n} 个页面`,
      codeOnly: "仅代码核对", checked: "已核对实际画面", fresh: "新页面", added: "新增", want: "计划变更", unsure: "待确认",
      unbuilt: "已确认 · 未实现",
      verDiff: "变更标记", verWas: "原为", ver: { add: "新加", mod: "修改", del: "删除" },
      delMore: "展开详情", delLess: "收起",
      verChanges: (v) => `v${v} 变更内容`,
      spec: "设计稿", live: "实际应用", newTab: "在新标签页打开",
      expand: "展开", collapse: "收起", full: "按实际尺寸显示", fit: "适应说明栏并排显示",
      fold: "折叠或展开说明栏",
      sample: "示例文本",
      count: {
        screens: (n) => `页面 ${n}`, want: (n) => `计划变更 ${n}`, unsure: (n) => `待确认 ${n}`,
        unbuilt: (n) => `未实现 ${n}`, changes: (n) => `变更 ${n}`,
      },
      flow: "流程", all: "全部", allLines: "全部连线",
      screenList: "页面", screen: "页面", parts: "项目", version: "版本", updated: "更新日期",
      send: "发送", copy: "复制", copied: "已复制", sendFailed: "发送失败", sent: "已发送", undo: "撤销",
      reply: "直接输入", close: "关闭", addNumber: "添加编号",
      replay: "回放", play: "播放", pause: "暂停", prevStep: "上一步", nextStep: "下一步", speed: "播放速度",
      ask: "输入问题或修改要求", askNew: "请说明它的功能", askHere: "请说明要在此处添加的内容",
      unread: "AI 尚未读取。请在聊天中告诉它：查看 fermata 备注。", noAnswer: "已处理，无回复",
      step: {
        row: "行", list: "列表", item: "项目", bar: "栏", text: "文本", title: "标题", button: "按钮", link: "链接",
        input: "输入", select: "选择", toggle: "开关", area: "区域", message: "提示语", table: "表格", cell: "单元格",
        image: "图片", label: "标签", line: "线", form: "表单", menu: "菜单",
      },
      kind: {
        input: "输入", button: "按钮", link: "链接", toggle: "开关", select: "选择",
        list: "列表", item: "列表项", message: "提示语", display: "显示", area: "区域",
      },
      type: {
        success: "成功", failure: "失败", error: "网络错误", exception: "异常", loading: "加载中", empty: "空状态",
        other: "", back: "取消", info: "提示",
      },
    },
  };

  // The spec as it is now: the screens and entry pages its files register. `screens` and `entries`
  // are those of the version on the page, these or a version's kept before (useVersion): what draws
  // the page reads them, and what the user's notes go by reads the spec as it is now.
  const liveScreens = new Map();
  let liveEntries = null;
  let screens = liveScreens;
  let T = LABELS.en;
  let ready = false;
  let current = null;
  let tabBar = null;   // one tab per screen, when there is no flows.js
  let entries = null;  // entry pages from flows.js
  let entryIndex = 0;   // the selected entry page
  let featureIndex = 0; // the selected feature of that entry page
  let flowBox = null;   // entry pages, features, the current screen and its neighbours
  let app = "";         // the running app's address (serve.mjs --app), or ""
  let live = false;     // App picked over Spec; kept from screen to screen
  let fullSize = false; // a desktop's wireframe at its own size, above the spec; kept from screen to screen
  let folded = false;   // the spec under the device folded to its first line; kept from screen to screen
  let overview = null;  // the overview, while it shows in place of a screen
  let flowPage = null;  // the flow page, while it shows in place of a screen
  let flowAll = true;   // it shows every entry page, not the selected one alone
  let flowLines = false; // it shows every line, not each screen's next steps alone
  let lastScreen = null; // the id of the screen shown last, which it points out
  let blank = null;     // the empty stage, while a page that watches has no screen to show (showBlank)
  let entryBar = null;  // the line that stays at the window's top, over flowBox
  const waysOpen = new Set(); // the screens whose ways in show all of them (WAYS)
  const goneOpen = new Set(); // what the version took out that shows all of it, by goneKey (goneRest)

  // ---------- small helpers ----------

  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value == null || value === false) continue;
      if (key === "class") el.className = value;
      else if (key === "text") el.textContent = value;
      else el.setAttribute(key, value === true ? "" : value);
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false || kid === "") continue;
      el.append(kid);
    }
    return el;
  }

  // The same for an SVG's elements.
  function svg(tag, props, ...kids) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(props || {})) if (value != null && value !== false) el.setAttribute(key, value);
    el.append(...kids.flat().filter(Boolean));
    return el;
  }

  const byNumber = (a, b) => a - b || String(a).localeCompare(String(b));
  const numSelector = (n) => `[data-n="${CSS.escape(String(n))}"]`;
  const sortedKeys = (items) => Object.keys(items).sort(byNumber);
  const firstId = () => screens.keys().next().value;
  // A field that takes a string or a list of strings, as a list of the non-empty ones.
  const listOf = (value) => [].concat(value == null ? [] : value).filter((v) => typeof v === "string" && v.trim() !== "");
  // `unsure`: a question, a string or { text, choices, risky }, or a list of them, as
  // [{ text, choices, risky }] (a string's choices: none; risky: one to answer before building);
  // what is neither is left out.
  const questionsOf = (value) => [].concat(value == null ? [] : value)
    .map((q) => (typeof q === "string" ? { text: q, choices: [], risky: false }
      : q && typeof q === "object" && !Array.isArray(q) ? { text: q.text, choices: listOf(q.choices), risky: q.risky === true } : null))
    .filter((q) => q && typeof q.text === "string" && q.text.trim() !== "");
  // A unit's device: "desktop", "none" (a unit with no screen: only its spec shows) or "phone".
  const deviceOf = (def) => (def && (def.device === "desktop" || def.device === "none") ? def.device : "phone");
  // The outcomes of a part, or of a screen's own.
  const outcomesOf = (owner) => (owner && Array.isArray(owner.outcomes) ? owner.outcomes.filter(Boolean) : []);

  // ---------- what isn't in the app yet: a want, a change confirmed and not built, and their colors ----------

  const hasWant = (part) => Boolean(part) && listOf(part.want).length > 0;
  // A part has a `want` on it when it, or one of its outcomes, has one; so has a screen, by its own.
  const wantOn = (item) => hasWant(item) || ((item && item.outcomes) || []).some(hasWant);
  // The same of an `unbuilt`: `true`, or what is left to build.
  const hasUnbuilt = (part) => Boolean(part) && (part.unbuilt === true || listOf(part.unbuilt).length > 0);
  const unbuiltOn = (item) => hasUnbuilt(item) || outcomesOf(item).some(hasUnbuilt);

  // A new screen, as origin() marks it: no `source`, in a spec that has screens with one. Not one
  // the version on the page took out.
  const isNew = (def) => listOf(def.source).length === 0
    && !Array.from(deletedScreens.values()).includes(def)
    && Array.from(screens.values()).some((other) => listOf(other.source).length > 0);

  // What a screen is marked with in its tab and card, as the class of its color and the words for
  // it: what the version on the page did to it, and what isn't in the app yet, that it is new (a
  // unit with no screen is new, not a new screen, as in origin()), a `want` on itself or its own
  // outcomes, a part or a part's outcome, or else an `unbuilt` on one; null for none.
  function markOf(id, def) {
    const some = (on) => on(def) || Object.values(def.items || {}).some(on);
    const left = isNew(def) && !hasUnbuilt(def) ? ["is-want", deviceOf(def) === "none" ? T.added : T.fresh]
      : some(wantOn) ? ["is-want", T.want] : some(unbuiltOn) ? ["is-unbuilt", T.unbuilt] : null;
    const diff = diffOf(id);
    if (diff && diff.ver === "del") return { color: "is-ver-del", says: T.ver.del };
    if (diff && diff.ver) return { color: `is-ver-${diff.ver}`, says: [T.ver[diff.ver], left && left[1]].filter(Boolean).join(" · ") };
    return left && { color: left[0], says: left[1] };
  }

  // The color of a part's number, on its badge and in its row, as a class: what the version did to
  // it (ver, as verOf gives it) first, then a `want` on it, then an `unbuilt`. None in look mode but
  // with `&marks`: its images show the screen, which has no color; and on the version before
  // (BEFORE) what was done to it since alone.
  const colorOf = (item, ver) => (LOOK && !MARKS ? null : ver ? `is-ver-${ver.ver}` : BEFORE ? null
    : wantOn(item) ? "is-want" : unbuiltOn(item) ? "is-unbuilt" : null);

  // The colors of a screen's parts by number: { num, box }, its number's (colorOf) and, as the
  // class of the boxes round its elements, that of what the version did to it, or of a `want` or
  // an `unbuilt` of its own; null for none. A screen the version added or took out whole has no
  // boxes: they would be round every part.
  function partColors(id, def) {
    const colors = new Map();
    const diff = diffOf(id);
    for (const [n, item] of LOOK && !MARKS ? [] : Object.entries(def.items || {})) {
      const ver = verOf(diff, n);
      const box = ver ? !ver.whole && `fm-outline is-ver-${ver.ver}`
        : !BEFORE && (hasWant(item) ? "fm-outline" : hasUnbuilt(item) && "fm-outline is-unbuilt");
      colors.set(n, { num: colorOf(item, ver), box: box || null });
    }
    return colors;
  }
  const NO_COLOR = { num: null, box: null };

  // ---------- what isn't written exactly yet: wf-rough, and skeletons ----------

  // A `wf-rough` box in a class attribute of the screen's markup, as check.mjs finds it.
  const ROUGH = /\bclass\s*=\s*["'][^"']*\bwf-rough\b/;
  // A skeleton: a screen whose markup has wf-rough boxes and that has no items yet.
  const isSkeleton = (def) => deviceOf(def) !== "none" && typeof def.html === "string" && ROUGH.test(def.html)
    && Object.keys(def.items || {}).length === 0;

  // What a part's row of a functional spec leaves out (format.md, A number is a row): "desc"; each
  // of the five cases a part that processes something has in neither its outcomes nor its `na`; a
  // list's "data" and "empty"; a link's "go", when no outcome says where it goes, by a go or in its
  // text; a field's "rules". None: the row is whole.
  // check.mjs has the same function, word for word, and warns about each of these on a detailed
  // feature's screens; tests/part-gaps.test.mjs keeps the two the same.
  function partGaps(item) {
    const said = (v) => typeof v === "string" && v.trim() !== "";
    const lines = (v) => said(v) || (Array.isArray(v) && v.length > 0 && v.every(said));
    const isMap = (v) => v != null && typeof v === "object" && !Array.isArray(v);
    if (!isMap(item)) return [];
    const outcomes = Array.isArray(item.outcomes) ? item.outcomes.filter(isMap) : [];
    const na = isMap(item.na) ? item.na : {};
    const settled = (type) => outcomes.some((o) => o.type === type) || said(na[type]);
    // An outcome that only moves: back, or a go with no message, slot or text.
    const onlyMoves = (o) => o.type === "back" || (o.go != null && !said(o.message) && o.show == null && !said(o.text));
    const acts = ["button", "input", "select", "toggle"].includes(item.kind);
    const processes = acts && (lines(item.process) || outcomes.some((o) => !onlyMoves(o)));
    return [
      !said(item.desc) && "desc",
      ...(processes ? ["success", "failure", "back", "error", "exception"].filter((type) => !settled(type)) : []),
      item.kind === "list" && !lines(item.data) && "data",
      item.kind === "list" && !settled("empty") && "empty",
      item.kind === "link" && !outcomes.some((o) => o.go != null || said(o.text)) && "go",
      item.kind === "input" && !lines(item.rules) && "rules",
    ].filter(Boolean);
  }

  // What a screen's own block leaves out (format.md, A number is a row): "exception", when it has a
  // `pre` and neither an outcome of its own of type exception nor an `na.exception`, so what
  // happens when it opens while that isn't true goes unsaid. None: the block is whole. check.mjs
  // has the same function, word for word, and warns about it on a detailed feature's screens;
  // tests/part-gaps.test.mjs keeps the two the same.
  function screenGaps(def) {
    const said = (v) => typeof v === "string" && v.trim() !== "";
    const lines = (v) => said(v) || (Array.isArray(v) && v.length > 0 && v.every(said));
    const isMap = (v) => v != null && typeof v === "object" && !Array.isArray(v);
    if (!isMap(def) || !lines(def.pre)) return [];
    const outcomes = Array.isArray(def.outcomes) ? def.outcomes.filter(isMap) : [];
    const na = isMap(def.na) ? def.na : {};
    return outcomes.some((o) => o.type === "exception") || said(na.exception) ? [] : ["exception"];
  }

  // A screen whose own block isn't whole yet (screenGaps): its id in its head dashed. Not a unit
  // with no screen, which check.mjs holds to no row either, nor in look mode.
  const roughHead = (def) => !LOOK && deviceOf(def) !== "none" && screenGaps(def).length > 0;

  // The numbers of a screen's parts whose row isn't whole yet (partGaps), each an open dashed
  // circle on its badge and in the table. None on a unit with no screen, which check.mjs doesn't
  // hold to its rows either, and none in look mode, whose images show the screen alone.
  function roughParts(def) {
    const items = def.items || {};
    if (LOOK || deviceOf(def) === "none") return new Set();
    return new Set(sortedKeys(items).filter((n) => partGaps(items[n]).length > 0));
  }

  // ---------- versions: the spec as version.mjs kept it before each change (versions.js) ----------

  let versionsData = null;        // { current: { version, updated, note, unbuilt }, history: [{ version, updated, note, order }] }; null without versions.js, and in look mode without `&marks`
  const snapshots = new Map();    // the versions kept, by number: { list (its flows.js's), screens }
  let atVersion = null;           // the number of the version on the page
  let diffOn = true;              // whether what it changed since the one before shows
  let prior = null;               // the version kept before it: { version, screens, entries }; null for the first
  let deletedScreens = new Map(); // the screens of that one it doesn't have, while what it changed shows
  let goneFrom = new Map();       // a feature some of them were in → the ids of its screens as it was

  const atLatest = () => !versionsData || atVersion === versionsData.current.version;
  const isDeletedScreen = (id) => !screens.has(id) && deletedScreens.has(id);
  // A screen the page can show: the version's, or one it took out.
  const defOf = (id) => screens.get(id) || deletedScreens.get(id);
  // Whether a screen takes notes: the texts to change, the questions to answer, the talk box, the
  // numbers to add; and App. Only the spec as it is now does: a version kept before, a screen taken
  // out, and a step of a replay, are to read.
  const canNote = (id) => NOTES_ON && !replay && atLatest() && !isDeletedScreen(id);

  // fermata.versions's argument, as version.mjs writes it; null, with a warning, for what isn't.
  function readVersions(meta) {
    const isVersion = (v) => Boolean(v) && Number.isInteger(v.version);
    if (meta && isVersion(meta.current) && Array.isArray(meta.history) && meta.history.every(isVersion)) return meta;
    console.warn("fermata: versions.js should call fermata.versions({ current: { version, updated }, history: [{ version, updated, order }] }), as version.mjs writes it. Showing the spec as it is now only.");
    return null;
  }

  // The versions kept that the page can show, the oldest first.
  const keptVersions = () => versionsData.history.filter((v) => snapshots.has(v.version));

  // A version kept: its screens in the order index.html loaded them then, and its entry pages.
  function keptVersion({ version, order }) {
    const kept = snapshots.get(version);
    if (!kept.entries) {
      const ids = (Array.isArray(order) ? order : []).filter((id) => kept.screens.has(id));
      kept.screens = new Map(ids.concat(Array.from(kept.screens.keys())).map((id) => [id, kept.screens.get(id)]));
      kept.entries = { list: kept.list == null ? null : readFlows(kept.list) };
    }
    return { version, screens: kept.screens, entries: kept.entries.list };
  }

  // Puts a list of entry pages in the navigation, or none (null). What is selected stays so where the
  // list has it, by name.
  function useEntries(list) {
    const entry = entries && entries[entryIndex];
    const feature = entry && entry.features[featureIndex];
    entries = list;
    entryIndex = entries && entry ? Math.max(0, entries.findIndex((e) => e.name === entry.name)) : 0;
    featureIndex = entries && feature ? Math.max(0, entries[entryIndex].features.findIndex((f) => f.name === feature.name)) : 0;
  }

  // The same of a spec that may have no versions: then the spec as it is now. version: null for the latest.
  function putVersion(version) {
    if (versionsData) { useVersion(version == null ? versionsData.current.version : version); return; }
    atVersion = null;
    prior = null;
    deletedScreens = new Map();
    goneFrom = new Map();
    diffs.clear();
    openCache = null;
    screens = liveScreens;
    useEntries(liveEntries);
  }

  // Puts a version on the page, the spec as it is now or one kept, with the one kept before it, and,
  // while what it changed shows, the screens it took out. What is selected in the navigation stays
  // so where this version has it (useEntries). The caller draws the page.
  function useVersion(version) {
    const mine = version === versionsData.current.version ? null : keptVersions().find((v) => v.version === version);
    const kept = mine ? keptVersion(mine) : { version: versionsData.current.version, screens: liveScreens, entries: liveEntries };
    ({ version: atVersion, screens } = kept);
    useEntries(kept.entries);
    const before = keptVersions().filter((v) => v.version < atVersion).pop();
    prior = before ? keptVersion(before) : null;
    deletedScreens = new Map(diffOn && prior ? Array.from(prior.screens).filter(([id]) => !screens.has(id)) : []);
    goneFrom = goneFeatures();
    diffs.clear();
    openCache = null;
  }

  // `?look&marks=before`: in place of the spec as it is now, the version kept before it, with what was
  // done to that one since: a screen taken out whole, as it is on the page, and of each other screen
  // the parts taken out or changed, by the numbers they had. No screen without such a version.
  function useBefore() {
    const now = screens;
    const then = prior ? prior.screens : new Map();
    screens = new Map(Array.from(then).filter(([id]) => now.has(id)));
    for (const [id, was] of screens) {
      const { ver, parts: since, gone } = diffScreen(was, now.get(id));
      const parts = new Map(gone.map(({ n }) => [n, { ver: "del" }]));
      for (const [m, n] of twinsOf(was.items || {}, now.get(id).items || {})) if (since.has(n)) parts.set(m, { ver: "mod" });
      diffs.set(id, { ver, own: null, parts, gone: [] });
    }
  }

  // The features the screens taken out were in, as the version has each now: the one of the same
  // entry page and name, else the one with the most of its screens.
  function goneFeatures() {
    const from = new Map();
    if (!entries || !prior || !prior.entries || !deletedScreens.size) return from;
    const now = entries.flatMap((entry) => entry.features.map((feature) => ({ entry, feature })));
    for (const entry of prior.entries) {
      for (const { name, screens: ids } of entry.features) {
        if (!ids.some((id) => deletedScreens.has(id))) continue;
        const shared = (x) => x.feature.screens.filter((id) => ids.includes(id)).length;
        const same = now.find((x) => x.entry.name === entry.name && x.feature.name === name)
          || now.filter(shared).sort((a, b) => shared(b) - shared(a))[0];
        if (same) from.set(same.feature, Array.from(new Set((from.get(same.feature) || []).concat(ids))));
      }
    }
    return from;
  }

  // The ids of the screens in order, those the version took out among them, each after the one it
  // came after.
  function listedScreens() {
    const ids = Array.from(screens.keys());
    let at = 0;
    for (const id of deletedScreens.size ? prior.screens.keys() : []) {
      if (screens.has(id)) at = ids.indexOf(id) + 1;
      else ids.splice(at++, 0, id);
    }
    return ids;
  }

  // The latest of some dates (YYYY-MM-DD), or undefined.
  const latestOf = (dates) => dates.filter((d) => typeof d === "string" && d).sort().pop();

  // The versions the page can show, the newest first, { version, updated, note }: the spec as it is
  // now, with the date it was last changed, then those kept that have a screen (an HTML of some
  // screens alone, export.mjs, may have none of them then). As many at most as version.mjs keeps.
  const MAX_VERSIONS = 20;
  function versionList() {
    const { current: now } = versionsData;
    const updated = latestOf([now.updated].concat(Array.from(liveScreens.values(), (def) => def.updated)));
    return [Object.assign({}, now, { updated })].concat(keptVersions().filter((v) => snapshots.get(v.version).screens.size).reverse()).slice(0, MAX_VERSIONS);
  }

  // On the line at the top: the version on the page, its note in the tooltip, on a button that opens
  // the list to pick another from (openVerMenu); and, for one with a version kept before it, whether
  // what it changed shows.
  function versionBar() {
    if (!versionsData) return null;
    const list = versionList();
    const pick = h("button", {
      type: "button", class: "fm-ver-pick", "data-version": atVersion, "aria-label": T.version,
      "aria-haspopup": "listbox", "aria-expanded": "false", "aria-controls": VER_MENU_ID,
      title: (list.find((v) => v.version === atVersion) || list[0]).note, text: `v${atVersion}`,
    });
    pick.addEventListener("click", () => { if (verMenu) closeVerMenu(true); else openVerMenu(pick); });
    pick.addEventListener("keydown", (event) => {
      if (verMenu || !["ArrowDown", "ArrowUp"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      openVerMenu(pick);
    });
    const toggle = prior && h("button", { type: "button", class: "fm-diff-btn", "aria-pressed": String(diffOn), text: T.verDiff });
    if (toggle) toggle.addEventListener("click", () => pickVersion(atVersion, !diffOn));
    return h("div", { class: "fm-ver-bar" }, pick, toggle);
  }

  // As the user picks one there. In a replay it is a version of the spec as it is now they go to, if
  // that one still has it.
  function pickVersion(version, on) {
    if (!replay) { showVersion(version, on); return; }
    leaveReplay(() => { if (versionsData && versionList().some((v) => v.version === version)) showVersion(version, on); });
  }

  // Another version on the page, or this one with what it changed shown or not: the overview, or
  // the screen that was on it, or the version's first where it doesn't have that one. What was
  // being written stays a note, and the control that was pressed keeps the focus.
  function showVersion(version, on) {
    if (editing) finishEdit(false);
    hideTip();
    const at = document.activeElement;
    const control = !at ? null : at.closest(".fm-ver-pick, .fm-ver-menu") ? ".fm-ver-pick" : at.closest(".fm-diff-btn") ? ".fm-diff-btn" : null;
    diffOn = on;
    useVersion(version);
    syncNav();
    if (overview) {
      showOverview();
    } else if (flowPage) {
      showFlow();
    } else if (current) {
      const stays = Boolean(defOf(current.id));
      const id = stays ? current.id : firstId();
      if (!stays) setAddress(hashFor(id), false);
      render(id, stays ? current.state : null);
      tidyAddress(id, readHash().state);
      if (island) drawHead(); // its number's color
    }
    const again = control && topLine().querySelector(control);
    if (again) again.focus({ preventScroll: true });
  }

  // ----- the list of versions its button opens -----

  const VER_MENU_ID = "fm-ver-menu";
  let verMenu = null; // while it is open: { box, button }

  // Under its button, their right sides in line; on the body, as the line at the top scrolls sideways
  // and would cut it. The newest first, a line each: its number, its note and the date it was last
  // changed, the one on the page marked and focused. A few show at once, the others as it scrolls. The
  // arrows, Home and End go from one to another; one pressed is the one picked (pickVersion), and the
  // focus goes back to the button, on the line drawn anew too (showVersion, keepFocus).
  function openVerMenu(button) {
    closeMore();
    closeSpeedMenu();
    const box = h("div", { class: "fm-ver-menu", id: VER_MENU_ID, role: "listbox", "aria-label": T.version }, versionList().map((v) => {
      const on = v.version === atVersion;
      return h("button", { type: "button", role: "option", class: `fm-ver-opt${on ? " is-current" : ""}`, "data-version": v.version, "aria-selected": String(on), title: v.note || "" },
        h("span", { class: "fm-ver-num", text: `v${v.version}` }),
        h("span", { class: "fm-ver-note", text: v.note || "" }),
        v.updated && h("span", { class: "fm-ver-date", text: v.updated }));
    }));
    const options = Array.from(box.children);
    box.addEventListener("click", (event) => {
      const option = event.target.closest(".fm-ver-opt");
      if (!option) return;
      const version = Number(option.getAttribute("data-version"));
      closeVerMenu(true);
      if (version !== atVersion) pickVersion(version, diffOn);
    });
    box.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Tab") { closeVerMenu(true); return; } // on from its button, or back
      const at = options.indexOf(document.activeElement);
      const to = { ArrowDown: Math.min(at + 1, options.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: options.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      focusOption(options[to]);
    });
    document.body.append(box);
    verMenu = { box, button };
    button.setAttribute("aria-expanded", "true");
    const at = button.getBoundingClientRect();
    putOver(box, at.right - box.getBoundingClientRect().width, at.bottom + 6);
    focusOption(box.querySelector(".is-current") || options[0]);
  }

  function focusOption(option) {
    option.focus({ preventScroll: true });
    option.scrollIntoView({ block: "nearest" });
  }

  function closeVerMenu(back) {
    if (!verMenu) return;
    const { box, button } = verMenu;
    verMenu = null;
    button.setAttribute("aria-expanded", "false");
    box.remove();
    if (back) button.focus({ preventScroll: true });
  }

  // It closes with Esc, which then does nothing else, a press or the focus elsewhere, and once its
  // button may have moved: the window resized, the line at the top scrolled or drawn anew (syncNav).
  function listenForVersions() {
    window.addEventListener("keydown", (event) => {
      if (!verMenu || event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeVerMenu(true);
    }, true);
    const inIt = (node) => node instanceof Node && (verMenu.box.contains(node) || verMenu.button.contains(node));
    for (const type of ["pointerdown", "focusin"]) document.addEventListener(type, (event) => { if (verMenu && !inIt(event.target)) closeVerMenu(); }, true);
    document.addEventListener("scroll", ({ target }) => { if (verMenu && target === topLine()) closeVerMenu(); }, { capture: true, passive: true });
    window.addEventListener("resize", () => closeVerMenu());
  }

  // ---------- what a version changed since the one before ----------

  // Whether two versions of a screen's definition, of a field of it or of the list of flows say the
  // same. What only says when it was written, where the app has it or what is still to build doesn't
  // count, nor do spaces, an empty value left out, or a text written as a list of one.
  // versions-file.mjs has the same function, word for word, by which version.mjs tells whether there
  // is anything new to keep; tests/check-versions-unbuilt.test.mjs keeps the two the same.
  function sameSpecContent(a, b) {
    const aside = ["version", "updated", "seen", "source", "route", "url", "from", "want", "unbuilt"];
    const read = (value, name) => {
      const text = typeof value === "function" ? String(value) : value;
      if (typeof text === "string") return text.replace(/\s+/g, " ").trim() || null;
      if (value == null || typeof value !== "object") return value == null ? null : value;
      if (Array.isArray(value)) {
        const list = value.map((item) => read(item)).filter((item) => item !== null);
        if (!list.length) return null;
        return list.length === 1 && typeof list[0] === "string" ? list[0] : list;
      }
      // The keys of states and na are names of their own, and the first of the states is the default.
      const keys = Object.keys(value).filter((key) => name === "states" || name === "na" || !aside.includes(key));
      if (name !== "states") keys.sort();
      const pairs = keys.map((key) => [key, read(value[key], key)]).filter((pair) => pair[1] !== null);
      return pairs.length ? pairs : null;
    };
    return JSON.stringify(read(a)) === JSON.stringify(read(b));
  }

  // What the version did, as `ver`: "add", "mod" or "del". whole: to the screen, with all it has.
  const ADDED = { ver: "add", whole: true };
  const TAKEN_OUT = { ver: "del", whole: true };
  const diffs = new Map(); // what it changed of each screen, by id (diffOf), while the version is on the page

  // What the version on the page changed of a screen, or null while that doesn't show: ADDED or
  // TAKEN_OUT, else as diffScreen gives it.
  function diffOf(id) {
    if (!diffOn || !prior) return null;
    if (!diffs.has(id)) {
      const was = prior.screens.get(id);
      const now = screens.get(id);
      diffs.set(id, !now ? TAKEN_OUT : !was ? ADDED : diffScreen(was, now));
    }
    return diffs.get(id);
  }

  // What it did to part n of a screen, from diffOf; null for nothing.
  const verOf = (diff, n) => (!diff ? null : diff.whole ? diff : diff.parts.get(String(n)) || null);

  const hasKey = (map, key) => Object.prototype.hasOwnProperty.call(map, key);
  // A value as one line of text, to compare.
  const flat = (value) => (value == null ? "" : String(value).replace(/\s+/g, " ").trim());
  // The lines of a field of one or more.
  const rowsIn = (value) => (value == null || value === "" ? [] : [].concat(value));

  // How alike two texts read, from 0 to 1: the share of their pairs of letters that both have.
  function alike(a, b) {
    const x = flat(a);
    const y = flat(b);
    if (x === y) return x ? 1 : 0;
    const left = new Map();
    for (let i = 1; i < x.length; i++) { const two = x.slice(i - 1, i + 1); left.set(two, (left.get(two) || 0) + 1); }
    let both = 0;
    for (let i = 1; i < y.length; i++) {
      const two = y.slice(i - 1, i + 1);
      if (left.get(two) > 0) { both += 1; left.set(two, left.get(two) - 1); }
    }
    const all = x.length + y.length - 2;
    return all > 0 ? (2 * both) / all : 0;
  }

  // A screen in two versions: { ver, own, parts, gone }. ver: "mod", or null when both say the same
  // (sameSpecContent) or differ only in what the page doesn't show (setup, a question). own: what
  // changed of the screen's own (ownDiff). parts: what the version did to its parts, by number:
  // { ver: "add" }, or as ownDiff. gone: the parts it took out, { n, item, after }, after: the
  // number now of the one it came after, or null.
  function diffScreen(was, now) {
    const parts = new Map();
    const gone = [];
    if (was === now || sameSpecContent(was, now)) return { ver: null, own: null, parts, gone };
    const a = was.items || {};
    const b = now.items || {};
    const twins = twinsOf(a, b);
    const mine = new Map(Array.from(twins, ([m, n]) => [n, m]));
    // A number in the version before, as this one has it, and one in this version: null for a part
    // only one of them has. One with no row is told by its number alone.
    const then = (n) => (hasKey(a, n) ? twins.get(n) || null : n);
    const since = (n) => (hasKey(b, n) && !mine.has(n) ? null : n);
    const drawn = deviceOf(was) !== "none" && deviceOf(now) !== "none";
    for (const n of sortedKeys(b)) {
      const m = mine.get(n);
      if (m == null) { parts.set(n, { ver: "add" }); continue; }
      const d = ownDiff(a[m] || {}, b[n] || {}, PART_LINES, then);
      if (drawn && partHtml(was, m) !== partHtml(now, n)) d.ver = "mod";
      if (d.ver) parts.set(n, d);
    }
    let after = null;
    for (const m of sortedKeys(a)) {
      if (twins.has(m)) after = twins.get(m);
      else gone.push({ n: m, item: a[m] || {}, after });
    }
    const own = ownDiff(was, now, ["purpose"].concat(SCREEN_LINES), then);
    const looks = deviceOf(was) !== deviceOf(now) || !sameSpecContent({ states: was.states }, { states: now.states })
      || (drawn && groundHtml(was, then) !== groundHtml(now, since));
    return { ver: own.ver || looks || parts.size || gone.length ? "mod" : null, own, parts, gone };
  }

  // Outcome ids that many parts have, so they say little of which part it is.
  const COMMON_IDS = new Set(["ok", "back", "error", "fail", "failure", "cancel", "none", "empty", "loading", "success"]);

  // The parts of two versions of a screen that are the same part: its number then → its number now.
  // By the id of an outcome only one part has in each; by a kind and name only one has; by a common
  // id only one has, for two of a kind that read alike; and by the number, for two of a kind with
  // one name, or that say something alike. Any other was taken out, or is new.
  function twinsOf(was, now) {
    const twins = new Map();
    const taken = new Set();
    const only = (items, skip, keysOf) => { // a key only one part has → its number
      const index = new Map();
      for (const n of sortedKeys(items)) {
        if (skip.has(n)) continue;
        for (const key of new Set(keysOf(items[n] || {}))) index.set(key, index.has(key) ? null : n);
      }
      return index;
    };
    const join = (keysOf, fits) => {
      const here = only(now, taken, keysOf);
      for (const [key, m] of only(was, twins, keysOf)) {
        const n = here.get(key);
        if (m == null || n == null || twins.has(m) || taken.has(n) || (fits && !fits(was[m], now[n]))) continue;
        twins.set(m, n);
        taken.add(n);
      }
    };
    const ids = (item, common) => outcomesOf(item).map((o) => o.id).filter((id) => id && COMMON_IDS.has(id) === common);
    join((item) => ids(item, false));
    join((item) => (flat(item.name) ? [`${item.kind}\n${flat(item.name)}`] : []));
    join((item) => ids(item, true), (a, b) => a.kind === b.kind && (alike(a.name, b.name) >= 0.5 || saysAlike(a, b)));
    for (const n of sortedKeys(now)) {
      const a = was[n] || {};
      const b = now[n] || {};
      if (taken.has(n) || twins.has(n) || !hasKey(was, n) || a.kind !== b.kind) continue;
      if (flat(a.name) === flat(b.name) || saysAlike(a, b)) { twins.set(n, n); taken.add(n); }
    }
    return twins;
  }

  // Whether two parts have a line or an outcome alike.
  function saysAlike(a, b) {
    const close = (x, y) => alike(x, y) >= 0.7;
    const meet = (xs, ys, test) => xs.some((x) => ys.some((y) => test(x, y)));
    return ["desc", "rules", "default", "data", "process"].some((key) => meet(rowsIn(a[key]), rowsIn(b[key]), close))
      || meet(outcomesOf(a), outcomesOf(b), (x, y) => close(x.text, y.text) || close(x.message, y.message)
        || (x.go != null && x.go === y.go && x.type === y.type));
  }

  // What changed of a part, or of a screen's own: ver, "mod" or null for nothing; was, it as it was;
  // name and kind, whether that is another; fields, the lines of each field that changed
  // (lineDiff); outcomes (outcomeDiff), or null.
  function ownDiff(was, now, keys, then) {
    const fields = {};
    for (const key of keys) {
      const rows = lineDiff(was[key], now[key]);
      if (rows) fields[key] = rows;
    }
    const name = flat(was.name) !== flat(now.name);
    const kind = flat(was.kind) !== flat(now.kind);
    const outcomes = outcomeDiff(outcomesOf(was), outcomesOf(now), then);
    const changed = name || kind || outcomes || Object.keys(fields).length > 0 || !sameSpecContent({ na: was.na }, { na: now.na });
    return { ver: changed ? "mod" : null, was, name, kind, fields, outcomes };
  }

  // The lines of a field in this version and those taken out, in one order: { i, ver, was }, i the
  // line's index now (none for one taken out), was what one changed or taken out said. null when
  // both have the same lines. As many lines both have as can stay in order do, and of the rest, two
  // that are half alike or more are one line changed; so are a field's only lines, whatever they say.
  function lineDiff(was, now) {
    const a = rowsIn(was);
    const b = rowsIn(now);
    if (a.length === b.length && a.every((line, i) => flat(line) === flat(b[i]))) return null;
    if (a.length === 1 && b.length === 1) return [{ i: 0, ver: "mod", was: a[0] }];
    // What two lines are worth as one: more for the same than for any number of lines alike.
    const most = Math.min(a.length, b.length) + 1;
    const worth = a.map((x) => b.map((y) => { const near = alike(x, y); return flat(x) === flat(y) ? most : near >= 0.5 ? near : 0; }));
    const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0)); // best[i][j]: from a[i] and b[j] on
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) best[i][j] = Math.max(best[i + 1][j], best[i][j + 1], worth[i][j] ? worth[i][j] + best[i + 1][j + 1] : 0);
    }
    const rows = [];
    for (let i = 0, j = 0; i < a.length || j < b.length;) {
      if (i < a.length && j < b.length && worth[i][j] && best[i][j] === worth[i][j] + best[i + 1][j + 1]) {
        rows.push(worth[i][j] === most ? { i: j } : { i: j, ver: "mod", was: a[i] });
        i += 1;
        j += 1;
      } else if (i < a.length && (j === b.length || best[i][j] === best[i + 1][j])) {
        rows.push({ ver: "del", was: a[i] });
        i += 1;
      } else {
        rows.push({ i: j, ver: "add" });
        j += 1;
      }
    }
    return rows;
  }

  const OUTCOME_SAYS = ["type", "when", "text", "message", "show", "go", "how"]; // what the page shows of an outcome

  // The outcomes of a part, or of a screen's own, in two versions: { of, gone }, of: this version's →
  // { ver: "add" }, or { ver: "mod", was, keys } with what changed of it, or null; gone: those taken
  // out. null when they say the same. The same one by its id, else by its case and what it says.
  function outcomeDiff(was, now, then) {
    const of = new Map();
    const left = new Set(was);
    const said = (o, key) => flat(key === "type" ? o.type || "other" : o[key]);
    const take = (o, w) => {
      left.delete(w);
      const before = (key) => (key === "show" && w.show != null ? then(String(w.show)) || "none" : said(w, key));
      const keys = OUTCOME_SAYS.filter((key) => before(key) !== said(o, key));
      of.set(o, keys.length ? { ver: "mod", was: w, keys } : null);
    };
    const words = (o) => ["when", "text", "message"].map((key) => said(o, key)).join(" ");
    for (const o of now) {
      const w = o.id != null && was.find((x) => left.has(x) && x.id === o.id);
      if (w) take(o, w);
    }
    for (const o of now) {
      if (of.has(o)) continue;
      const [near] = Array.from(left, (w) => ({ w, by: said(w, "type") === said(o, "type") ? alike(words(w), words(o)) : 0 })).sort((x, y) => y.by - x.by);
      if (near && near.by >= 0.5) take(o, near.w);
      else of.set(o, { ver: "add" });
    }
    return left.size || Array.from(of.values()).some(Boolean) ? { of, gone: Array.from(left) } : null;
  }

  // A screen's html as it is written, to compare: with one space for any, and none beside a tag.
  const tidyHtml = (html) => html.replace(/\s+/g, " ").replace(/ ?(<[^>]*>) ?/g, "$1").trim();

  // Takes the marks of sample values (wf-sample) out of a copy to compare, in place: the class, and a
  // <span> there for it alone. A mark says whose words they are; the screen is the same without it.
  function dropSamples(copy) {
    for (const el of [copy, ...copy.querySelectorAll(".wf-sample")]) {
      if (!el.classList.contains("wf-sample")) continue;
      el.classList.remove("wf-sample");
      if (!el.classList.length) el.removeAttribute("class");
      if (el !== copy && el.localName === "span" && !el.attributes.length) el.replaceWith(...el.childNodes);
    }
  }

  // Part n's elements, without their number and without the parts in them, which are their own.
  function partHtml(def, n) {
    return Array.from(htmlOf(def).querySelectorAll(numSelector(n)), (el) => {
      const copy = el.cloneNode(true);
      copy.removeAttribute("data-n");
      for (const inner of copy.querySelectorAll("[data-n]")) inner.remove();
      dropSamples(copy);
      return tidyHtml(copy.outerHTML);
    }).join("\n");
  }

  // The rest of the screen: in place of each part with a row its number now (numberOf), or nothing
  // for one only one version has.
  function groundHtml(def, numberOf) {
    const written = htmlOf(def);
    const box = written.ownerDocument.createElement("div");
    box.append(written.cloneNode(true));
    for (const el of box.querySelectorAll("[data-n]")) {
      const n = el.getAttribute("data-n");
      if (box.contains(el) && hasKey(def.items || {}, n)) el.replaceWith(numberOf(n) === null ? "" : `[${numberOf(n)}]`);
    }
    dropSamples(box);
    return tidyHtml(box.innerHTML);
  }

  // ---------- address: #S-01, or #S-01/state ----------

  const decode = (text) => { try { return decodeURIComponent(text); } catch (err) { return text; } };

  function readHash() {
    const raw = location.hash.slice(1);
    const cut = raw.indexOf("/");
    return cut < 0
      ? { id: decode(raw), state: "" }
      : { id: decode(raw.slice(0, cut)), state: decode(raw.slice(cut + 1)) };
  }

  const hashFor = (id, state) => `#${encodeURIComponent(id)}${state ? `/${encodeURIComponent(state)}` : ""}`;

  // The overview's address: no screen's can be it, as hashFor writes an id before any "/" and an id
  // is a file's name. Not in look mode, which shows a screen's device only.
  const OVERVIEW = "#/";
  const atOverview = () => !LOOK && location.hash === OVERVIEW;
  // The flow page's, no screen's either: readHash would take it for a state of a screen with no id,
  // so it is asked about first.
  const FLOW_VIEW = "#/flow";
  const atFlow = () => !LOOK && location.hash === FLOW_VIEW;

  // Replace the address (no history entry) or push it (a new entry, so Back returns). Not in a replay,
  // which leaves the address, and what goes with it in the browser's history, as it was.
  function setAddress(hash, push) {
    if (replay || location.hash === hash) return;
    try {
      if (push) location.hash = hash;
      else location.replace(hash);
    } catch (err) { /* stay without an address */ }
  }

  // ---------- states: cases a user can't cause on the page ----------

  // A unit with no screen has none: there is nothing for a state to change.
  const stateKeys = (def) => (deviceOf(def) !== "none" && def.states && typeof def.states === "object" ? Object.keys(def.states) : []);

  // A known key, else the first (default) key, else null for a screen without states.
  function stateOf(def, key) {
    const keys = stateKeys(def);
    if (!keys.length) return null;
    return keys.includes(key) ? key : keys[0];
  }

  // What the address shows for a state: nothing for the default one.
  const addressState = (def, state) => (state && state !== stateKeys(def)[0] ? state : "");

  // The states a part or an outcome names (`states`, a key or a list of them), of those the screen
  // has; null when it names none, and so is in whichever state has it.
  function namedStates(def, value) {
    const keys = stateKeys(def);
    const named = listOf(value).filter((key) => keys.includes(key));
    return named.length ? named : null;
  }

  // Whether an element of a wireframe is in a state: by its own `data-state` (keys, a space between
  // them) and by the `states` of the part it is numbered as.
  function elementIn(def, el, key) {
    const item = (def.items || {})[el.getAttribute("data-n")] || {};
    return [(el.getAttribute("data-state") || "").split(/\s+/), item.states]
      .every((value) => (namedStates(def, value) || [key]).includes(key));
  }

  // Hides in a wireframe, before its setup runs, what is in other states than this one.
  function hideOthers(def, root, key) {
    for (const el of root.querySelectorAll("[data-state], [data-n]")) if (!elementIn(def, el, key)) el.hidden = true;
  }

  // Whether the screen's html, as it is written, shows part n in a state: setup may change it.
  function writtenIn(def, n, key) {
    const shows = (el) => !el || (!el.hidden && elementIn(def, el, key) && shows(el.parentElement));
    return Array.from(htmlOf(def).querySelectorAll(numSelector(n))).some(shows);
  }

  // The states whose labels a `how` says ("Pick the 'Loading' state"): the longest label first, each
  // taken out once found, so "Not saved again" doesn't say "Not saved" too; a label in letters or
  // digits only as whole words, so "Unsaved" doesn't say "saved".
  function saidStates(def, how) {
    const labels = new Map(stateKeys(def).map((key) => [key, String(def.states[key]).trim()]));
    const inWord = "\\p{Script=Latin}\\p{N}";
    const edge = new RegExp(`[${inWord}]`, "u");
    const said = [];
    let left = listOf(how).join("\n");
    for (const label of Array.from(new Set(labels.values())).filter(Boolean).sort((a, b) => b.length - a.length)) {
      const word = label.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&");
      const rest = left.replace(new RegExp(`${edge.test(label[0]) ? `(^|[^${inWord}])` : "()"}${word}${edge.test(label[label.length - 1]) ? `(?![${inWord}])` : ""}`, "gu"), "$1\n");
      if (rest !== left) said.push(...stateKeys(def).filter((key) => labels.get(key) === label));
      left = rest;
    }
    return said;
  }

  // The states an outcome is in, of its part or its screen (owner): those it names (`states`); else
  // the one its setup ran it in (ran, or null), a state other than the first whose key is its id,
  // and those its `how` says. With none of these it is what a user can make happen, so it is in the
  // states its part names, or in the first, the default one. The screen's own that moves to another
  // screen is in the first too: the state that runs it leaves the screen before it can be read.
  function statesOfOutcome(def, owner, o, ran) {
    const keys = stateKeys(def);
    const named = namedStates(def, o.states);
    if (named) return new Set(named);
    const found = [ran, keys.indexOf(o.id) > 0 && o.id, ...saidStates(def, o.how)].filter(Boolean);
    if (owner === def && o.go) found.push(keys[0]);
    return new Set(found.length ? found : namedStates(def, owner.states) || keys.slice(0, 1));
  }

  // ---------- navigation: entry pages, features and screens (flows.js), or one tab per screen ----------

  function syncNav() {
    closeVerMenu();
    if (entries) {
      if (tabBar) tabBar.remove();
      tabBar = null;
      buildFlows();
    } else {
      if (flowBox) { closeMore(); flowBox.remove(); entryBar.remove(); }
      flowBox = null;
      entryBar = null;
      syncTabs();
    }
  }

  function markNav() {
    if (flowBox) markFlows();
    else markTab();
  }

  // The line that stays at the window's top: with the screens' tabs on it, or over flows.js's panel.
  const topLine = () => tabBar || entryBar;

  // The spec's title; in a replay, as it was at that step.
  const specTitle = () => (replay ? replay.frames[replay.at].title : document.title).trim();

  // At that line's left end, the spec's title, which opens the overview, and the flow page's link.
  function leftLinks() {
    const title = specTitle();
    return [title && h("a", { class: "fm-doc", href: OVERVIEW, text: title }),
      (screens.size > 0 || entries) && h("a", { class: "fm-flow-link", href: FLOW_VIEW, text: T.flow })];
  }

  // At its right end, the spec's versions (versionBar), Watch (watchButton) and what replays the
  // spec's steps (replayControl), before which markKey puts what the colors stand for. Last, the
  // current screen's id and name, shown once its head has scrolled out of view (markHere): for the
  // eye only, as the screen's head says them.
  const rightTools = () => [versionBar(), watchButton(), replayControl(), hereBox()];
  const hereBox = () => h("span", { class: "fm-here", "aria-hidden": "true" }, h("span", { class: "fm-here-id" }), h("span", { class: "fm-here-name" }));

  // The title marked while the overview shows, and the flow page's link while that does.
  function markTitle() {
    for (const [selector, page] of [[".fm-doc", overview], [".fm-flow-link", flowPage]]) {
      const link = topLine() && topLine().querySelector(selector);
      if (link) setCurrent(link, Boolean(page), "page");
    }
  }

  // First at that line's right end, what each color on the page now stands for, in the words its tag
  // has: those in the spec, the overview or the flow page, and on the tabs or the selected feature's
  // cards, but not on what the state picked doesn't have (markStates); none of them, no key. For the
  // eye only, as every place with a color says it in words too.
  function markKey() {
    const line = topLine();
    if (LOOK || !line) return;
    const old = line.querySelector(".fm-key");
    if (old) old.remove(); // first: on the line of tabs, its own colors would count
    const drawn = [overview || flowPage || (current && current.spec), tabBar || flowBox.querySelector(".fm-path")].filter(Boolean);
    const items = [["is-ver-add", T.ver.add], ["is-ver-mod", T.ver.mod], ["is-ver-del", T.ver.del], ["is-unbuilt", T.unbuilt], ["is-want", T.want]]
      .filter(([color]) => drawn.some((el) => Array.from(el.querySelectorAll(`.${color}`)).some((node) => !node.closest(`.${STATE_OFF}`))));
    if (!items.length) return;
    const key = h("span", { class: "fm-key", "aria-hidden": "true" }, items.map(([color, text]) => h("span", { class: `fm-key-item ${color}`, text })));
    line.insertBefore(key, line.querySelector(".fm-ver-bar, .fm-watch-btn, .fm-replay-open, .fm-replay-bar, .fm-here"));
  }

  // The screen's id and name at the line's right end while the screen's head is above what shows of
  // the spec; none on the overview, nor in a replay, whose buttons before it would move from step to
  // step as it comes and goes.
  function markHere(s) {
    const line = topLine();
    const here = line && line.querySelector(".fm-here");
    if (!here) return;
    const head = s && s.spec ? s.spec.querySelector(".fm-head") : null;
    const on = !replay && Boolean(head) && head.getBoundingClientRect().bottom <= shownIn(paneOf(s, s.spec)).top;
    if (on) {
      const [id, name] = here.children;
      if (id.textContent !== s.id) id.textContent = s.id;
      const said = s.def.name || "";
      if (name.textContent !== said) name.textContent = said;
    }
    here.classList.toggle("is-on", on);
  }

  function setCurrent(el, on, value) {
    el.classList.toggle("is-current", on);
    if (on) el.setAttribute("aria-current", value);
    else el.removeAttribute("aria-current");
  }

  // Keep a marked element in view when its row scrolls sideways.
  function keepInView(row, el) {
    const box = row.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.left < box.left) row.scrollLeft -= box.left - r.left + 16;
    else if (r.right > box.right) row.scrollLeft += r.right - box.right + 16;
  }

  // With versions.js the line stays, for the versions on it, over a spec of one screen too; and, for
  // Watch, on a page that watches, over one of none.
  function syncTabs() {
    const ids = listedScreens();
    if (ids.length < 2 && !versionsData && !watchState) {
      if (tabBar) tabBar.remove();
      tabBar = null;
      return;
    }
    if (!tabBar) {
      tabBar = h("nav", { class: "fm-tabs" });
      document.body.prepend(tabBar);
    }
    const tabs = ids.map((id) => {
      const def = defOf(id);
      const mark = markOf(id, def); // a dot beside the id (fermata.css); its words for the tooltip
      const tabClass = ["fm-tab", mark && mark.color, isSkeleton(def) && "is-rough"].filter(Boolean).join(" ");
      return h("a", { class: tabClass, href: hashFor(id), "data-screen": id, title: mark && mark.says },
        h("span", { class: ["fm-tab-id", ...markClasses(screenMark(id))].filter(Boolean).join(" "), text: id }),
        nameAfter(id, def));
    });
    const rule = h("span", { class: "fm-doc-rule", "aria-hidden": "true" });
    tabBar.replaceChildren(...[leftLinks(), rule, tabs, rightTools()].flat().filter(Boolean));
    markTab();
  }

  const verTag = (ver) => h("span", { class: `fm-tag is-ver-${ver}`, text: T.ver[ver] });
  // A screen's name, after its id in its tab or card: one the version took out, struck through, and
  // its tag.
  const nameAfter = (id, def) => (isDeletedScreen(id) ? [" ", def.name && h("del", { text: def.name }), verTag("del")] : def.name ? ` ${def.name}` : "");

  function markTab() {
    if (!tabBar) return;
    let on = null;
    for (const tab of tabBar.querySelectorAll(".fm-tab")) {
      const isCurrent = Boolean(current) && tab.getAttribute("data-screen") === current.id;
      setCurrent(tab, isCurrent, "page");
      if (isCurrent) on = tab;
    }
    markTitle();
    markKey();
    if (on) keepInView(tabBar, on);
  }

  // flows.js: fermata.flows([{ name, features: [{ name, status, screens: ["S-01", …] }] }]),
  // one item per entry page.
  function readFlows(list) {
    const ok = Array.isArray(list) && list.every((entry) =>
      entry && typeof entry.name === "string" && Array.isArray(entry.features) &&
      entry.features.every((feature) =>
        feature && typeof feature.name === "string" && Array.isArray(feature.screens) &&
        feature.screens.every((sid) => typeof sid === "string")));
    if (!ok) {
      console.warn('fermata: flows.js should call fermata.flows([{ name, features: [{ name, status, screens: ["S-01"] }] }]). Showing tabs instead.');
      return null;
    }
    return list.length ? list : null;
  }

  // Whether a feature has a screen, or had one the version took out of it.
  const featureHas = (feature, id) => feature.screens.includes(id) || (isDeletedScreen(id) && (goneFrom.get(feature) || []).includes(id));
  const entryHas = (entry, id) => entry.features.some((feature) => featureHas(feature, id));

  // The first registered screen of an entry page, in feature order.
  function firstScreenOf(entry) {
    for (const feature of entry.features) {
      for (const sid of feature.screens) if (screens.has(sid)) return sid;
    }
    return null;
  }

  const startsAt = (entry, id) => entry.features.length > 0 && entry.features[0].screens[0] === id;

  // Opening the page: the entry page that starts at the screen, else the first one that has it.
  // Moving between screens: keep the selected entry page if it has the screen, else the same as opening.
  // Returns true when the selection changed.
  function pickEntry(id, opening) {
    if (!entries) return false;
    if (!opening && entryHas(entries[entryIndex], id)) return false;
    let i = entries.findIndex((entry) => startsAt(entry, id));
    if (i < 0) i = entries.findIndex((entry) => entryHas(entry, id));
    if (i < 0 || i === entryIndex) return false;
    entryIndex = i;
    return true;
  }

  // Keep the selected feature if it has the screen; else the first feature that does;
  // else keep the index, clamped to the entry page's features.
  function pickFeature(id) {
    const features = entries[entryIndex].features;
    featureIndex = Math.max(0, Math.min(featureIndex, features.length - 1));
    if (features.length && featureHas(features[featureIndex], id)) return;
    const i = features.findIndex((feature) => featureHas(feature, id));
    if (i >= 0) featureIndex = i;
  }

  // Entry page by D16, then the feature; a new entry page picks from its first feature.
  // Returns true when either changed.
  function pickFlow(id, opening) {
    if (!entries) return false;
    const entryChanged = pickEntry(id, opening);
    if (entryChanged) featureIndex = 0;
    const before = featureIndex;
    pickFeature(id);
    return entryChanged || featureIndex !== before;
  }

  // Under the line at the window's top, a panel: the entry pages, a row of tabs scrolled as far
  // along as it was, and the selected one's features, goal and cards.
  function buildFlows() {
    if (!flowBox) {
      entryBar = h("nav", { class: "fm-entries" });
      flowBox = h("header", { class: "fm-flows" });
      for (const el of [entryBar, flowBox]) el.addEventListener("click", onFlowClick);
      document.body.prepend(entryBar, flowBox);
    }
    closeMore();
    closeVerMenu();
    const entry = entries[entryIndex];
    const old = flowBox.querySelector(".fm-entry-list");
    const along = old ? old.scrollLeft : 0;
    entryBar.replaceChildren(...[leftLinks(), rightTools()].flat().filter(Boolean));
    flowBox.replaceChildren(
      h("div", { class: "fm-panel" },
        h("div", { class: "fm-entry-list" }, entries.map((item, i) =>
          h("button", { type: "button", class: "fm-entry", "data-entry": i, text: item.name }))),
        h("div", { class: "fm-features" }, entry.features.map((item, i) =>
          h("button", { type: "button", class: "fm-feature", "data-feature": i, text: item.name }))),
        h("p", { class: "fm-goal", hidden: true }),
        h("div", { class: "fm-path" })));
    flowBox.querySelector(".fm-entry-list").scrollLeft = along;
    markFlows();
  }

  // Mark the selected entry page and feature, each kept in view in its row, and say the feature's
  // goal under them (none without one); then lay out the current screen with its neighbours,
  // again only when the feature, the screen or the room for them changed. On the overview, none is
  // marked; on the flow page, the entry page it shows, or All, which is there alone, as is, at the
  // row's right end, the button that shows every line.
  function markFlows() {
    if (!flowBox) return;
    const entryList = flowBox.querySelector(".fm-entry-list");
    const all = entryList.querySelector(".fm-flow-all");
    if (!flowPage && all) all.remove();
    else if (flowPage && !all) entryList.prepend(h("button", { type: "button", class: "fm-flow-all", text: T.all }));
    if (flowPage) setCurrent(entryList.querySelector(".fm-flow-all"), flowAll, "true");
    const lines = entryList.querySelector(".fm-flow-lines");
    if (!flowPage && lines) lines.remove();
    else if (flowPage && !lines) entryList.append(linesButton());
    else if (lines) lines.setAttribute("aria-pressed", String(flowLines));
    const rows = [
      [entryList, ".fm-entry", (el) => Number(el.getAttribute("data-entry")) === entryIndex],
      [flowBox, ".fm-feature", (el) => Number(el.getAttribute("data-feature")) === featureIndex],
    ];
    for (const [box, selector, isCurrent] of rows) {
      let on = null;
      for (const el of box.querySelectorAll(selector)) {
        const yes = !overview && !(flowPage && flowAll) && isCurrent(el);
        setCurrent(el, yes, "true");
        if (yes && !on) on = el;
      }
      if (on) keepInView(on.parentElement, on);
    }
    markTitle();
    const feature = entries[entryIndex].features[featureIndex];
    const goal = flowBox.querySelector(".fm-goal");
    const said = feature && typeof feature.goal === "string" ? feature.goal.trim() : "";
    if (goal.textContent !== said) goal.textContent = said;
    goal.hidden = !said;
    const path = flowBox.querySelector(".fm-path");
    const key = current ? [entryIndex, featureIndex, ...(versionsData ? [atVersion, diffOn] : []), LOW.matches ? "low" : "", current.id].join(" ") : "";
    if (path.getAttribute("data-for") !== key) {
      closeMore();
      const next = pathFor(key);
      path.replaceWith(next);
      const now = next.querySelector(".fm-now");
      if (now) keepInView(next, now);
    }
    markKey();
  }

  // A screen's moves to other screens, back moves left out: { go, n, oid, type, when } by item number,
  // then outcome order. `when` says which way: the item's name when it has one move, else the
  // outcome's `when` (or the name, without one). A unit with no screen moves nowhere.
  function movesOf(def) {
    const items = (def && deviceOf(def) !== "none" && def.items) || {};
    const moves = [];
    for (const n of sortedKeys(items)) {
      const item = items[n] || {};
      const own = outcomesOf(item).filter((o) => o.go && o.type !== "back");
      for (const o of own) {
        const when = own.length === 1 ? item.name || o.when : o.when || item.name;
        moves.push({ go: String(o.go), n, oid: o.id || null, type: o.type || "other", when: when || "" });
      }
    }
    return moves;
  }

  // ---------- the graph: which screen leads to which ----------

  // The shared rules lead nowhere and nothing leads to them, and what many screens share (a sidebar,
  // a top bar) is no step of a flow: neither is before or after another by its place in a list.
  const RULES = "RULE-01";
  const SHARED = /^COMM-\d+$/;
  const routeOf = (def) => (def && typeof def.route === "string" ? def.route.trim() : "");

  // Every edge between two screens of a version, { from, to, kind, n, oid, type, when, extras }, at most
  // one from one to another but for a `redirect`:
  //   move      a part moves there; n, oid, type (its outcome's) and when: its first way, extras: the
  //             others. What a menu does (below) is none.
  //   job       into a unit with no screen from the screen before it in a feature's list, and out of
  //             it to the screen after.
  //   listed    two screens one after the other in a feature's list that no move joins, while the
  //             feature is only listed, one of them isn't written yet, or neither has a move to or
  //             from the rest of it. Two of one `route` are one screen in parts: none between them.
  //   redirect  the screen's own outcome moves there, as when it opens with its `pre` not true.
  // A part of one name that moves to a screen from MENU_SCREENS screens or more is a menu they share,
  // as in enteredFrom. The cards before and after a screen and the flow page read these alone, so a
  // screen is after another exactly when that one is before it. all: the screens, by id; list: the
  // entry pages, or null.
  function edgesOf(all, list) {
    const edges = new Map(); // "from\nto" → its edge
    const redirects = [];
    const wired = new Set(); // pairs a menu joins: nothing more to say of their order
    const key = (from, to) => `${from}\n${to}`;
    const moves = Array.from(all, ([from, def]) => movesOf(def).filter((move) => move.go !== from).map((move) => ({ ...move, from, name: partName(def, move.n) }))).flat();
    const named = new Map(); // "to\na part's name" → the screens with such a part that moves there
    for (const { from, go: to, name } of moves) {
      if (name !== null) named.set(key(to, name), (named.get(key(to, name)) || new Set()).add(from));
    }
    for (const [from, def] of all) {
      for (const { go: to, n, oid, type, when, name } of moves.filter((move) => move.from === from)) {
        if (name !== null && named.get(key(to, name)).size >= MENU_SCREENS) { wired.add(key(from, to)); continue; }
        const edge = edges.get(key(from, to));
        if (edge) edge.extras.push({ n, oid, type, when });
        else edges.set(key(from, to), { from, to, kind: "move", n, oid, type, when, extras: [] });
      }
      if (deviceOf(def) === "none") continue;
      for (const o of outcomesOf(def)) {
        if (!o.go || o.type === "back" || String(o.go) === from) continue;
        const way = { n: null, oid: o.id || null, type: o.type || "other", when: o.when || "" };
        const edge = redirects.find((other) => other.from === from && other.to === String(o.go));
        if (edge) edge.extras.push(way);
        else redirects.push({ from, to: String(o.go), kind: "redirect", ...way, extras: [] });
      }
    }
    const isMove = (from, to) => edges.has(key(from, to)) && edges.get(key(from, to)).kind === "move";
    const isJob = (sid) => deviceOf(all.get(sid)) === "none";
    const isUnwritten = (sid) => !all.has(sid) || isSkeleton(all.get(sid));
    const routes = new Map(Array.from(all, ([sid, def]) => [sid, routeOf(def)]));
    const join = (from, to, kind) => { if (from !== to && !edges.has(key(from, to))) edges.set(key(from, to), { from, to, kind, n: null, oid: null, type: null, when: "", extras: [] }); };
    for (const feature of (list || []).flatMap((entry) => entry.features)) {
      const steps = feature.screens.filter((sid) => sid !== RULES);
      steps.forEach((a, i) => {
        if (isJob(a)) {
          const prev = steps.slice(0, i).reverse().find((sid) => !isJob(sid));
          const next = steps.slice(i).find((sid) => !isJob(sid));
          if (prev) join(prev, a, "job");
          if (next) join(a, next, "job");
          return;
        }
        const b = steps[i + 1];
        if (!b || isJob(b) || [a, b].some((sid) => SHARED.test(sid))) return;
        if (routes.get(a) && routes.get(a) === routes.get(b)) return;
        if ([[a, b], [b, a]].some(([from, to]) => isMove(from, to) || wired.has(key(from, to)))) return;
        const apart = !steps.some((sid) => isMove(a, sid)) && !steps.some((sid) => isMove(sid, b));
        if (feature.status === "listed" || isUnwritten(a) || isUnwritten(b) || apart) join(a, b, "listed");
      });
    }
    return Array.from(edges.values()).concat(redirects);
  }

  // The edges of the version on the page and, while what it changed shows, those the version before
  // had to or from the screens it took out. One that touches such a screen is `deleted`.
  function flowEdges() {
    const edges = edgesOf(screens, entries);
    const had = deletedScreens.size ? edgesOf(prior.screens, prior.entries) : [];
    const gone = (edge) => isDeletedScreen(edge.from) || isDeletedScreen(edge.to);
    const same = (a, b) => a.from === b.from && a.to === b.to && (a.kind === "redirect") === (b.kind === "redirect");
    return edges.concat(had.filter((edge) => gone(edge) && !edges.some((other) => same(edge, other))).map(renumbered))
      .map((edge) => (gone(edge) ? { ...edge, deleted: true } : edge));
  }

  // An edge of the version before with its parts' numbers as they are now (twinsOf), from a screen
  // that is still there; a part taken out since has none.
  function renumbered(edge) {
    if (edge.n == null || !screens.has(edge.from)) return edge;
    const twins = twinsOf(prior.screens.get(edge.from).items || {}, screens.get(edge.from).items || {});
    const [first, ...extras] = [edge, ...edge.extras].filter(({ n }) => twins.has(n)).map(({ n, oid, type, when }) => ({ n: twins.get(n), oid, type, when }));
    return { ...edge, ...(first || { n: null, oid: null, type: null, when: "" }), extras };
  }

  // The screens before and after one: every screen an edge but a redirect joins it to, each once, as
  // { sid } and its edge. Which they are goes by the edges alone; the feature selected sets their
  // order: its own first, those before in its list's order with the units with no screen last, those
  // after with these first and then the later screens, each side ending with the screens that stand
  // the other way in the list, then those the version took out; and after them all the others.
  function waysRound(id, feature) {
    const had = goneFrom.get(feature) || [];
    const list = isDeletedScreen(id) ? had : feature.screens;
    const at = list.indexOf(id);
    const order = listedScreens();
    const edges = flowEdges().filter((edge) => edge.kind !== "redirect");
    const side = (ways, isAfter) => {
      const rank = ({ sid }) => {
        if (!featureHas(feature, sid)) return 4;
        if (isDeletedScreen(sid) && !isDeletedScreen(id)) return 3;
        if (deviceOf(defOf(sid)) === "none") return isAfter ? 0 : 1;
        return (list.indexOf(sid) > at) === isAfter ? (isAfter ? 1 : 0) : 2;
      };
      const place = (way, i) => {
        if (isAfter) return i; // in the order of its moves
        const spot = rank(way) === 4 ? order.indexOf(way.sid) : list.indexOf(way.sid);
        return spot < 0 ? Infinity : spot;
      };
      return ways.map((way, i) => ({ way, by: [rank(way), place(way, i), i] }))
        .sort((a, b) => a.by[0] - b.by[0] || (a.by[1] === b.by[1] ? 0 : a.by[1] - b.by[1]) || a.by[2] - b.by[2])
        .map(({ way }) => way);
    };
    return {
      before: side(edges.filter((edge) => edge.to === id).map((edge) => ({ ...edge, sid: edge.from })), false),
      after: side(edges.filter((edge) => edge.from === id).map((edge) => ({ ...edge, sid: edge.to })), true),
    };
  }

  // ---------- the cards before and after the current screen ----------

  // The current screen, in bold, between the cards before and after it (waysRound), each side's lines
  // to it between them; an empty side goes, with its lines.
  function pathFor(key) {
    const feature = entries[entryIndex].features[featureIndex];
    const def = current && defOf(current.id); // none while a version without it is put on the page
    const { before, after } = def && feature ? waysRound(current.id, feature) : { before: [], after: [] };
    for (const ways of [before, after]) {
      // Of more than fit, one the version took out is among those that show.
      const gone = ways.findIndex((way) => way.deleted);
      if (ways.length > STACK && gone >= STACK - 1) ways.splice(STACK - 2, 0, ...ways.splice(gone, 1));
    }
    const mark = def && markOf(current.id, def);
    const nowClass = def && ["fm-now", mark && mark.color, isSkeleton(def) && "is-rough"].filter(Boolean).join(" ");
    return h("div", { class: "fm-path", "data-for": key },
      before.length > 0 && [cardsOf("before", before), linesTo("before", before)],
      def && h("div", { class: nowClass, "data-screen": current.id, title: mark && mark.says },
        h("span", { class: "fm-card-head" }, cardId(current.id), nameAfter(current.id, def)),
        def.purpose && h("span", { class: "fm-now-purpose", text: def.purpose })),
      after.length > 0 && [linesTo("after", after), cardsOf("after", after)]);
  }

  // A narrow or a low window, where a side shows one card (fermata.css has the same).
  const LOW = window.matchMedia("screen and (max-width: 720px), screen and (max-height: 679px)");
  // The most cards a side stacks in the height of one; of more, the first two show, over how many
  // more there are (+N), which opens all of them (openMore). So the menus are as tall on any screen.
  const STACK = 3;
  const shownOf = (ways) => (LOW.matches ? 1 : ways.length > STACK ? STACK - 1 : ways.length);

  // A side's cards, all of them, those with no room on screen too: printed, they all show.
  function cardsOf(side, ways) {
    const rest = ways.length - shownOf(ways);
    const cards = ways.map((way, i) => {
      const el = card(way);
      if (i >= 1) el.classList.add("is-compact-over");
      if (i >= STACK - 1 && ways.length > STACK) el.classList.add("is-over");
      return el;
    });
    return h("div", { class: "fm-col", role: "group", "aria-label": T[side], "data-count": ways.length > STACK ? "4+" : ways.length },
      cards,
      rest > 0 && h("button", {
        type: "button", class: "fm-more-btn", "data-side": side, text: `+${rest}`,
        "aria-label": `${T[side]} +${rest}`, "aria-expanded": "false", "aria-controls": MORE_ID,
      }));
  }

  // The lines between a side's cards and the current screen, one to each row of the stack, dashed
  // where no move joins them (`listed`); in a low window, and printed, one arrow.
  function linesTo(side, ways) {
    const isListed = (list) => list.every((way) => way.kind === "listed");
    const isGone = (list) => list.every((way) => way.deleted);
    const rows = ways.length > STACK ? [[ways[0]], [ways[1]], ways.slice(2)] : ways.map((way) => [way]);
    const mid = 42; // half the height of a card, as fermata.css has it
    const ys = [[mid], [19.5, 64.5], [13, mid, 71]][rows.length - 1];
    const head = (y) => `M22 ${y - 4}L27 ${y}L22 ${y + 4}`;
    const line = (list, i) => {
      const [from, to] = side === "before" ? [ys[i], mid] : [mid, ys[i]];
      return svg("path", {
        class: [isListed(list) && "is-unwired", isGone(list) && "is-ver-del"].filter(Boolean).join(" ") || null,
        d: from === to ? `M1 ${from}H26` : `M1 ${from}C14 ${from} 8 ${to} 20 ${to}H26`,
      });
    };
    return h("span", { class: "fm-path-arrow", "aria-hidden": "true" },
      h("span", { class: "fm-path-one", text: isListed(LOW.matches ? ways.slice(0, 1) : ways) ? "⇢" : "→" }),
      svg("svg", { class: "fm-path-lines", width: 28, height: 2 * mid, viewBox: `0 0 28 ${2 * mid}` },
        rows.map(line), (side === "before" ? [mid] : ys).map((y) => svg("path", { d: head(y) }))));
  }

  // A screen before or after the current one: a link with a preview, its id and name, and the
  // part and `when` that go there. A unit with no screen: the same, without a preview. A screen
  // with no file yet: a dashed card with its id only; a skeleton: dashed, with all the rest. A new
  // or changed screen has a dot beside its id, and its words in the tooltip (markOf); its preview
  // stays gray. One the version took out: in red, struck through. whole: with every way there, and
  // a dashed arrow for one no move leads to, as in the box +N opens.
  function card(way, whole) {
    const def = defOf(way.sid);
    const href = hashFor(way.sid);
    const unwired = way.kind === "listed" && "is-unwired";
    if (!def) {
      return h("a", { class: ["fm-card is-missing", unwired].filter(Boolean).join(" "), href, "data-screen": way.sid, "aria-label": `${way.sid} · ${T.missing}` },
        h("span", { class: "fm-card-id", text: way.sid }));
    }
    const none = deviceOf(def) === "none";
    const mark = markOf(way.sid, def);
    const cue = ({ n, when }) => n != null && h("span", { class: "fm-cue" }, h("span", { class: "fm-cue-n", text: n }), when ? ` ${when}` : "");
    return h("a", { class: ["fm-card", none && "is-none", mark && mark.color, isSkeleton(def) && "is-rough", unwired].filter(Boolean).join(" "), href, "data-screen": way.sid, title: mark && mark.says },
      !LOOK && !none && preview(def),
      h("span", { class: "fm-card-text" },
        h("span", { class: "fm-card-head" }, cardId(way.sid), nameAfter(way.sid, def)),
        cue(way),
        whole && way.extras.map(cue),
        whole && unwired && h("span", { class: "fm-cue", "aria-hidden": "true", text: "⇢" })));
  }

  // ----- all the cards of a side: the box +N opens -----

  const MORE_ID = "fm-more-pop";
  let more = null; // while it is open: { box, button }

  // Over the page, under its button, so the menus stay as tall: its cards whole, each a link to its
  // screen. The keyboard's focus goes to the first, and back to the button with Esc.
  function openMore(button) {
    closeVerMenu();
    closeSpeedMenu();
    const ways = waysRound(current.id, entries[entryIndex].features[featureIndex])[button.getAttribute("data-side")];
    const box = h("div", { class: "fm-more-pop", id: MORE_ID, role: "group", "aria-label": button.closest(".fm-col").getAttribute("aria-label") }, ways.map((way) => card(way, true)));
    box.addEventListener("click", (event) => {
      const link = event.target.closest(".fm-card");
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      closeMore();
      const sid = link.getAttribute("data-screen");
      if (defOf(sid)) go(sid);
      else if (current) toast([`${sid} · ${T.missing}`]);
    });
    document.body.append(box);
    more = { box, button };
    button.setAttribute("aria-expanded", "true");
    const at = button.getBoundingClientRect();
    putOver(box, at.left, at.bottom + 6);
    box.firstElementChild.focus({ preventScroll: true });
  }

  // Where a box over the page goes: as near to that place as leaves all of it in the window.
  function putOver(box, left, top) {
    const size = box.getBoundingClientRect();
    const within = (value, most) => Math.max(OVER_EDGE, Math.min(value, most - OVER_EDGE));
    box.style.left = `${within(left, document.documentElement.clientWidth - size.width)}px`;
    box.style.top = `${within(top, document.documentElement.clientHeight - size.height)}px`;
  }
  const OVER_EDGE = 12; // its least distance from the window's edges

  function closeMore(back) {
    if (!more) return;
    const { box, button } = more;
    more = null;
    button.setAttribute("aria-expanded", "false");
    box.remove();
    if (back) button.focus({ preventScroll: true });
  }

  // It closes with Esc, a press or the focus elsewhere, and once its button may have moved: the
  // window resized, the cards' row scrolled, or the page where the window scrolls it. Another
  // screen, feature or version draws the cards again, which closes it too (markFlows).
  function listenForMore() {
    window.addEventListener("keydown", (event) => {
      if (!more || event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeMore(true);
    }, true);
    const inIt = (node) => node instanceof Node && (more.box.contains(node) || more.button.contains(node));
    for (const type of ["pointerdown", "focusin"]) document.addEventListener(type, (event) => { if (more && !inIt(event.target)) closeMore(); }, true);
    document.addEventListener("scroll", ({ target }) => { if (target === document || (target instanceof Element && target.matches(".fm-path"))) closeMore(); }, { capture: true, passive: true });
    window.addEventListener("resize", () => closeMore());
    LOW.addEventListener("change", () => { if (flowBox) keepFocus(markFlows); });
  }

  // A screen's id on its card: a "?" or "!" on it while it has a question of its own with no
  // answer yet (screenMark).
  const cardId = (sid) => h("span", { class: ["fm-card-id", ...markClasses(screenMark(sid))].filter(Boolean).join(" "), text: sid });

  // A screen's wireframe as it first shows (no setup, no badges), scaled down to a card's
  // thumbnail by fermata.css. It sits in a shadow root, so lookups across the document (the
  // runtime's, a screen's setup) never reach it; the page's stylesheets are linked in again
  // there, and it shows once they load. Inert, so a press on it is the card's.
  function preview(def) {
    const device = deviceOf(def);
    const box = h("span", { class: `fm-thumb is-${device}`, inert: true, "aria-hidden": "true" });
    const screen = h("div", { class: "fm-screen" });
    screen.innerHTML = def.html || "";
    hideOthers(def, screen, stateOf(def));
    const mini = h("div", { class: `fm-mini is-${device}` }, screen);
    const styles = Array.from(document.head.querySelectorAll('link[rel~="stylesheet"], style'), (el) => el.cloneNode(true));
    let loading = 0;
    for (const link of styles.filter((el) => el.localName === "link")) {
      loading += 1;
      const loaded = () => { loading -= 1; if (!loading) mini.hidden = false; };
      link.addEventListener("load", loaded, { once: true });
      link.addEventListener("error", loaded, { once: true });
    }
    mini.hidden = loading > 0;
    box.attachShadow({ mode: "open" }).append(...styles, mini);
    return box;
  }

  // Cards are plain links (#S-NN); buttons and not-yet-written screens need a hand. On the flow page,
  // an entry page's button shows its screens there.
  function onFlowClick(event) {
    const moreButton = event.target.closest(".fm-more-btn");
    if (moreButton) {
      const open = more && more.button === moreButton;
      closeMore();
      if (!open) openMore(moreButton);
      return;
    }
    if (event.target.closest(".fm-flow-all")) { scopeFlow(null); return; }
    if (event.target.closest(".fm-flow-lines")) { showLines(!flowLines); return; }
    const entryButton = event.target.closest(".fm-entry");
    if (entryButton && flowPage) { scopeFlow(Number(entryButton.getAttribute("data-entry"))); return; }
    if (entryButton) {
      entryIndex = Number(entryButton.getAttribute("data-entry"));
      featureIndex = 0;
      const first = firstScreenOf(entries[entryIndex]);
      if (first && current && first === current.id) pickFeature(first);
      buildFlows();
      if (first && (!current || first !== current.id)) go(first);
      return;
    }
    const featureButton = event.target.closest(".fm-feature");
    if (featureButton) {
      featureIndex = Number(featureButton.getAttribute("data-feature"));
      buildFlows();
      const feature = entries[entryIndex].features[featureIndex];
      if (current && featureHas(feature, current.id)) return;
      const first = feature.screens.find((sid) => screens.has(sid));
      if (first) go(first);
      return;
    }
    const missing = event.target.closest(".fm-card.is-missing");
    if (missing) {
      event.preventDefault();
      if (current) toast([`${missing.getAttribute("data-screen")} · ${T.missing}`]);
    }
  }

  // ---------- texts: a sentence a line, asides faint ----------

  // A text the spec writes as sentences (a screen's purpose and pre, a part's rules, default,
  // data and process, an outcome's text, and want and unsure) shows a sentence a line: each in a
  // .fm-line, the white space between them kept in them, so the text reads back whole from the
  // element's textContent. A box of them (.fm-split) with two lines or more is a list
  // (.fm-lines), which fermata.css draws with a dot before each line; with one, a plain text. An
  // aside in round brackets is .fm-aside, and in want and unsure a sentence that says what the app
  // does today (지금은…) is .is-now: both faint. Names, `when`, messages and memos stay whole.

  // Brackets and quotes, by the character that opens them; a straight quote opens and closes.
  const PAIRS = { "(": ")", "[": "]", "{": "}", "（": "）", "“": "”", "‘": "’", "「": "」", "『": "』", "《": "》", "〈": "〉", "【": "】" };
  const CLOSERS = new Set(Object.values(PAIRS));
  // Words a full stop follows without ending a sentence ("Dr. Kim", "approx. 5"), lower case.
  const ABBREVIATIONS = new Set(["approx", "ca", "cf", "dr", "ex", "fig", "jr", "mr", "mrs", "ms", "no", "nos", "p", "pp", "prof", "sr", "st", "vol", "vs"]);
  // A sentence that says what the app does today, in a want or unsure.
  const TODAY = /^(?:지금은|Today\b|Currently\b|目前|现在)/;

  // A straight quote opens after white space, a bracket or the text's start, before a character;
  // it closes after a character, before what isn't a Latin letter or digit ('검색'이다 closes,
  // plan's doesn't).
  const opensQuote = (text, i) => (i === 0 || /[\s([{“‘「『《〈【:]/.test(text[i - 1])) && /\S/.test(text[i + 1] || "");
  const closesQuote = (text, i) => /\S/.test(text[i - 1] || "") && !/[A-Za-z0-9]/.test(text[i + 1] || "");

  // The brackets and quotes in a text that close, as [open, close] indexes. One that never closes
  // is none: "1) 첫째" or "(저장 단추 없음" leaves the rest of the text as it is.
  function pairsIn(text) {
    const pairs = [];
    const open = []; // [the character that closes it, its index]
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"' || c === "'") {
        const top = open[open.length - 1];
        if (top && top[0] === c && closesQuote(text, i)) { open.pop(); pairs.push([top[1], i]); }
        else if (opensQuote(text, i)) open.push([c, i]);
      } else if (PAIRS[c]) {
        open.push([PAIRS[c], i]);
      } else if (CLOSERS.has(c)) {
        let at = open.length - 1;
        while (at >= 0 && open[at][0] !== c) at--;
        if (at >= 0) { pairs.push([open[at][1], i]); open.length = at; }
      }
    }
    return pairs;
  }

  // Whether the full stop at text[at] ends a sentence: not after a number on its own ("1."), a
  // Latin letter on its own ("A."), a short abbreviation with stops inside ("e.g.", "i.e.") or one
  // of ABBREVIATIONS. What comes next isn't a lower-case letter: the caller sees to that.
  function stopEnds(text, at) {
    const word = text.slice(0, at).split(/\s/).pop().replace(/^[([{“‘「『《〈【"']+/, "");
    if (/^\d+$/.test(word) || /^[A-Za-z]$/.test(word)) return false;
    if (/^(?:[A-Za-z]{1,2}\.)+[A-Za-z]{1,2}$/.test(word)) return false;
    return !ABBREVIATIONS.has(word.toLowerCase());
  }

  // A text's sentences, as [start, end] indexes without the white space around them: one ends
  // after . ! or ? followed by white space and more text, or after 。 ！ or ？ followed by more
  // text (with or without white space), never in brackets or quotes (pairs), inside a number
  // (1.5) or an address (example.com), before a lower-case Latin letter, or at an ellipsis ("...").
  // A text with no end in it is one sentence.
  function sentencesIn(text, pairs) {
    const inside = (i) => pairs.some(([a, b]) => a < i && i < b);
    const ranges = [];
    let start = text.search(/\S/);
    if (start < 0) return ranges;
    for (const m of text.matchAll(/(?:[.!?]+(?=\s+(\S))|[。！？]+(?=\s*(\S)))/g)) {
      const end = m.index + m[0].length;
      const next = m[1] || m[2];
      if (m.index < start || inside(m.index) || /\.\./.test(m[0]) || /[a-z]/.test(next)) continue;
      if (m[0][0] === "." && !stopEnds(text, m.index)) continue;
      ranges.push([start, end]);
      start = text.slice(end).search(/\S/) + end;
    }
    ranges.push([start, text.trimEnd().length]);
    return ranges;
  }

  // An aside: round brackets that hold something, not glued to a short word's end ("item(s)").
  const isAside = (text, a, b) => (text[a] === "(" || text[a] === "（") && b > a + 1
    && !(/[A-Za-z0-9]/.test(text[a - 1] || "") && b - a - 1 <= 3);

  // A text as the lines that show it a sentence a line (see above), each with the white space
  // after it (the first with any before it too): an editable text keeps white space (pre-wrap),
  // and white space between two lines would make a line of its own. With today, a sentence that
  // starts with TODAY is .is-now.
  function linesOf(value, today) {
    const text = String(value);
    const pairs = pairsIn(text);
    const asides = pairs.filter(([a, b]) => isAside(text, a, b) && !pairs.some(([c, d]) => c < a && b < d));
    const ranges = sentencesIn(text, pairs);
    if (!ranges.length) return [text];
    return ranges.map(([start, end], i) => {
      const kids = [];
      let from = i ? start : 0;
      for (const [a, b] of asides) {
        if (a < start || b >= end) continue;
        kids.push(text.slice(from, a), h("span", { class: "fm-aside", text: text.slice(a, b + 1) }));
        from = b + 1;
      }
      kids.push(...stopApart(text, from, i + 1 < ranges.length ? ranges[i + 1][0] : text.length));
      const now = today && TODAY.test(text.slice(start, end));
      return h("span", { class: now ? "fm-line is-now" : "fm-line" }, kids);
    });
  }

  // The rest of a line, text[from, to), with the full stop (. or 。) that ends it in a span of its
  // own (.fm-stop), which fermata.css hides on screen, so the lines read as a list's; the text
  // reads back whole. Not a stop after another or a space ("..."), nor one that ends an
  // abbreviation ("e.g.", "etc."), a number on its own ("Step 1.") or a letter ("A."), which the
  // text needs.
  function stopApart(text, from, to) {
    const rest = text.slice(from, to);
    const stop = /([.。])(\s*)$/.exec(rest);
    const at = stop ? from + stop.index : 0;
    if (!stop || !at || /[.。\s]/.test(text[at - 1])) return [rest];
    if (stop[1] === "." && (!stopEnds(text, at) || /(?:^|\s)etc$/i.test(text.slice(0, at)))) return [rest];
    return [rest.slice(0, stop.index), h("span", { class: "fm-stop", text: stop[1] }), stop[2]];
  }

  // A box of lines: a list with two or more of them. Returns the box.
  function markLines(box) {
    if (box) box.classList.toggle("fm-lines", box.querySelectorAll(".fm-line").length > 1);
    return box;
  }

  // ---------- what a version changed, in the description ----------

  // What a text said in the version before, after it, in an element of its own: the tooltip of a
  // text the user can change is its note's (drawEdit).
  const wasText = (...said) => h("span", { class: "fm-ver-was" }, h("span", { class: "fm-k", text: T.verWas }), " ", said);

  // A line the version took out, a sentence a line as the others (linesOf) but no text to change, so
  // the lines left keep the numbers their notes go by.
  const goneLines = (text) => linesOf(text).map((line) => h("div", { class: "fm-line is-ver-del" }, line.childNodes ? Array.from(line.childNodes) : line));

  // The lines of a field, an element each: as they are, or, with rows (lineDiff), what the version
  // did to each, those it took out among them. at: where a note on line i (from 1) goes, or null.
  const fieldLines = (value, rows, at) => (rows || rowsIn(value).map((line, i) => ({ i }))).flatMap(({ i, ver, was }) => {
    if (ver === "del") return goneLines(was);
    const line = rowsIn(value)[i];
    const el = textField("div", ver ? { class: `is-ver-${ver}` } : null, line, textOf(line) !== null && at && at(i + 1), true);
    if (ver === "mod") el.append(wasText(flat(was)));
    return el;
  });

  // What the version took out, a part or a screen, shows its first line and what it does alone: the
  // rest of its description (kids) is behind a line that shows it there and puts it away again
  // (showGone), and stays shown for as long as the page is open. Printed, all of it (fermata.css).
  // Nothing when there is no more to it.
  const goneKey = (id, n) => (n == null ? id : `${id} ${n}`);
  const goneClass = (key) => (goneOpen.has(key) ? " is-unfolded" : "");
  function goneRest(key, ...kids) {
    const rest = kids.filter(Boolean);
    const open = goneOpen.has(key);
    return rest.length > 0 && [
      h("button", { type: "button", class: "fm-del-more", "data-gone": key, "aria-expanded": String(open), text: open ? T.delLess : T.delMore }),
      h("div", { class: "fm-del-rest" }, rest),
    ];
  }

  // On a first line, after the name: what the version did, and beside it, as the number's color
  // says only that then, that a change is planned or still to be built. One confirmed and not built
  // that says no more than so (`true`) is said here always.
  const headTags = (part, ver) => (ver && ver.ver === "del" ? [verTag("del")] : [
    ver && verTag(ver.ver),
    ver && wantOn(part) && h("span", { class: "fm-tag is-want", text: T.want }),
    (part.unbuilt === true || (ver && unbuiltOn(part))) && h("span", { class: "fm-tag is-unbuilt", text: T.unbuilt }),
  ]);

  // ---------- description table ----------

  // The screen's own block, as a part's (itemRow), then the table: a part a block, and in its place
  // each part the version took out (goneRow). A screen with no items yet (a skeleton) has no table:
  // a head over no rows says nothing.
  function renderSpec(id, def) {
    const items = def.items || {};
    const keys = sortedKeys(items);
    const diff = diffOf(id);
    const own = diff && diff.own;
    const taken = isDeletedScreen(id); // the version took it out: as it was, struck through
    // With versions.js the line at the top says which version this is, so only the date here.
    const meta = [!versionsData && def.version != null && `v${def.version}`, def.updated].filter(Boolean).join(" · ");
    const none = deviceOf(def) === "none";
    // Where a note on the screen goes (null in look mode): its name, its purpose, a line of its
    // pre, its outcomes' texts, the answers to its questions and its outcomes'.
    if (NOTES_ON) readMarks();
    const at = taken ? null : (more) => notePlace(id, null, more);
    const rough = taken ? new Set() : roughParts(def);
    // Its id: dashed while its own block isn't whole (roughHead); a "?" or "!" while a question of
    // its own, or of one of its outcomes, has no answer (screenMark).
    const idClass = ["fm-id", !taken && roughHead(def) && "is-rough", ...markClasses(screenMark(id))].filter(Boolean).join(" ");
    const goneAfter = (n) => ((diff && diff.gone) || []).filter((part) => part.after === n).map((part) => goneRow(id, part, none));
    const rows = goneAfter(null).concat(keys.flatMap((n) => [itemRow(id, n, items[n] || {}, none, rough.has(n), verOf(diff, n)), ...goneAfter(n)]));

    return h("section", { class: "fm-spec" },
      // Under the device, what folds it (fermata.css shows it there alone).
      !LOOK && !none && h("button", { type: "button", class: "fm-island-grip", "aria-label": T.fold }),
      !LOOK && !taken && unsureBar(id, def),
      h("div", { class: taken ? `fm-own is-ver-del${goneClass(goneKey(id))}` : "fm-own" },
        h("header", { class: "fm-head" },
          h("span", Object.assign({ class: idClass, text: id }, canNote(id) && opensTalk(id, def.name, true))),
          h("span", { class: "fm-head-text" },
            textField("h1", null, def.name || id, textOf(def.name) !== null && at && at({ field: "name" })),
            headTags(def, diff && diff.ver ? diff : null),
            own && own.name && flat(own.was.name) && wasText(flat(own.was.name)),
            // On screen, whether the app has it today goes before the version, on this line
            // (fermata.css); printed, it stays under the fields (origin).
            h("span", { class: "fm-head-meta" }, headOrigin(def, Boolean(meta)), meta && h("span", { class: "fm-ver", text: meta })))),
        screenDesc(id, def, none, at, own)),
      rows.length > 0 && h("div", { class: taken ? "fm-table is-ver-del" : "fm-table" }, rows));
  }

  // First in the spec, the questions (`unsure`) of the screen by place: its id, when it has one of
  // its own or on an outcome of its own, then the numbers of the parts with one on themselves or an
  // outcome, each a button that brings its question into view (showQuestion), with a "?" or "!"
  // while one there has no answer, as on the number itself. Nothing on a screen with none.
  function unsureBar(id, def) {
    const items = def.items || {};
    const asks = (owner) => [owner, ...outcomesOf(owner)].some((o) => questionsOf(o.unsure).length > 0);
    const button = (props, text, name, kind, mark) => h("button", Object.assign({
      type: "button", class: ["fm-unsure-go", kind, ...markClasses(mark)].filter(Boolean).join(" "), "aria-label": [text, name].filter(Boolean).join(" "), text,
    }, props));
    const list = [
      asks(def) && button({ "data-unsure-screen": "1" }, id, def.name, "is-screen", screenMark(id)),
      ...sortedKeys(items).filter((n) => asks(items[n] || {})).map((n) => button({ "data-unsure-part": n }, n, items[n].name, null, partMark(id, n))),
    ].filter(Boolean);
    return list.length > 0 && h("div", { class: "fm-unsure-bar" }, h("span", { class: "fm-tag is-unsure", text: T.unsure }), list);
  }

  // Under the screen's first line, as under a part's: its fields, a sentence a line (what it does,
  // its `purpose`; what must be true for it to show or work, `pre`, whose lines take notes as the
  // table's do; and where it is entered from: a line per screen, then the menus on one line);
  // whether the app has it today; its planned change, and what is still to be built of it; its own
  // outcomes by case (byCase), each with how to test it last; and its questions. at: the screen's
  // places, giving null where no note goes, or null for a screen the version took out, whose plans
  // and questions went with it, and of which only what it does, and what is still to be built, show
  // at first (goneRest). own: what the version changed of it (ownDiff), or null.
  function screenDesc(id, def, none, at, own) {
    const changed = own ? own.fields : {};
    const purpose = changed.purpose
      ? markLines(h("dd", { class: "fm-purpose fm-split" }, fieldLines(def.purpose, changed.purpose, () => at({ field: "purpose" }))))
      : def.purpose && markLines(textField("dd", { class: "fm-purpose fm-split" }, def.purpose, textOf(def.purpose) !== null && at && at({ field: "purpose" }), true));
    const pre = fieldLines(def.pre, changed.pre, at && ((line) => at({ field: "pre", line })));
    const { ways, menus } = enteredFrom(id, at ? screens : prior.screens);
    const entered = ways.length > 0 || menus.length > 0;
    const facts = (...fields) => fields.some(Boolean) && h("dl", { class: "fm-fields fm-facts" }, fields);
    const what = purpose && [h("dt", { text: T.what }), purpose];
    const more = [
      pre.length > 0 && [h("dt", { text: T.pre }), markLines(h("dd", { class: "fm-split" }, pre))],
      entered && [
        h("dt", { text: T.entered }),
        // On screen, past the first WAYS, a line that says how many more and shows them where
        // they are (fermata.css); printed, all of them.
        h("dd", { class: waysOpen.has(id) ? "fm-ways is-open" : "fm-ways" },
          ways.map((way, i) => wayIn(way, i >= WAYS)),
          ways.length > WAYS && h("button", { type: "button", class: "fm-more", "aria-expanded": String(waysOpen.has(id)), text: T.more(ways.length - WAYS) }),
          menus.length > 0 && h("div", { class: "fm-menus" }, menus.map(menuIn))),
      ],
    ];
    const [want, unbuilt, unsure] = notes({
      want: at && def.want, unbuilt: (at ? listOf(def.unbuilt) : []).concat(leftOver(id)), unsure: at && def.unsure,
    }, at);
    const outcomes = outcomeList(def, own && own.outcomes, none, at);
    if (!at) return h("div", { class: "fm-desc" }, facts(what), origin(def), unbuilt, goneRest(goneKey(id), facts(...more), outcomes));
    return h("div", { class: "fm-desc" },
      facts(what, ...more),
      origin(def),
      want,
      unbuilt,
      outcomes,
      unsure);
  }

  // What is still to be built of a screen by versions.js's current.unbuilt, [{ screen, text }]: for
  // one taken out of the spec, which has nowhere to say so, that the app has yet.
  const leftOvers = () => (versionsData && atLatest() && Array.isArray(versionsData.current.unbuilt) ? versionsData.current.unbuilt : [])
    .filter((x) => x && typeof x.screen === "string" && textOf(x.text) !== null);
  const leftOver = (id) => leftOvers().filter((x) => x.screen === id).map((x) => String(x.text));

  // A part's name, as menus are told apart by it: null without one.
  function partName(def, n) {
    const item = ((def && def.items) || {})[n];
    return item && typeof item.name === "string" && item.name.trim() !== "" ? item.name.trim() : null;
  }

  // The other screens with parts that move to a screen, back moves left out, each with those parts:
  // each screen and part once, in the order the screens were loaded and their parts are numbered
  // (ways). A part of one name that moves there from MENU_SCREENS screens or more is a menu: its
  // name and those screens, each with its parts of that name, in the same order (menus), in the
  // order the menus were met; the ways keep the other parts, and a screen left with none goes.
  // A unit with no screen moves nowhere, and nothing moves to one. among: the screens, by id.
  function enteredFrom(id, among) {
    const all = [];
    const named = new Map(); // a part's name → the ways in with parts of that name
    for (const [sid, def] of among) {
      if (sid === id) continue;
      const parts = Array.from(new Set(movesOf(def).filter((move) => move.go === id).map((move) => move.n)));
      if (!parts.length) continue;
      all.push({ sid, def, parts });
      for (const n of parts) {
        const name = partName(def, n);
        if (name === null) continue;
        if (!named.has(name)) named.set(name, []);
        const on = named.get(name);
        const last = on[on.length - 1];
        if (last && last.sid === sid) last.parts.push(n);
        else on.push({ sid, def, parts: [n] });
      }
    }
    const menus = Array.from(named, ([name, on]) => ({ name, on })).filter((menu) => menu.on.length >= MENU_SCREENS);
    const shared = new Set(menus.map((menu) => menu.name));
    const ways = all
      .map((way) => ({ ...way, parts: way.parts.filter((n) => !shared.has(partName(way.def, n))) }))
      .filter((way) => way.parts.length > 0);
    return { ways, menus };
  }

  // One screen's ways in, on a line: its id, a link to it, its name, then each part's number and
  // name. One past the first WAYS (more) waits on screen behind the line that shows them.
  const WAYS = 5;
  function wayIn({ sid, def, parts }, more) {
    const items = def.items || {};
    return h("div", { class: more ? "fm-way is-more" : "fm-way" },
      h("a", { class: "fm-way-id", href: hashFor(sid), text: sid }),
      def.name ? ` ${def.name}` : "",
      parts.map((n) => [h("span", { class: "fm-cue-n", text: n }), items[n] && items[n].name ? ` ${items[n].name}` : ""]));
  }

  // A menu many screens share: its parts' numbers, its name and how many screens. Which screens is
  // in its tooltip, a line each: the id and name, and the part's number there when the numbers
  // differ. Printed, where nothing has a tooltip, their ids show under it (fermata.css), each a
  // link to the screen, by number when the numbers differ.
  function menuIn({ name, on }) {
    const numbers = Array.from(new Set(on.flatMap((way) => way.parts))).sort(byNumber);
    const differ = numbers.length > 1;
    const tip = on.map(({ sid, def, parts }) => `${sid}${def.name ? ` ${def.name}` : ""}${differ ? ` · ${parts.join(", ")}` : ""}`);
    const ids = (list) => list.flatMap(({ sid }, i) => [i ? ", " : "", h("a", { class: "fm-way-id", href: hashFor(sid), text: sid })]);
    return h("span", { class: "fm-menu", title: tip.join("\n") },
      numbers.map((n) => h("span", { class: "fm-cue-n", text: n })),
      ` ${name} · ${T.screens(on.length)}`,
      h("span", { class: "fm-menu-ids" }, differ
        ? numbers.map((n) => h("span", { class: "fm-menu-by" }, h("span", { class: "fm-cue-n", text: n }), " ", ids(on.filter((way) => way.parts.includes(n)))))
        : ids(on)));
  }

  // A screen the app has today (one with `source`): whether it was checked in the running app or
  // read from the code only, with its files in the line's tooltip. Once a spec has such screens,
  // the others are new (a unit with no screen: new, not a new screen), in the page's color.
  function origin(def) {
    const sources = listOf(def.source);
    if (!sources.length) {
      const label = deviceOf(def) === "none" ? T.added : T.fresh;
      return isNew(def) && h("div", { class: "fm-origin" }, h("span", { class: "fm-seen is-want", text: label }));
    }
    return h("div", { class: "fm-origin", title: placesOf(sources) },
      h("span", { class: "fm-seen", text: def.seen ? `${T.checked} · ${def.seen}` : T.codeOnly }));
  }

  // The same words in the head, before the version (more: a version or a date follows), with the
  // same tooltip; fermata.css shows them there on screen only. null for neither.
  function headOrigin(def, more) {
    const sources = listOf(def.source);
    if (!sources.length && !isNew(def)) return null;
    const words = !sources.length ? h("span", { class: "fm-head-seen is-want", text: deviceOf(def) === "none" ? T.added : T.fresh })
      : h("span", { class: "fm-head-seen", text: def.seen ? `${T.checked} · ${def.seen}` : T.codeOnly });
    if (sources.length) words.title = placesOf(sources);
    return [words, more && h("span", { class: "fm-head-dot", text: " · " })];
  }

  // Where the code says it (`source`, or `from`: one or more "path:line"), a line each, for a
  // tooltip: the page shows it only on pointing at that line or part. null with none.
  const placesOf = (from) => listOf(from).join("\n") || null;

  // A move: an arrow and the screen's id, then its name once that screen is written.
  function goTo(go) {
    const sid = String(go);
    const def = defOf(sid);
    return h("span", { class: "fm-go" },
      h("span", { class: "fm-go-id", text: `→ ${sid}` }),
      def && def.name ? ` ${def.name}` : "");
  }

  // A planned change (`want`), what is confirmed and still to be built (`unbuilt`, but `true`: a tag
  // says it) and questions still open (`unsure`): a box each, its tag on the first line and each
  // text under it a sentence a line, what the app does today faint (linesOf); the code places in
  // brackets in a text in its tooltip, not in its lines (placesIn). Under each question, its
  // choices and a line to answer it in (answerBox); at: where a note on the part goes, or null.
  function notes(part, at) {
    const box = (kind, label, list, draw) => list.length > 0 && markLines(h("div", { class: `fm-note is-${kind} fm-split` },
      h("span", { class: `fm-tag is-${kind}`, text: label }),
      list.map(draw)));
    const said = (text) => {
      const { shown, places } = placesIn(text);
      return h("div", { class: "fm-note-text", title: places.length ? places.join("\n") : null }, linesOf(shown, true));
    };
    return [
      box("want", T.want, listOf(part.want), said),
      box("unbuilt", T.unbuilt, listOf(part.unbuilt), said),
      box("unsure", T.unsure, questionsOf(part.unsure), (q) => [said(q.text), answerBox(q, at)]),
    ];
  }

  // Where an answer to a question goes, or null where none can (notePlace): at most NOTE_CHARS
  // characters of question, as serve.mjs takes them.
  const questionPlace = (at, text) => (at && Array.from(text).length <= NOTE_CHARS ? at({ question: text }) : null);

  // Under a question: its choices, a button each, in a group the question names, and a line to
  // write an answer in, with the answer given drawn on them (drawAnswer). With no place for an
  // answer (look mode), the choices only, which can't be pressed.
  function answerBox(q, at) {
    const place = questionPlace(at, q.text);
    const label = placesIn(q.text).shown;
    const choices = q.choices.map((choice) => h("button", { type: "button", class: "fm-choice", disabled: !place, text: choice }));
    if (!place) return choices.length > 0 && h("div", { class: "fm-choices", role: "group", "aria-label": label }, choices);
    const reply = h("span", { class: "fm-edit fm-reply", role: "textbox", "aria-label": T.reply, "aria-placeholder": T.reply });
    const group = h("div", { class: "fm-choices", role: "group", "aria-label": label }, choices, reply);
    for (const el of [group, reply, ...choices]) places.set(el, place);
    drawAnswer(group);
    return group;
  }

  // A code place, "path:line": a path of letters, digits and _ . @ ~ + -, in parts between / or \.
  const PLACE = String.raw`[\p{L}\p{N}_.@~+\-]+(?:[\/\\][\p{L}\p{N}_.@~+\-]+)*:\d+`;
  // Brackets that hold code places only, commas between, with the spaces before them.
  const BRACKETED = new RegExp(String.raw`\s*\(\s*(${PLACE}(?:\s*,\s*${PLACE})*)\s*\)`, "gu");
  // The code places a `want`, `unbuilt` or `unsure` text gives in brackets, as SKILL.md has the agent
  // say what the app does today ("지금은 5개까지다 (src/cart.js:12)"): taken out of the text shown, with the
  // space before them, for the tooltip. A place's path has a letter, and a / \ or . (so "(10:30)"
  // or "(1.5:1)" isn't one); brackets that hold anything else stay. A text that would be left with
  // nothing stays whole. Only these texts: the ones a note changes (names, purpose, lines, an
  // outcome's when, text and message, pre, process) stay as the spec writes them.
  function placesIn(text) {
    const places = [];
    const shown = String(text).replace(BRACKETED, (whole, group) => {
      const list = group.split(/\s*,\s*/);
      const real = list.every((place) => {
        const path = place.slice(0, place.lastIndexOf(":"));
        return /\p{L}/u.test(path) && /[./\\]/.test(path);
      });
      if (!real) return whole;
      places.push(...list);
      return "";
    }).trim();
    return places.length && shown ? { shown, places } : { shown: text, places: [] };
  }

  // What a part's number in the table, or the screen's id in its head, is to the keyboard and to
  // screen readers: a button, in the order of Tab, named as the talk box it opens (its number or
  // id, and its name); Enter and Space press it (listenForPicks). A number of a screen that takes
  // no notes (talks: false) only picks its part. Not in look mode, where nothing in the spec is
  // pressed.
  const opensTalk = (label, name, talks) => !LOOK && Object.assign({ tabindex: "0", role: "button" }, talks && { "aria-haspopup": "dialog" },
    { "aria-label": [label, name].filter(Boolean).join(" ") });

  // A part as a block of the table: on its first line its number, name and kind; under them, as
  // wide as the table, what describes it. rough: its row isn't whole yet (roughParts). ver: what the
  // version did to it (verOf), or null.
  function itemRow(id, n, item, none, rough, ver) {
    // Where a note on the part goes (null in look mode): its name, a line of its fields, an
    // outcome's text, the answers to its questions and its outcomes'. None on a screen taken out.
    const at = ver === TAKEN_OUT ? null : (more) => notePlace(id, n, more);
    // Its number in the color of what the version did to it, of a `want` on it or on an outcome, or
    // of an `unbuilt` (colorOf), as its badge; its row not whole yet (rough), an open dashed circle;
    // a question not answered yet, a "?" or "!" on it (partMark), as on its badge.
    const numClass = ["fm-num", colorOf(item, ver), rough && "is-rough", ...markClasses(partMark(id, n))].filter(Boolean).join(" ");
    const gone = ver === TAKEN_OUT ? goneKey(id, n) : null;
    return h("div", { class: ver && ver !== ADDED ? `fm-row is-ver-${ver.ver}${goneClass(gone)}` : "fm-row", "data-row": n },
      h("div", { class: "fm-row-head" },
        h("span", Object.assign({ class: numClass, text: n }, opensTalk(n, item.name, canNote(id)))),
        itemHead(item, at, ver)),
      itemDesc(item, none, at, ver, gone));
  }

  // A part the version took out, where it was, struck through: nothing on it to press or change, and
  // neither its number nor its row by what the page finds a part by (rowOf), for a part that moved
  // up may have that number now.
  const goneRow = (id, { n, item }, none) => drawnOf(item, null, h("div", { class: `fm-row fm-row-del${goneClass(goneKey(id, n))}` },
    h("div", { class: "fm-row-head" }, h("span", { class: "fm-del-num", text: n }), itemHead(item, null, TAKEN_OUT)),
    itemDesc(item, none, null, TAKEN_OUT, goneKey(id, n))));

  // A part's name and kind, what the version did to it, and what it was called before. Where the
  // code sets its fields (`from`): in its tooltip. In a screen the version added, the screen's head
  // alone says so.
  function itemHead(item, at, ver) {
    const kindOf = (kind) => T.kind[kind] || kind;
    const was = ver && ver.was ? [ver.name && flat(ver.was.name), ver.kind && kindOf(ver.was.kind)].filter(Boolean).join(" · ") : "";
    return h("span", { class: "fm-item", title: placesOf(item.from) },
      textField("strong", null, item.name || "", textOf(item.name) !== null && at && at({ field: "name" })),
      item.kind && h("span", { class: "fm-kind", text: kindOf(item.kind) }),
      headTags(item, ver).slice(ver === ADDED ? 1 : 0),
      was && wasText(was));
  }

  // Under a part's first line: its fields, its planned change and what is still to be built of it,
  // its outcomes, its questions, then an example last. With none of them, nothing (fermata.css).
  // at: null for a part the version took out, whose plans and questions went with it, and of which
  // only what it does shows at first (goneRest, by gone, its goneKey).
  function itemDesc(item, none, at, ver, gone) {
    const changed = (ver && ver.fields) || {};
    // Fields a name and its lines each, in a list of them (a dl).
    const fieldsOf = (keys, className) => {
      const dl = h("dl", { class: className });
      for (const key of keys) {
        const lines = fieldLines(item[key], changed[key], at && ((line) => at({ field: key, line })));
        if (lines.length) dl.append(h("dt", { text: T[key === "desc" ? "what" : key] }), markLines(h("dd", { class: "fm-split" }, lines)));
      }
      return dl.childElementCount > 0 && dl;
    };
    const [want, unbuilt, unsure] = notes(at ? item : {}, at);
    const outcomes = outcomeList(item, ver && ver.outcomes, none, at);
    const example = fieldsOf(["example"], "fm-fields fm-example");
    if (gone) return h("div", { class: "fm-desc" }, fieldsOf(["desc"], "fm-fields"), goneRest(gone, fieldsOf(LINES.filter((key) => key !== "desc"), "fm-fields"), outcomes, example));
    return h("div", { class: "fm-desc" },
      fieldsOf(LINES, "fm-fields"),
      want,
      unbuilt,
      outcomes,
      unsure,
      example);
  }

  // An outcome on a top line and under it: on top, its type's tag and, beside it, `when`, and what
  // happens when that is a sentence, as it shows (a note's included), a space after `when`, the
  // lines going on from where `when` starts; under them, set in, what happens when it is two
  // sentences or more, a sentence a line, the "message" (where it shows), the next screen and its
  // name, any planned change or open question, and last how to test it. An outcome that only
  // moves (a `go`, no text or message) keeps the move on the top line. Where the code says it is in
  // its tooltip. An outcome of no type in particular (other) has no tag. On a unit with no screen
  // (none) a message has no where: nothing toasts there. Its when, text and message take notes
  // when it has an id to point them at (at, the part's places: null in look mode), and so do its
  // questions; a text changed to more sentences or fewer moves (textMoves). ver: what the version
  // did to it (outcomeDiff), said after what is on the top line, so that every outcome's words start
  // alike, with what it said before under what changed. at null: it was taken out, and its plans
  // and questions with it.
  const isNamed = (o) => typeof o.id === "string" && o.id !== "" && o.id.length <= 200;
  // A part's outcomes in the order of the cases a functional spec lists (success, failure, cancel,
  // network error, exception), then the rest as written. Only the order shown: ids, setup and
  // what an outcome does stay as they are.
  const CASES = ["success", "failure", "back", "error", "exception"];
  const caseRank = (o) => { const i = CASES.indexOf(o && o.type); return i < 0 ? CASES.length : i; };
  const byCase = (list) => list.map((o, i) => ({ o, i })).sort((a, b) => caseRank(a.o) - caseRank(b.o) || a.i - b.i).map(({ o }) => o);

  // What a part taken out (its row) or an outcome (its line, o) is drawn from, for the states it is
  // in (markStates): the part or the screen it is of (owner).
  const drawn = new WeakMap();
  const drawnOf = (owner, o, el) => { drawn.set(el, { owner, o }); return el; };

  // The outcomes of a part, or of a screen's own (owner), as a list, those the version took out of
  // it each after the others of its case; changed: outcomeDiff's, or null.
  function outcomeList(owner, changed, none, at) {
    const gone = changed ? changed.gone : [];
    const lines = byCase(outcomesOf(owner).concat(gone)).map((o) => drawnOf(owner, o, gone.includes(o) ? outcomeLine(o, none, null, { ver: "del" })
      : outcomeLine(o, none, at, changed && changed.of.get(o))));
    return lines.length > 0 && h("ul", { class: "fm-ocs" }, lines);
  }

  // What an outcome said before, of what changed of it among these keys.
  function wasOutcome({ was: o, keys }, among) {
    const said = {
      type: T.type[o.type || "other"] || o.type, when: flat(o.when), text: flat(o.text),
      message: flat(o.message) && `“${flat(o.message)}”`,
      show: flat(o.message) && (o.show != null ? h("span", { class: "fm-ref", text: o.show }) : T.toast),
      go: o.go && goTo(o.go), how: flat(o.how),
    };
    const parts = among.filter((key) => keys.includes(key) && said[key]).flatMap((key, i) => [i ? " " : "", said[key]]);
    return parts.length > 0 && wasText(parts);
  }

  function outcomeLine(o, none, at, ver) {
    const type = o.type || "other";
    const hasMessage = o.message != null && o.message !== "";
    const named = isNamed(o);
    const spot = (key) => (at && named && textOf(o[key]) !== null && at({ outcome: o.id, field: key })) || null;
    const was = (...keys) => ver && ver.was && wasOutcome(ver, keys);
    const when = spot("when");
    const onlyGo = Boolean(o.go) && !o.text && !hasMessage;
    const tag = type !== "other" && h("span", { class: `fm-tag is-${type}`, text: T.type[type] || type });
    const whenText = o.when != null && o.when !== "" && (when ? editable("span", { class: "fm-when" }, textOf(o.when), when) : h("span", { class: "fm-when", text: o.when }));
    const text = o.text ? editable("span", { class: "fm-text fm-split" }, o.text, spot("text"), true) : null;
    const textEl = text && (text.nodeType === 11 ? text.firstElementChild : text); // with a note, its undo after it
    const inline = Boolean(text) && Boolean(tag || whenText) && textEl.querySelectorAll(".fm-line").length <= 1;
    const tags = [ver && verTag(ver.ver), at && o.unbuilt === true && h("span", { class: "fm-tag is-unbuilt", text: T.unbuilt })];
    const say = [whenText, inline && whenText && " ", inline && text, onlyGo && goTo(o.go), ...tags].filter(Boolean);
    const top = [tag, say.length > 0 && h("span", { class: "fm-oc-say" }, say)].filter(Boolean);
    const under = [
      !inline && text,
      was("type", "when", "text"),
      hasMessage && h("div", { class: "fm-said" },
        editable("q", { class: "fm-msg" }, o.message, spot("message")),
        o.show != null ? h("span", { class: "fm-ref", text: o.show }) : !none && h("span", { class: "fm-where", text: T.toast })),
      was("message", "show"),
      !onlyGo && o.go && goTo(o.go),
      was("go"),
      at && notes(o, named ? (more) => at(Object.assign({ outcome: o.id }, more)) : null),
      o.how && h("span", { class: "fm-how" }, h("span", { class: "fm-k", text: T.how }), o.how),
      was("how"),
    ].flat().filter(Boolean);
    return h("li", { class: ver ? `fm-oc is-ver-${ver.ver}` : "fm-oc", title: placesOf(o.from) },
      top.length > 0 && h("div", { class: "fm-oc-top" }, top),
      under.length > 0 && h("div", { class: top.length ? "fm-oc-under" : "fm-oc-under is-alone" }, under));
  }

  // ---------- page ----------

  function render(id, wantedState) {
    const def = defOf(id);
    if (!def) return;
    const opening = !current; // the first screen this page shows
    const sameScreen = Boolean(current) && current.id === id && current.version === atVersion;
    const state = stateOf(def, wantedState);
    if (editing) finishEdit(false); // a text being changed keeps what was typed
    if (current) current.stop();
    // Another screen, or one that takes no notes: the talk box closes; on one that doesn't, no
    // number is being added either.
    if (island && (island.place.screen !== id || !canNote(id))) closeIsland(true);
    if (adding && !canNote(id)) setAdding(false);

    const device = deviceOf(def);
    if (device === "none") { renderSpecOnly(id, def, opening, sameScreen); return; }
    const root = h("div", { class: "fm-screen" });
    root.innerHTML = def.html || "";
    hideOthers(def, root, state);
    const taken = isDeletedScreen(id); // the version took it out: as it was, faint (fermata.css)
    const colors = partColors(id, def);
    // The boxes around parts the version added or changed, or with a `want` or an `unbuilt` of
    // their own, sit in the badges' layer, not on the parts: a change inside root would make the
    // MutationObserver place the badges again, and the layer hides with the badges (a walk, App).
    // First in it, so the badges cover them.
    const outlines = Array.from(colors.values()).some((color) => color.box) ? h("div", { class: "fm-outlines" }) : null;
    const layer = h("div", { class: "fm-badges", "aria-hidden": "true" }, outlines);
    const toastBox = h("div", { class: "fm-toast", role: "status" });
    const frame = h("div", { class: `fm-device is-${device}${taken ? " is-ver-del" : ""}` }, root, layer, toastBox);
    const keys = stateKeys(def);
    const stateRow = keys.length > 1 && h("div", { class: "fm-states" }, keys.map((key) =>
      h("button", { type: "button", class: "fm-state", "data-state": key, text: String(def.states[key]) })));
    const appUrl = canNote(id) ? appAddress(def) : null;
    // The button that adds a number, last; none where no note goes, nor in look mode, where nothing
    // is pressed.
    const adder = canNote(id) && h("button", { type: "button", class: "fm-add", title: T.addNumber, "aria-label": T.addNumber, "aria-pressed": "false" },
      h("span", { text: "+" }));
    // A desktop's wireframe shown smaller beside the spec: before the button that adds a number, one
    // that shows it at its own size above the spec, and back; layOut says which on it. None in look
    // mode, which shows it at its own size.
    const zoomer = !LOOK && device === "desktop" && h("button", { type: "button", class: "fm-zoom", hidden: true },
      svg("svg", { viewBox: "0 0 12 12", width: 12, height: 12, "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg("path")),
      h("span"));
    // The toolbar: Spec | App, then the states, then the button that adds a number; in look mode
    // none without states, else as high with none of them, so the device stays where it is from a
    // version to another. App shows the app's address to open where the states were.
    const tools = (!LOOK || stateRow) && h("div", { class: "fm-tools" },
      appUrl && h("div", { class: "fm-switch" }, ["spec", "live"].map((view) =>
        h("button", { type: "button", class: "fm-view", "data-view": view, text: T[view] }))),
      stateRow,
      appUrl && h("a", { class: "fm-open", href: appUrl, target: "_blank", rel: "noopener", title: T.newTab, "aria-label": T.newTab, text: "↗" }),
      zoomer,
      adder);
    const stage = h("section", { class: "fm-stage" }, tools && h("div", { class: "fm-stage-head" }, tools), frame);
    const spec = renderSpec(id, def);
    const page = h("main", { class: `fm-page is-${device}` }, stage, spec);

    const s = {
      id, def, state, root, layer, toastBox, page, stage, frame, appUrl, spec, adder, zoomer,
      version: atVersion, // the version of the spec it is a screen of, null without versions
      layout: "", // how the spec stands to the device (layOut)
      folded: false, // whether it is folded there now (layOut)
      zoom: 1,    // how much of its size a desktop's wireframe shows (layOut)
      readAt: null,  // where the spec is read (keepReading)
      readTo: 0,     // how far down it was as the stage last went with it (trackPart)
      going: new Map(), // where a pane is scrolling to, and till when (movePane)
      due: null,     // the part to bring into view once its badge is placed (showBoth)
      keys: sortedKeys(def.items || {}),
      badges: new Map(),
      colors,   // what each part's number and box look like (partColors)
      rough: taken ? new Set() : roughParts(def), // the numbers of the parts whose row isn't whole yet
      outlines, // the boxes around those with one, or null
      outcomes: indexOutcomes(id, def),
      ran: new Set(), // the outcomes setup ran as the screen was drawn (runOutcome)
      states: null,   // each outcome → the states it is in, once setup has run (markStates)
      off: new Set(), // the numbers of the parts the state picked doesn't have (markStates)
      kept: null,     // the one of them asked for, which shows all the same (inStateOf)
      raf: 0,
      toastTimer: 0,
      liveFrame: null, // the app, once App is picked on this screen
      hot: null,       // the part serve.mjs --show --n named
      hotTimer: 0,
      pick: sameScreen ? current.pick : null, // the part picked (pick), kept from state to state
      picks: null,     // the boxes around its elements, once one is picked
      hoverPart: null, // the part whose row the pointer or the keyboard's focus is on (listenForReading)
      reading: null,   // the part being read, as it is marked now (showReading)
      reads: null,     // the tint on its elements, once one is read
      handled: new Set(), // the numbers setup listens on (screen.on), which a walk can press
      news: null,      // the numbers to add, dashed, and their boxes (drawNews)
      newPlaces: new Map(), // each of those numbers → the talk box's place
      hover: null,     // the tint on the element under the pointer, while adding a number
      tinted: null,    // the element it is on
      acting: null,    // the cursor that draws what changed, while it does (actOnScreen)
      staged: null,    // what waits for it meanwhile: { parts, elements, typing }
    };
    s.schedule = () => { if (!s.raf) s.raf = nextFrame(() => placeBadges(s)); };
    s.api = {
      el: (n) => root.querySelector(numSelector(n)),
      els: (n) => Array.from(root.querySelectorAll(numSelector(n))),
      // Delegated on the screen root, so it also covers elements rendered later.
      on(n, type, handler) {
        const sel = numSelector(n);
        s.handled.add(String(n));
        root.addEventListener(type, (event) => {
          const el = event.target && event.target.closest ? event.target.closest(sel) : null;
          if (el && root.contains(el)) handler(event, el);
        }, NO_BUBBLE.has(type));
      },
      outcome: (oid, values) => runOutcome(s, oid, values),
      state,
    };

    if (stateRow) {
      for (const button of stateRow.children) setCurrent(button, button.getAttribute("data-state") === state, "true");
      stateRow.addEventListener("click", (event) => {
        const button = event.target.closest(".fm-state");
        const key = button && button.getAttribute("data-state");
        if (!key || key === s.state || s !== current) return;
        setAddress(hashFor(id, addressState(def, key)), false);
        render(id, key);
      });
    }

    if (appUrl) {
      showView(s, live);
      tools.addEventListener("click", (event) => {
        const button = event.target.closest(".fm-view");
        if (!button || s !== current) return;
        live = button.getAttribute("data-view") === "live";
        showView(s, live);
      });
    }

    if (adder) {
      showAdding(s);
      adder.addEventListener("click", () => { if (s === current) setAdding(!adding); });
      // While adding a number, the screen hears nothing: each event in it stops at the frame,
      // before the screen's own listeners, and the page takes the pointer's.
      for (const type of ADD_EVENTS) frame.addEventListener(type, (event) => onAddEvent(s, event), true);
    }

    if (zoomer) {
      // The button stays where it was in the window: at the top of its pane either way, or, where
      // the window scrolls the page, the window goes along.
      zoomer.addEventListener("click", () => {
        if (s !== current) return;
        const was = zoomer.getBoundingClientRect().top;
        fullSize = !fullSize;
        layOut(s);
        s.schedule();
        const by = zoomer.getBoundingClientRect().top - was;
        if (by) window.scrollBy({ top: by, behavior: "instant" });
      });
    }

    if (!LOOK) {
      // With the pointer on a sample value (wf-sample), the device's tooltip says it is one. Not the
      // value's own: a change inside root would make the MutationObserver place the badges again.
      // Heard on the way down, so an event stopped in the screen, as while adding a number, counts.
      frame.addEventListener("pointerover", (event) => {
        const el = event.target instanceof Element && root.contains(event.target) ? event.target.closest(".wf-sample") : null;
        if (el && root.contains(el)) frame.title = T.sample;
        else frame.removeAttribute("title");
      }, true);
      frame.addEventListener("pointerleave", () => frame.removeAttribute("title"));
    }

    markPick(s);
    mount(s, opening, sameScreen);

    if (typeof def.setup === "function") {
      s.setting = true;
      try { def.setup(s.api); } catch (err) { console.error(err); }
      s.setting = false;
    }
    if (showStates(s)) readOn(s);

    // Badges follow the content: DOM changes, size changes (window resize, fonts).
    const mo = new MutationObserver(s.schedule);
    mo.observe(root, { childList: true, subtree: true, attributes: true, characterData: true });
    const ro = new ResizeObserver(s.schedule);
    ro.observe(root);
    s.stop = () => {
      stopActing(s);
      mo.disconnect();
      ro.disconnect();
      clearSamples();
      cancelFrame(s.raf);
      clearTimeout(s.toastTimer);
      clearTimeout(s.hotTimer);
    };
    s.schedule();
  }

  // A unit with no screen: its spec alone, and a box for the page's toasts. No device, badges,
  // states or setup; in look mode it still writes the page's height (placeBadges).
  function renderSpecOnly(id, def, opening, sameScreen) {
    const toastBox = h("div", { class: "fm-toast", role: "status" });
    const spec = renderSpec(id, def);
    const page = h("main", { class: "fm-page is-none" }, spec, toastBox);
    const s = { id, def, state: null, version: atVersion, root: null, toastBox, page, spec, colors: partColors(id, def), going: new Map(), off: new Set(), raf: 0, toastTimer: 0, hot: null, hotTimer: 0, acting: null, staged: null };
    s.schedule = () => { if (!s.raf) s.raf = nextFrame(() => placeBadges(s)); };
    s.stop = () => {
      stopActing(s);
      cancelFrame(s.raf);
      clearTimeout(s.toastTimer);
      clearTimeout(s.hotTimer);
    };
    mount(s, opening, sameScreen);
    s.schedule();
  }

  // ---------- the overview: the spec as a whole ----------

  // A screen's planned changes (`want`: its own, its outcomes', its parts' and their outcomes'), what
  // is confirmed and still to be built of it (`unbuilt`, on the same, and versions.js's: leftOver)
  // and its questions (`unsure`), in the spec's order, as check.mjs counts them: a want or an unbuilt
  // once for the screen, part or outcome it is on, a question each. Each { n, name, when, oid,
  // texts | text, risky }: n, the part's number (null for the screen's own), its name, and the
  // outcome's `when` and id; an unbuilt of `true` has no texts. Of a screen the version doesn't have, only
  // what is still to be built.
  function notesOf(sid) {
    const def = screens.get(sid) || {};
    const wants = [];
    const unbuilts = [];
    const asks = [];
    const take = (owner, n, name) => {
      const add = (o, when, oid) => {
        if (hasWant(o)) wants.push({ n, name, when, oid, texts: listOf(o.want) });
        if (hasUnbuilt(o)) unbuilts.push({ n, name, when, oid, texts: listOf(o.unbuilt) });
        for (const q of questionsOf(o.unsure)) asks.push({ n, name, when, oid, text: q.text, risky: q.risky });
      };
      add(owner, null, null);
      for (const o of byCase(outcomesOf(owner))) add(o, o.when || null, o.id);
    };
    take(def, null, null);
    for (const text of leftOver(sid)) unbuilts.push({ n: null, name: null, when: null, texts: [text] });
    const items = def.items || {};
    for (const n of sortedKeys(items)) take(items[n] || {}, n, (items[n] || {}).name || null);
    return { wants, unbuilts, asks };
  }

  // The parts of a screen the version added, changed or took out, in the table's order, each
  // { n, name, diff } (verOf's); none of a screen it added or took out whole.
  function changedParts(sid, diff) {
    if (diff.whole) return [];
    const items = screens.get(sid).items || {};
    const gone = (after) => diff.gone.filter((part) => part.after === after).map(({ n, item }) => ({ n, name: item.name, diff: TAKEN_OUT }));
    return gone(null).concat(sortedKeys(items).flatMap((n) => (diff.parts.has(n) ? [{ n, name: (items[n] || {}).name, diff: diff.parts.get(n) }] : []).concat(gone(n))));
  }

  // What the version changed of a part, or of a screen's own (ownDiff), in a few words: the names of
  // its fields, and the cases of its outcomes (`when`, for one of no case); then what it was called.
  function changedWords({ was, name, fields, outcomes }) {
    const cases = outcomes ? byCase(Array.from(outcomes.of.keys()).filter((o) => outcomes.of.get(o)).concat(outcomes.gone)) : [];
    const words = Object.keys(fields || {}).map((key) => T[key === "desc" || key === "purpose" ? "what" : key])
      .concat(cases.map((o) => T.type[o.type || "other"] || flat(o.when)));
    return [
      words.some(Boolean) && h("span", { class: "fm-ov-of", text: Array.from(new Set(words.filter(Boolean))).join(" · ") }),
      name && flat(was.name) && wasText(flat(was.name)),
    ];
  }

  // The overview: the spec's title, and on a line under it how many screens, changes in the version,
  // changes confirmed and not built, planned ones and questions it has and when it last changed;
  // what the version changed, under its note, by screen; what is confirmed and not built, the
  // planned changes, and the questions, the risky ones first, by screen; each a link to its screen
  // that brings its part into view there; and a table of every screen, its id a link to it, those
  // the version took out among them. Its texts a sentence a line, as the spec's.
  function renderOverview() {
    const version = versionsData && versionList().find((v) => v.version === atVersion);
    // With them, the screens only versions.js names, to say what is still to be built of them.
    const loose = Array.from(new Set(leftOvers().map((x) => x.screen))).filter((sid) => !defOf(sid));
    const all = listedScreens().concat(loose).map((sid) => ({ sid, def: defOf(sid), diff: diffOf(sid), ...notesOf(sid) }));
    const changed = all.filter((x) => x.def && x.diff && x.diff.ver).map((x) => ({ ...x, parts: changedParts(x.sid, x.diff) }));
    const undone = all.filter((x) => x.unbuilts.length);
    const wanted = all.filter((x) => x.wants.length);
    const asked = all.filter((x) => x.asks.length);
    const sum = (list, of) => list.reduce((total, x) => total + of(x), 0);
    // A screen it added or took out is one change; one it changed, its own and each of its parts'.
    const changeCount = sum(changed, ({ diff, parts }) => Math.max(1, (diff.own && diff.own.ver ? 1 : 0) + parts.length));
    const undoneCount = sum(undone, (x) => x.unbuilts.length);
    const wantCount = sum(wanted, (x) => x.wants.length);
    const askCount = sum(asked, (x) => x.asks.length);
    const latest = version ? version.updated : latestOf(all.map((x) => x.def.updated));
    const dot = (color, text) => h("span", { class: `fm-ov-dot ${color}`, text }); // a count with its color's dot
    const meta = [
      T.count.screens(screens.size), changeCount && T.count.changes(changeCount), undoneCount && dot("is-unbuilt", T.count.unbuilt(undoneCount)),
      wantCount && dot("is-want", T.count.want(wantCount)), askCount && T.count.unsure(askCount), latest,
    ].filter(Boolean).flatMap((said, i) => (i ? [" · ", said] : [said]));
    const idLink = (sid, def) => (def ? h("a", { class: "fm-ov-id", href: hashFor(sid), "data-screen": sid, "aria-label": [sid, def.name].filter(Boolean).join(" ") || null, text: sid })
      : h("span", { class: "fm-ov-id", text: sid }));
    // A screen's name; one the version took out, struck through, and its tag.
    const nameOf = (sid, def) => (isDeletedScreen(sid) ? [def.name && h("del", { text: def.name }), verTag("del")] : def.name || "");
    const said = (text, today) => markLines(h("span", { class: "fm-ov-text fm-split" }, linesOf(placesIn(text).shown, today)));
    const group = (sid, def, more, lines) => h("div", { class: "fm-ov-group" },
      h("h3", { class: isDeletedScreen(sid) ? "fm-ov-screen is-ver-del" : "fm-ov-screen" }, idLink(sid, def),
        def && (def.name || isDeletedScreen(sid)) ? h("span", { class: "fm-ov-name" }, nameOf(sid, def)) : null, more),
      lines.length > 0 && h("ul", { class: "fm-ov-list" }, lines));
    // A line of a screen's: on the left what it is about, and beside it what there is to say. n: the
    // part to bring into view there; oid: the outcome of it, or of the screen's own, it is about.
    const line = (sid, n, where, texts, oid) => h("li", null, h(defOf(sid) ? "a" : "div", { class: "fm-ov-item", href: defOf(sid) && hashFor(sid), "data-screen": sid, "data-part": n, "data-outcome": oid },
      h("span", { class: "fm-ov-where" }, where), texts));
    // A part the version changed: its number and name, then its tag and what changed of it. One it
    // took out has no row by its number (goneRow).
    const change = (sid, { n, name, diff }) => (diff.ver === "del"
      ? line(sid, null, [h("span", { class: "fm-del-num", text: n }), name && h("del", { class: "fm-ov-part", text: name })], h("span", { class: "fm-ov-texts" }, verTag("del")))
      : line(sid, n, [h("span", { class: `fm-num is-ver-${diff.ver}`, text: n }), name && h("span", { class: "fm-ov-part", text: name })],
        h("span", { class: "fm-ov-texts" }, verTag(diff.ver), changedWords(diff))));
    // One change confirmed and not built, planned change or question: its part's number and name, and
    // its outcome's `when`, then its text; the screen's own, its text alone.
    const NUMS = { unbuilt: "is-unbuilt", want: "is-want", unsure: "is-open" };
    const item = (sid, x, kind) => line(sid, x.n, [
      x.n != null && h("span", { class: ["fm-num", NUMS[kind], x.risky && "is-risky"].filter(Boolean).join(" "), text: x.n }),
      x.name && h("span", { class: "fm-ov-part", text: x.name }),
      x.when && h("span", { class: "fm-ov-when", text: x.when }),
    ], kind === "unsure" ? said(x.text, true) : h("span", { class: "fm-ov-texts" }, x.texts.map((t) => said(t, true))), x.oid);
    // A screen that is itself still to be built, with no more to say of it: its tag after its name.
    const isBare = (x, kind) => kind === "unbuilt" && x.n == null && !x.when && !x.texts.length;
    const part = (title, groups, kind) => groups.length > 0 && h("section", { class: "fm-ov-section" },
      h("h2", { text: title }),
      groups.map(({ sid, def, unbuilts, wants, asks }) => {
        const list = kind === "unbuilt" ? unbuilts : kind === "want" ? wants : asks.slice().sort((a, b) => Number(b.risky) - Number(a.risky));
        return group(sid, def, list.some((x) => isBare(x, kind)) && h("span", { class: "fm-tag is-unbuilt", text: T.unbuilt }),
          list.filter((x) => !isBare(x, kind)).map((x) => item(sid, x, kind)));
      }));
    // Its first sentence, as the spec shows it.
    const first = (text) => (textOf(text) === null ? "" : linesOf(text)[0]);
    const count = (n) => h("td", { class: "fm-ov-n", text: n ? String(n) : "" });
    const rows = all.filter((x) => x.def).map(({ sid, def, unbuilts, wants, asks }) => h("tr", {
      "data-screen": sid, class: [isSkeleton(def) && "is-rough", isDeletedScreen(sid) && "is-ver-del"].filter(Boolean).join(" ") || null,
    },
      h("td", null, idLink(sid, def)),
      h("td", { class: "fm-ov-name" }, h("div", null, nameOf(sid, def))),
      h("td", { class: "fm-ov-what" }, h("div", null, first(def.purpose))),
      count(Object.keys(def.items || {}).length),
      undoneCount > 0 && count(unbuilts.length),
      count(wants.length),
      count(asks.length),
      // With versions.js the date alone, as in the screen's head.
      h("td", { class: "fm-ov-ver", text: [!versionsData && def.version != null && `v${def.version}`, def.updated].filter(Boolean).join(" · ") })));
    return h("main", { class: "fm-overview" },
      h("header", { class: "fm-ov-head" },
        h("h1", { text: specTitle() || T.screenList }),
        h("p", { class: "fm-ov-meta" }, meta)),
      changed.length > 0 && h("section", { class: "fm-ov-section" },
        h("h2", { text: T.verChanges(atVersion) }),
        version.note && h("p", { class: "fm-ov-note", text: version.note }),
        changed.map(({ sid, def, diff, parts }) => group(sid, def, diff.ver !== "del" && [verTag(diff.ver), diff.own && changedWords(diff.own)], parts.map((x) => change(sid, x))))),
      part(T.unbuilt, undone, "unbuilt"),
      part(T.want, wanted, "want"),
      part(T.unsure, asked, "unsure"),
      h("section", { class: "fm-ov-section" },
        h("h2", { text: T.screenList }),
        h("table", { class: "fm-ov-table" },
          h("thead", null, h("tr", null,
            h("th", { text: "ID" }), h("th", { text: T.screen }), h("th", { text: T.what }),
            h("th", { class: "fm-ov-n", text: T.parts }), undoneCount > 0 && h("th", { class: "fm-ov-n", text: T.unbuilt }),
            h("th", { class: "fm-ov-n", text: T.want }), h("th", { class: "fm-ov-n", text: T.unsure }),
            h("th", { text: versionsData ? T.updated : T.version }))),
          h("tbody", null, rows))));
  }

  // The overview in place of the screen: what is being changed ends, the talk box closes, the
  // navigation marks the title, and the window goes to the top. Drawn again as screens come in.
  function showOverview() {
    hideTip();
    if (editing) finishEdit(false);
    if (island) closeIsland(true);
    const page = renderOverview();
    const old = current ? current.page : overview || flowPage || blank;
    if (current) current.stop();
    if (old) old.replaceWith(page);
    else document.body.append(page);
    const fresh = !overview;
    if (flowPage) leaveFlow();
    current = null;
    blank = null;
    overview = page;
    watchDirty = 0;
    document.documentElement.classList.add("fm-at-overview");
    if (fresh) window.scrollTo(0, 0);
    markNav();
    markHere(null);
  }

  function leaveOverview() {
    overview = null;
    document.documentElement.classList.remove("fm-at-overview");
  }

  // A press on the overview: a line opens its screen, in the state that has the outcome it is about
  // (inStateOf), and brings its part's row into view, as serve.mjs --show --n does; a row of the
  // table, its screen. On the flow page, a part's number on a line, and a screen, the same. A link
  // pressed with a key held
  // (a new tab, a new window) is the browser's.
  function listenForOverview() {
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const page = overview || flowPage;
      if (!target || !page || !page.contains(target) || event.defaultPrevented) return;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const line = target.closest("[data-screen]");
      const sid = line && line.getAttribute("data-screen");
      if (!sid || !defOf(sid)) return;
      event.preventDefault();
      const n = line.getAttribute("data-part");
      const oid = line.getAttribute("data-outcome");
      go(sid);
      if (!current || current.id !== sid) return;
      const block = n == null ? current.spec.querySelector(".fm-own") : rowOf(current, n);
      const about = oid != null && block && Array.from(block.querySelectorAll(".fm-oc")).find((el) => drawn.get(el).o.id === oid);
      if (about) inStateOf(current, n, about);
      if (n != null) spotlight(current, n);
    });
  }

  // ---------- the flow page (#/flow): every screen, and the edges between them ----------

  // With this many screens or fewer it opens with every entry page; with more, the selected one.
  const ALL_MOST = 24;
  // Its cards stand in columns and rows, as wide as a desktop's preview needs where the spec has one
  // (wide), and lower with no preview (pill); its lines run in the gaps between, over no card. Of the
  // gap between two columns the cards' tags have the left, TAG_X off them, and the lines turn in the
  // rest (clear). named: the room over the first row of an entry page for its name.
  const FLOW = { wide: 216, slim: 176, tall: 84, pill: 40, gapX: 116, gapY: 36, named: 48 };
  // The types of outcome a card has a tag for, in their order, and how high those of one card are and
  // stand apart, as fermata.css has it: of five or more, lower (is-dense).
  const OUTCOME_TYPES = ["success", "failure", "error", "exception", "empty", "loading", "info", "back"];
  const TAG_X = 4;
  const TAGS = { few: { tall: 18, gap: 3, letter: 11, side: 7 }, dense: { tall: 15, gap: 2, letter: 10, side: 6 } };
  const LINE_BY = 5; // how far from them a line no tag names passes
  let flowSeen = null; // what waits for the cards to come into view, to draw their previews

  // About how wide a text is at a size of letters, those of Korean and Chinese square.
  const textWide = (text, size) => Array.from(text).reduce((sum, letter) => sum + (letter > "\u2e7f" ? size : size * 6.5 / 12), 0);

  // A screen's types of outcome, its own first and then its parts', each once: { type, label, first,
  // w }, first: where the first of it is, { n, oid }, n null for the screen's own; w: its tag's width.
  function tagsOf(def) {
    const first = new Map();
    for (const [n, owner] of [[null, def]].concat(sortedKeys(def.items || {}).map((key) => [key, def.items[key]]))) {
      for (const o of outcomesOf(owner)) if (!first.has(o.type)) first.set(o.type, { n, oid: o.id || null });
    }
    const types = OUTCOME_TYPES.filter((type) => first.has(type) && T.type[type]);
    const { letter, side } = types.length > 4 ? TAGS.dense : TAGS.few;
    return types.map((type) => ({ type, label: T.type[type], first: first.get(type), w: Math.ceil(2 * side + textWide(T.type[type], letter)) }));
  }
  // The tag on its card that an edge leaves by: that of its first way with one, or null.
  const tagFor = (node, edge) => [edge, ...edge.extras].map(({ type }) => node.tags.find((tag) => tag.type === type)).find(Boolean) || null;

  // What the page shows: { lanes, nodes, edges }. A lane is an entry page, { name, nodes, rows }, and
  // a screen stands in the one that starts at it, else the first that has it, those in none last.
  // With one entry page alone, the screens of others its own lead to, or that lead to them, stand
  // there too (ext). Left out: the shared rules, unless they are all there is.
  function flowGraph() {
    const all = flowEdges();
    const order = new Map(); // a screen → its place: as flows.js has them, then as they are loaded
    const say = (sid) => { if (!order.has(sid)) order.set(sid, order.size); };
    for (const feature of (entries || []).flatMap((entry) => entry.features)) feature.screens.concat((goneFrom.get(feature) || []).filter(isDeletedScreen)).forEach(say);
    listedScreens().forEach(say);
    for (const { from, to } of all) { say(from); say(to); }

    const only = entries && !flowAll ? entries[entryIndex] : null;
    const isIn = (sid) => !only || entryHas(only, sid);
    const laneOf = (sid) => {
      if (!entries || only) return 0;
      const starts = entries.findIndex((entry) => startsAt(entry, sid));
      const at = starts < 0 ? entries.findIndex((entry) => entryHas(entry, sid)) : starts;
      if (at >= 0) return at;
      const way = !defOf(sid) && all.find((edge) => edge.to === sid && defOf(edge.from));
      return way ? laneOf(way.from) : entries.length;
    };
    // To or from another entry page, neither what shows only on asking, nor what the shared parts do.
    const kept = all.filter((edge) => {
      const out = [edge.from, edge.to].filter((sid) => !isIn(sid));
      return !out.length || (out.length === 1 && edge.kind !== "redirect" && !SHARED.test(out[0]));
    });
    const joined = new Set(kept.flatMap((edge) => [edge.from, edge.to]));
    const onlyRules = only && only.features.every((feature) => feature.screens.every((sid) => sid === RULES));
    const nodes = new Map();
    const lanes = new Map();
    for (const sid of order.keys()) {
      if ((!isIn(sid) && !joined.has(sid)) || (sid === RULES && !onlyRules)) continue;
      const def = defOf(sid) || null;
      const ext = !isIn(sid);
      const tags = def && !ext ? tagsOf(def) : [];
      const node = { sid, def, ext, tags, tagW: Math.max(0, ...tags.map((tag) => tag.w)), at: order.get(sid), lane: laneOf(sid), pill: ext || !def || deviceOf(def) === "none" || SHARED.test(sid) };
      nodes.set(sid, node);
      if (!lanes.has(node.lane)) lanes.set(node.lane, { name: entries && !only && entries[node.lane] ? entries[node.lane].name : null, nodes: [] });
      lanes.get(node.lane).nodes.push(node);
    }
    const edges = kept.filter((edge) => nodes.has(edge.from) && nodes.has(edge.to))
      .map((edge) => ({ ...edge, quiet: edge.kind === "redirect" || SHARED.test(edge.from) || SHARED.test(edge.to) }));
    return { lanes: Array.from(lanes.keys()).sort((a, b) => a - b).map((i) => lanes.get(i)), nodes, edges };
  }

  // A column and a row for each card. Screens of one `route` in a lane stand together, as one (unit).
  // A unit's column is one past the furthest that leads to it, so every line but those that go back
  // runs to the right; its row, the free one nearest the middle of those before it. Units no line
  // joins stand in rows of their own under the rest, those with no preview apart.
  function placeFlow({ lanes, nodes, edges }) {
    const units = [];
    for (const lane of lanes) {
      const routes = new Map();
      for (const node of lane.nodes) {
        const route = node.pill ? "" : routeOf(node.def);
        node.unit = routes.get(route);
        if (!node.unit) {
          node.unit = { lane, nodes: [], at: node.at, col: 0 };
          units.push(node.unit);
          if (route) routes.set(route, node.unit);
        }
        node.unit.nodes.push(node);
      }
    }
    units.sort((a, b) => a.at - b.at);

    const next = new Map(units.map((unit) => [unit, new Set()]));
    const before = new Map(units.map((unit) => [unit, new Set()]));
    for (const { from, to, quiet } of edges) {
      const [a, b] = [nodes.get(from).unit, nodes.get(to).unit];
      if (quiet || a === b) continue;
      next.get(a).add(b);
      before.get(b).add(a);
    }
    // Depth first from the units nothing leads to, then from any not met yet: what leads to one on the
    // way here goes back. `met`, turned round, has each after all those before it.
    const way = new Map(); // a unit → true while on the way, false once done
    const met = [];
    const visit = (unit) => {
      way.set(unit, true);
      for (const to of Array.from(next.get(unit)).sort((a, b) => a.at - b.at)) {
        if (way.get(to)) { next.get(unit).delete(to); before.get(to).delete(unit); } else if (!way.has(to)) visit(to);
      }
      way.set(unit, false);
      met.push(unit);
    };
    const isLinked = new Set(units.filter((unit) => next.get(unit).size || before.get(unit).size));
    for (const unit of units.filter((unit) => !before.get(unit).size).concat(units)) if (!way.has(unit)) visit(unit);
    for (const unit of met.reverse()) for (const to of next.get(unit)) to.col = Math.max(to.col, unit.col + 1);

    const taken = new Set();
    const put = (unit, col, from) => {
      const cells = (row) => unit.nodes.map((node, i) => `${lanes.indexOf(unit.lane)} ${col} ${row + i}`);
      let row = from;
      while (cells(row).some((cell) => taken.has(cell))) row += 1;
      cells(row).forEach((cell) => taken.add(cell));
      unit.nodes.forEach((node, i) => Object.assign(node, { col, row: row + i }));
      unit.lane.rows = Math.max(unit.lane.rows || 0, row + unit.nodes.length);
    };
    const linked = units.filter((unit) => isLinked.has(unit));
    const columns = Math.max(0, ...linked.map((unit) => unit.col + 1));
    for (let col = 0; col < columns; col++) {
      const middle = (unit) => {
        const rows = Array.from(before.get(unit)).filter((from) => from.lane === unit.lane).map((from) => from.nodes[0].row);
        return rows.length ? rows.reduce((sum, row) => sum + row, 0) / rows.length : Infinity;
      };
      const here = linked.filter((unit) => unit.col === col).map((unit) => ({ unit, by: middle(unit) }));
      here.sort((a, b) => (a.by === b.by ? a.unit.at - b.unit.at : a.by - b.by));
      for (const { unit, by } of here) put(unit, col, by === Infinity ? 0 : Math.floor(by));
    }
    for (const lane of lanes) {
      const alone = units.filter((unit) => unit.lane === lane && !isLinked.has(unit));
      for (const pill of [false, true]) {
        const from = lane.rows || 0;
        alone.filter((unit) => unit.nodes[0].pill === pill).forEach((unit, i) => put(unit, i % Math.max(columns, 5), from));
      }
    }
    return units;
  }

  // Which lines show at first: from each screen those to the nearest column on its right, a step down
  // in one address, and those the version took out. The others (more) wait for their screen to stand
  // out, or for the button that shows every line; the ones that don't come first, to take their places
  // first, and last those that only ever show on asking (quiet).
  function thinFlow({ nodes, edges }) {
    const nearest = new Map(); // a screen → that column
    const ends = (edge) => [nodes.get(edge.from), nodes.get(edge.to)];
    for (const edge of edges.filter((edge) => !edge.quiet && !edge.deleted)) {
      const [a, b] = ends(edge);
      if (b.col > a.col) nearest.set(a, Math.min(b.col, nearest.has(a) ? nearest.get(a) : Infinity));
    }
    for (const edge of edges) {
      const [a, b] = ends(edge);
      const isNext = a.unit === b.unit ? b.row > a.row : b.col > a.col && b.col === nearest.get(a);
      edge.more = !edge.quiet && !edge.deleted && !isNext;
    }
    edges.sort((a, b) => a.quiet - b.quiet || a.more - b.more);
  }

  // Where each card stands, in px, its tags beside it, and how large the whole is: { width, height,
  // lines, taken, clear }. lines: every row down the page, { top, height }; taken: the cells with a
  // card, "line column"; clear: for each column, where the gap after it is clear of tags. The tags
  // stand about the middle of their card's side, or as far over or under it as leaves room on the
  // card (way: 1 under them, -1 over them) for the lines that no tag names.
  function measureFlow({ lanes, nodes, edges }) {
    const all = Array.from(nodes.values());
    const wide = all.some((node) => !node.pill && deviceOf(node.def) === "desktop") ? FLOW.wide : FLOW.slim;
    const xOf = (col) => col * (wide + FLOW.gapX);
    for (const node of all) {
      const { tall, gap } = node.tags.length > 4 ? TAGS.dense : TAGS.few;
      Object.assign(node, { h: node.pill ? FLOW.pill : FLOW.tall, tagH: Math.max(0, node.tags.length * (tall + gap) - gap), way: 0, off: 0 });
    }
    for (const edge of edges) {
      const [a, b] = [nodes.get(edge.from), nodes.get(edge.to)];
      if (b.col < a.col || a.way || !a.tags.length || tagFor(a, edge)) continue;
      const [from, to] = [a, b].map((node) => lanes.indexOf(node.unit.lane));
      a.way = (from === to ? b.row > a.row : to > from) ? 1 : -1;
      a.off = Math.max(0, (a.tagH - a.h) / 2 + LINE_BY + 4); // the line 4px or more from the card's corner
    }
    const lines = [];
    const taken = new Set();
    const clear = [];
    let y = 0;
    for (const lane of lanes) {
      lane.top = y;
      y += lane.name ? FLOW.named : FLOW.gapY;
      for (let row = 0; row < lane.rows; row++) {
        const here = lane.nodes.filter((node) => node.row === row);
        const height = Math.max(here.some((node) => !node.pill) ? FLOW.tall : FLOW.pill, ...here.map((node) => node.tagH + 2 * node.off));
        for (const node of here) {
          Object.assign(node, { x: xOf(node.col), y: Math.round(y + (height - node.h) / 2), w: wide, line: lines.length });
          const { tall, gap } = node.tags.length > 4 ? TAGS.dense : TAGS.few;
          const top = Math.round(node.y + (node.h - node.tagH) / 2 - node.way * node.off);
          node.tags.forEach((tag, i) => { tag.cy = top + i * (tall + gap) + tall / 2; });
          node.tagY = top + node.tagH / 2;
          node.outY = node.way ? node.tagY + node.way * (node.tagH / 2 + LINE_BY) : node.y + node.h / 2;
          clear[node.col] = Math.max(clear[node.col] || 0, node.x + wide + (node.tagW && TAG_X + node.tagW));
          taken.add(`${lines.length} ${node.col}`);
        }
        lines.push({ top: y, height });
        y += height + FLOW.gapY;
      }
    }
    return { width: Math.max(0, ...all.map((node) => node.x + node.w + (node.tagW && node.tagW + 8))) + FLOW.gapX / 2, height: y, lines, taken, clear };
  }

  // An edge as it is drawn, { line, head, spots }: its path, its arrowhead's, and the places on it its
  // numbers may stand, the best first. It turns up or down only where the gap between two columns is
  // clear of tags, and runs over none. To a column on the right it goes by the tag that names it, else
  // over or under the tags, to the middle of a card's left side; past a column between, along a row
  // with no card in the way, else in the gap by one. Back to one on the left it leaves a card's left
  // side lower down, and one in its own column by the right; both come in from the gap over or under
  // the card they go to, by its top or its bottom, as its right side has its tags. In a gap, lines to
  // one screen share their run, others keep 6px apart (runs). A redirect, which may have a move beside
  // it between the same two screens, is a little lower.
  function drawEdge(a, b, edge, { lines, taken, clear }, runs) {
    const path = (...points) => points.map((point) => point.join(" ")).join(" ");
    const curve = (points) => `C${path(...points.slice(1))}`;
    const turn = ([x1, y1], [x2, y2]) => [[x1, y1], [(x1 + x2) / 2, y1], [(x1 + x2) / 2, y2], [x2, y2]];
    const onCurve = ([p, q, r, s]) => [0.5, 0.36, 0.64, 0.24, 0.76].map((t) => [0, 1].map((k) => (1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * q[k] + 3 * (1 - t) * t * t * r[k] + t ** 3 * s[k]));
    const onRun = (x1, x2, y) => [0.5, 0.3, 0.7, 0.1, 0.9, 0, 1].map((t) => [x1 + (x2 - x1) * t, y]);
    const way = Math.sign(b.col - a.col);
    const lower = edge.kind === "redirect" ? 7 : 0;
    const under = a.line >= b.line; // it comes to the other's row from under it
    const inGap = () => {
      const gap = b.line + (under ? 1 : 0); // the gap over this line of the page
      const key = `${b.sid} ${way} ${lower}`;
      if (!runs.has(gap)) runs.set(gap, []);
      if (!runs.get(gap).includes(key)) runs.get(gap).push(key);
      const middle = under ? lines[b.line].top + lines[b.line].height + FLOW.gapY / 2 : lines[b.line].top - FLOW.gapY / 2;
      return middle + [0, 6, -6, 12, -12][runs.get(gap).indexOf(key) % 5];
    };

    let from = [a.x, a.y + a.h * 0.75 + lower];
    let start = `M${path(from)}`;
    if (way >= 0) {
      const tag = tagFor(a, edge);
      const side = a.x + a.w;
      from = [clear[a.col], tag ? tag.cy : a.outY + (a.way ? 0 : lower)];
      if (tag) { // from the card to it, where it stands beside the card's straight side, and on from it
        const isBeside = Math.abs(tag.cy - a.y - a.h / 2) < a.h / 2 - 6;
        start = `${isBeside ? `M${side} ${tag.cy}h${TAG_X}` : ""}M${side + TAG_X + tag.w} ${tag.cy}H${from[0]}`;
      } else start = `M${side - (a.way ? 10 : 0)} ${from[1]}H${from[0]}`; // by the tags, from under the card, whose corner is round
    }
    if (way > 0) {
      const to = [b.x, b.y + b.h / 2 + lower];
      const head = `M${to[0] - 7} ${to[1] - 4}L${path(to)}L${to[0] - 7} ${to[1] + 4}`;
      if (b.col - a.col === 1) return { line: start + curve(turn(from, to)), head, spots: onCurve(turn(from, to)) };
      const isFree = (line) => { for (let col = a.col + 1; col !== b.col; col++) if (taken.has(`${line} ${col}`)) return false; return true; };
      const run = isFree(b.line) ? to[1] : isFree(a.line) ? from[1] : inGap();
      const [x1, x2] = [a.x + a.w + FLOW.gapX, clear[b.col - 1]];
      return { line: `${start}${curve(turn(from, [x1, run]))}H${x2}${curve(turn([x2, run], to))}`, head, spots: onRun(x1, x2, run) };
    }
    const run = inGap();
    const out = (a.x + a.w + FLOW.gapX - from[0]) * 0.6;
    const first = way < 0 ? turn(from, [clear[a.col - 1], run]) : [from, [from[0] + out, from[1]], [from[0] + out, run], [from[0], run]];
    const [x, y] = [b.x + b.w - (under ? 36 : 18) - lower, under ? b.y + b.h : b.y];
    const up = under ? 1 : -1; // from its end, back along it
    return {
      line: `${start}${curve(first)}H${x + 8}Q${path([x, run], [x, run - up * 8])}V${y}`,
      head: `M${x - 4} ${y + up * 7}L${x} ${y}L${x + 4} ${y + up * 7}`,
      spots: a.col - b.col > 1 ? onRun(clear[a.col - 1], clear[b.col], run) : onCurve(first),
    };
  }

  // A screen on it: a link with its preview, drawn as it comes into view, its id and name, marked as
  // on a card. One that isn't written yet is no link. waiting: the previews' places → their screens.
  function flowNode(node, waiting) {
    const { sid, def } = node;
    const mark = def && markOf(sid, def);
    const props = {
      class: ["fm-fn", node.pill && "is-pill", node.ext && "is-ext", !def && "is-missing", mark && mark.color, def && isSkeleton(def) && "is-rough", sid === lastScreen && "is-last"].filter(Boolean).join(" "),
      "data-screen": sid, title: mark && mark.says, style: `left:${node.x}px;top:${node.y}px;width:${node.w}px;height:${node.h}px`,
    };
    if (!def) return h("span", { ...props, title: T.missing }, h("span", { class: "fm-card-id", text: sid }));
    const thumb = node.pill ? null : h("span", { class: `fm-thumb is-${deviceOf(def)}`, "aria-hidden": "true" });
    if (thumb) waiting.set(thumb, def);
    return h("a", { ...props, href: hashFor(sid) }, thumb,
      h("span", { class: "fm-fn-text" },
        h("span", { class: "fm-fn-id" }, cardId(sid), isDeletedScreen(sid) && verTag("del")),
        def.name && h(isDeletedScreen(sid) ? "del" : "span", { class: "fm-fn-name", text: def.name })));
  }

  // Right beside it, a tag for each type of outcome it has, by its color and word in the spec: a link
  // that opens the screen at the first of them, in a state that has it.
  function flowTags({ sid, tags, x, w, tagY }) {
    return tags.length > 0 && h("div", { class: tags.length > 4 ? "fm-fn-tags is-dense" : "fm-fn-tags", "data-for": sid, style: `left:${x + w + TAG_X}px;top:${tagY}px` },
      tags.map(({ type, label, first, w: wide }) => h("a", {
        class: `fm-tag fm-fn-tag is-${type}`, href: hashFor(sid), "data-screen": sid, "data-part": first.n, "data-outcome": first.oid, "data-type": type,
        style: `min-width:${wide}px`, text: label,
      })));
  }

  // The numbers of the parts that move along an edge, at a place on its line: each a link that opens
  // the screen it is on at that part, with its `when` while the edge is traced. taken: the places with
  // some, { edge, x, y, wide, whole }, whole: how wide with their `when`, about, as those of edges of
  // one screen show theirs together. With no room on its line, they wait till then too (is-tucked).
  const CUE_WIDE = 140; // the widest with its `when`, as fermata.css has it
  function flowCues(edge, i, spots, taken) {
    const ways = [edge, ...edge.extras].filter((way) => way.n != null || (edge.kind === "redirect" && way.when));
    if (!ways.length) return null;
    const isFirst = (way) => ways.findIndex((other) => other.n === way.n) === ways.indexOf(way);
    const wide = 20 * ways.filter(isFirst).length;
    const whole = Math.min(CUE_WIDE, 34 + Math.max(...ways.map((way) => textWide(way.when, 12))));
    const meets = (other) => [edge.from, edge.to].some((sid) => sid === other.edge.from || sid === other.edge.to);
    const isClear = (roomy) => ([x, y]) => !taken.some((other) => Math.abs(other.y - y) < 22
      && Math.abs(other.x - x) < (roomy && meets(other) ? other.whole + whole : edge.quiet ? 0 : other.wide + wide) / 2);
    const spot = spots.find(isClear(true)) || spots.find(isClear(false));
    const [x, y] = spot || spots[0];
    if (spot) taken.push({ edge, x, y, wide, whole });
    return h("span", { class: ["fm-fe-cues", (!spot || edge.quiet) && "is-tucked", [edge.from, edge.to].includes(lastScreen) && !edge.quiet && "is-near"].filter(Boolean).join(" "), "data-edge": i, style: `left:${x}px;top:${y}px` },
      ways.map((way) => h("a", {
        class: isFirst(way) ? "fm-fe-cue" : "fm-fe-cue is-same", href: hashFor(edge.from),
        "data-screen": edge.from, "data-part": way.n, "data-outcome": way.oid, "data-to": edge.to,
        "aria-label": [edge.from, way.n, way.when, "→", edge.to].filter(Boolean).join(" "),
      }, way.n != null && h("span", { class: "fm-cue-n", text: way.n }), way.when && h("span", { class: "fm-fe-when", text: way.when }))));
  }

  // The page: an entry page's name over its screens, the lines under the cards, and after each card,
  // for the keyboard, the numbers on the lines from it, which show while it has the focus, then its tags.
  function renderFlow() {
    const graph = flowGraph();
    const units = placeFlow(graph);
    thinFlow(graph);
    const size = measureFlow(graph);
    const { lanes, nodes, edges } = graph;
    const waiting = new Map();
    const runs = new Map();
    const spots = [];
    const cues = new Map(); // a screen → the numbers on the lines from it
    const paths = edges.map((edge, i) => {
      const { line, head, spots: places } = drawEdge(nodes.get(edge.from), nodes.get(edge.to), edge, size, runs);
      const cue = flowCues(edge, i, places, spots);
      if (cue) cues.set(edge.from, (cues.get(edge.from) || []).concat(cue));
      const isBack = !edge.quiet && nodes.get(edge.to).col < nodes.get(edge.from).col;
      return svg("g", { class: ["fm-fe", `is-${edge.kind}`, isBack && "is-back", edge.more && "is-more", edge.quiet && "is-quiet", edge.deleted && "is-ver-del"].filter(Boolean).join(" "), "data-edge": i, "data-from": edge.from, "data-to": edge.to },
        svg("path", { class: "fm-fe-line", d: line }), svg("path", { class: "fm-fe-head", d: head }), svg("path", { class: "fm-fe-hit", d: line }));
    });
    const frames = units.filter((unit) => unit.nodes.length > 1).map((unit) => {
      const [first, last] = [unit.nodes[0], unit.nodes[unit.nodes.length - 1]];
      return h("div", { class: "fm-flow-route", title: routeOf(first.def), style: `left:${first.x - 8}px;top:${first.y - 8}px;width:${first.w + 16}px;height:${last.y + last.h - first.y + 16}px` });
    });
    const page = h("main", { class: flowLines ? "fm-flow-page is-all-lines" : "fm-flow-page", "aria-label": T.flow },
      !entries && h("div", { class: "fm-flow-tools" }, linesButton()),
      h("div", { class: "fm-flow-map", style: `width:${size.width}px;height:${size.height}px` },
        lanes.filter((lane) => lane.name).map((lane) => h("div", { class: "fm-flow-lane", style: `top:${lane.top}px` }, h("h2", { text: lane.name }))),
        frames,
        svg("svg", { class: "fm-flow-svg", width: size.width, height: size.height, "aria-hidden": "true" }, paths),
        lanes.flatMap((lane) => lane.nodes.map((node) => [flowNode(node, waiting), cues.get(node.sid), flowTags(node)]))));
    drawSeen(waiting);
    traceFlow(page, edges);
    if (!entries) page.querySelector(".fm-flow-lines").addEventListener("click", () => showLines(!flowLines));
    return page;
  }

  // Whether every line shows, and the button that says so: at the right end of the entry pages
  // (markFlows), or, with none, over the screens.
  const linesButton = () => h("button", { type: "button", class: "fm-flow-lines", "aria-pressed": String(flowLines), text: T.allLines });
  function showLines(on) {
    flowLines = on;
    flowPage.classList.toggle("is-all-lines", on);
    document.querySelector(".fm-flow-lines").setAttribute("aria-pressed", String(on));
    keepFlow();
  }

  // Draws each preview as its card comes near the window; at once where the browser can't say so.
  function drawSeen(waiting) {
    if (flowSeen) flowSeen.disconnect();
    flowSeen = null;
    const draw = (thumb) => thumb.replaceWith(preview(waiting.get(thumb)));
    if (typeof IntersectionObserver !== "function") { Array.from(waiting.keys()).forEach(draw); return; }
    flowSeen = new IntersectionObserver((seen, observer) => {
      for (const { isIntersecting, target } of seen) if (isIntersecting) { observer.unobserve(target); draw(target); }
    }, { rootMargin: "240px" });
    for (const thumb of waiting.keys()) flowSeen.observe(thumb);
  }

  // The screen the pointer or the keyboard's focus is on stands out with its edges and the screens at
  // their other ends; a tag, with the edges from its screen of its type alone; or the edge, with its
  // two; the rest faint. It lasts a moment past the pointer, so it reaches the numbers on the lines.
  // What those say with their `when` keeps off the card pointed at and its tags (near: the room
  // between), so a press on one is its own.
  const TRACE_MS = 300;
  function traceFlow(page, edges) {
    let timer = 0;
    let on = new Set(); // the edges that stand out
    const find = (el) => {
      const near = el instanceof Element ? el.closest(".fm-fn-tag, .fm-fn, [data-edge]") : null;
      if (!near) return null;
      if (near.hasAttribute("data-edge")) return { i: Number(near.getAttribute("data-edge")) };
      return { sid: near.getAttribute("data-screen"), type: near.getAttribute("data-type") }; // a card: no type
    };
    const isAt = ({ i, sid, type }, edge, at) => (i != null ? i === at
      : type ? edge.from === sid && [edge, ...edge.extras].some((way) => way.type === type)
        : edge.from === sid || edge.to === sid);
    const trace = (at) => {
      clearTimeout(timer);
      if (at && at.i != null && on.has(at.i)) return;
      on = new Set(at ? edges.map((edge, i) => i).filter((i) => isAt(at, edges[i], i)) : []);
      const sids = new Set(Array.from(on).flatMap((i) => [edges[i].from, edges[i].to]).concat(at && at.sid ? at.sid : []));
      page.classList.toggle("is-tracing", Boolean(at));
      for (const el of page.querySelectorAll(".fm-fn")) el.classList.toggle("is-on", sids.has(el.getAttribute("data-screen")));
      for (const el of page.querySelectorAll("[data-edge]")) el.classList.toggle("is-on", on.has(Number(el.getAttribute("data-edge"))));
      for (const el of page.querySelectorAll(".fm-fn-tags")) {
        const isIts = Boolean(at && at.type) && el.getAttribute("data-for") === at.sid;
        el.classList.toggle("is-on", sids.has(el.getAttribute("data-for")));
        el.classList.toggle("is-typed", isIts);
        for (const tag of el.children) tag.classList.toggle("is-on", isIts && tag.getAttribute("data-type") === at.type);
      }
      const card = at && at.sid && page.querySelector(`.fm-fn[data-screen="${CSS.escape(at.sid)}"]`);
      const tags = card && page.querySelector(`.fm-fn-tags[data-for="${CSS.escape(at.sid)}"]`);
      const wide = card ? (tags ? tags.offsetLeft + tags.offsetWidth - parseFloat(card.style.left) : parseFloat(card.style.width)) : 0; // with its tags
      for (const el of page.querySelectorAll(".fm-fe-cues.is-on")) {
        const left = card ? parseFloat(card.style.left) - parseFloat(el.style.left) : 0; // the card's sides from its place
        const right = left + wide;
        el.classList.toggle("is-right", right < 0);
        el.classList.toggle("is-left", left > 0);
        el.style.setProperty("--near", `${Math.max(left, -right, 4) - 4}px`);
      }
    };
    const rest = () => {
      clearTimeout(timer);
      timer = setTimeout(() => trace(page.contains(document.activeElement) ? find(document.activeElement) : null), TRACE_MS);
    };
    for (const type of ["pointerover", "focusin"]) page.addEventListener(type, (event) => { const at = find(event.target); if (at) trace(at); else rest(); });
    for (const type of ["pointerleave", "focusout"]) page.addEventListener(type, rest);
  }

  // The flow page in place of the screen, as the overview is (showOverview). Back to it, it is as it
  // was left: the entry pages and the lines it showed, and how far it was scrolled (keepFlow).
  function showFlow() {
    hideTip();
    if (editing) finishEdit(false);
    if (island) closeIsland(true);
    if (adding) setAdding(false);
    const fresh = !flowPage;
    const kept = (fresh && (history.state || {}).flow) || null;
    const entry = kept && entries ? entries.findIndex(({ name }) => name === kept.entry) : -1;
    const moved = entry >= 0 && entry !== entryIndex;
    if (fresh) flowAll = kept ? kept.all : screens.size <= ALL_MOST;
    if (kept && typeof kept.lines === "boolean") flowLines = kept.lines;
    if (moved) { entryIndex = entry; featureIndex = 0; }
    const page = renderFlow();
    const old = current ? current.page : overview || flowPage || blank;
    if (current) current.stop();
    if (old) old.replaceWith(page);
    else document.body.append(page);
    if (overview) leaveOverview();
    current = null;
    blank = null;
    flowPage = page;
    watchDirty = 0;
    document.documentElement.classList.add("fm-at-flow");
    if (moved) buildFlows();
    else markNav();
    markHere(null);
    if (fresh) window.scrollTo(kept ? kept.x : 0, kept ? kept.y : 0);
  }

  function leaveFlow() {
    flowPage = null;
    if (flowSeen) flowSeen.disconnect();
    flowSeen = null;
    document.documentElement.classList.remove("fm-at-flow");
  }

  // One entry page on it, by its index, or all of them (null).
  function scopeFlow(i) {
    keepFocus(() => {
      flowAll = i === null;
      if (i !== null && i !== entryIndex) { entryIndex = i; featureIndex = 0; buildFlows(); }
      showFlow();
    });
    window.scrollTo(0, 0);
    keepFlow();
  }

  // Keeps with the page's address what it shows and how far it is scrolled, as it is scrolled too.
  function keepFlow() {
    if (replay || !flowPage || !atFlow()) return;
    try { history.replaceState({ flow: { all: flowAll, lines: flowLines, entry: entries ? entries[entryIndex].name : null, x: window.scrollX, y: window.scrollY } }, ""); } catch (err) { /* it opens at its top */ }
  }
  function listenForFlow() {
    let timer = 0;
    window.addEventListener("scroll", () => {
      if (!flowPage) return;
      clearTimeout(timer);
      timer = setTimeout(keepFlow, 150);
    }, { passive: true });
  }

  // Puts a page in place of the current one, of the overview, the flow page or the empty stage, makes
  // it current, marks it in the navigation, and lays it out. Another state of the same screen keeps
  // the spec where it was read, and shows its device from the top; so does a screen opened again by Back or a
  // reload, its device going along (keepReading). Watch has no more to say of a screen that opens.
  function mount(s, opening, sameScreen) {
    hideTip();
    const old = current ? current.page : overview || flowPage || blank;
    s.readAt = sameScreen ? current.readAt : (!replay && (history.state || {}).read) || null;
    if (!replay) {
      if (!sameScreen && watchPending && watchPending.screen === s.id) setWatch(watchOn, null);
      watchDirty = 0;
    }
    blank = null;
    if (old) {
      old.replaceWith(s.page);
      if (!sameScreen) window.scrollTo(0, 0);
    } else {
      document.body.append(s.page);
    }
    if (overview) leaveOverview();
    if (flowPage) leaveFlow();
    current = s;
    lastScreen = s.id;
    if (pickFlow(s.id, opening)) buildFlows();
    else markNav();
    layOut(s);
    readOn(s);
    if (!sameScreen) s.readTo = 0;
  }

  // ---------- layout: the spec beside the device, or under it ----------

  const NARROW = 640;  // a page this wide or narrower has the spec under the device, as fermata.css's narrow page
  const SLACK = 24;    // a scrollbar's width and more: one coming or going leaves the spec where it is
  const SIDE_MIN = 360; // the narrowest a phone's spec stands beside it
  // The page's sides are PAGE_X each. A desktop's wireframe is DESK_W wide inside its frame's sides
  // (FRAME_X); beside the spec it stands DESK_GAP from it, shown smaller (zoom) down to ZOOM_MIN to
  // leave the spec specLeast(); a phone, PHONE_GAP from it at its own size. fermata.css has the same
  // numbers, and keeps a scrollbar's room in those gaps, so one takes nothing from the device.
  const PAGE_X = 32;
  const DESK_W = 1021;
  const FRAME_X = 3;
  const DESK_GAP = 40;
  const PHONE_GAP = 48;
  const ZOOM_MIN = 0.6;
  const specLeast = () => Math.min(520, Math.max(440, window.innerWidth * 0.34)); // clamp(440px, 34vw, 520px)
  let printing = false; // between beforeprint and afterprint
  // On the button that shows a desktop's wireframe at its own size, in 12 by 12: two arrows out to
  // the corners, and back in.
  const EXPAND_ICON = "M7.5 2H10v2.5M10 2L6.5 5.5M4.5 10H2V7.5M2 10l3.5-3.5";
  const COLLAPSE_ICON = "M10 4.5H7.5V2M7.5 4.5L10.5 1.5M2 7.5h2.5V10M4.5 7.5L1.5 10.5";

  // Beside the device when the page has room for both: a phone at its own size and the spec at
  // least SIDE_MIN beside it; a desktop's wireframe fitted down to ZOOM_MIN, leaving the spec at
  // least specLeast(), unless it is asked for at its own size (fullSize). Else under it, as on a
  // page NARROW wide or narrower. fermata.css draws each (is-beside, is-under). As the spec goes
  // from one to the other, or unfolds, it is read on where it was, and the part picked shows.
  // Not in look mode, which shows the device only, nor for a unit with no screen, whose spec is
  // alone in the window.
  function layOut(s) {
    if (LOOK) return;
    if (!s.stage) {
      fitLabels(s);
      stickUnder(s);
      markHere(s);
      placeIsland();
      return;
    }
    const width = s.page.clientWidth;
    const room = width - 2 * PAGE_X;
    const least = specLeast();
    const slack = s.layout === "under" ? SLACK : 0;
    // How much of a desktop's size fits beside the spec, to a hundredth: with the room the spec
    // needs, and with the room it needs to come back beside it.
    const fit = (more) => Math.min(1, Math.floor(((room - DESK_GAP - least - more - FRAME_X) / DESK_W) * 100) / 100);
    let layout = "under";
    let zoom = 1;
    let fits = 0;
    if (width > NARROW && s.zoomer) {
      fits = fit(0);
      if (fit(slack) >= ZOOM_MIN && !(fullSize && fits < 1)) { layout = "beside"; zoom = printing ? 1 : fits; }
    } else if (width > NARROW && room - s.frame.offsetWidth - PHONE_GAP >= SIDE_MIN - (s.layout === "beside" ? SLACK : 0)) {
      layout = "beside";
    }
    const shut = folded && layout === "under" && PANES.matches;
    const moved = Boolean(s.layout) && (layout !== s.layout || shut !== s.folded);
    if (moved || !s.layout) {
      for (const name of ["beside", "under"]) s.page.classList.toggle(`is-${name}`, name === layout);
      s.layout = layout;
      s.folded = shut;
      drawFold(s);
    }
    if (s.zoomer) {
      zoomTo(s, zoom);
      // Whether the wireframe is at its own size, and what pressing it does; none when it fits whole,
      // or can't fit beside the spec at all.
      s.zoomer.hidden = !(fits >= ZOOM_MIN && fits < 1);
      const expanded = layout !== "beside";
      if (s.zoomer.getAttribute("aria-pressed") !== String(expanded)) {
        const does = expanded ? T.fit : T.full;
        s.zoomer.setAttribute("aria-pressed", String(expanded));
        s.zoomer.setAttribute("aria-label", does);
        s.zoomer.title = does;
        s.zoomer.querySelector("path").setAttribute("d", expanded ? COLLAPSE_ICON : EXPAND_ICON);
        s.zoomer.querySelector("span").textContent = expanded ? T.collapse : T.expand;
      }
    }
    fitLabels(s);
    stickUnder(s);
    if (moved) readOn(s);
    markHere(s);
    placeIsland();
    if (moved && s.pick != null && PANES.matches) showBoth(s, s.pick, false);
  }

  // The spec folded to its first line under the device, or not (fermata.css, is-folded).
  function fold(s, on) {
    folded = on;
    layOut(s);
    s.schedule();
  }

  function drawFold(s) {
    s.spec.classList.toggle("is-folded", s.folded);
    s.spec.querySelector(".fm-island-grip").setAttribute("aria-expanded", String(!s.folded));
  }

  // A desktop's wireframe at `zoom` of its size (fermata.css, --fm-zoom), its numbers with it, as
  // big as on the wireframe at its own size until that would make them too small to read or press:
  // a badge at least 16px across (--fm-up), its number at least 11px (--fm-up-text). What was at
  // the top of its pane stays there.
  function zoomTo(s, zoom) {
    if (zoom === s.zoom && s.page.style.getPropertyValue("--fm-zoom")) return;
    const top = (s.stage.scrollTop / s.zoom) * zoom;
    s.zoom = zoom;
    s.page.classList.toggle("is-zoomed", zoom < 1);
    s.page.style.setProperty("--fm-zoom", String(zoom));
    s.page.style.setProperty("--fm-up", String(badgeSize(zoom) / BADGE));
    s.page.style.setProperty("--fm-up-text", String(Math.max(1, 11 / (12 * zoom))));
    s.going.delete(s.stage);
    s.stage.scrollTop = top;
  }

  // The names of the fields, and the tags of the outcomes and of the boxes of planned changes and
  // questions, in one column as wide as the widest of them on the screen, at most LABEL_MOST: every
  // value, outcome and box's text on the screen, its own block's and each part's, starts on one
  // line down the page (--fm-dt in fermata.css, on screen only). Folded, none shows to be measured.
  // A badge's card has a column of its own (showTip).
  const LABEL_MOST = 120;
  function fitLabels(s) {
    if (s.spec && !s.folded) fitColumn(s.spec);
  }
  function fitColumn(box) {
    const range = document.createRange();
    let most = 0;
    for (const el of box.querySelectorAll(".fm-fields > dt, .fm-oc-top > .fm-tag, .fm-desc .fm-note > .fm-tag")) {
      range.selectNodeContents(el);
      let wide = range.getBoundingClientRect().width;
      if (el.localName !== "dt") {
        const style = getComputedStyle(el);
        wide += parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
      }
      most = Math.max(most, wide);
    }
    const value = most ? `${Math.min(LABEL_MOST, Math.ceil(most))}px` : "";
    if (box.style.getPropertyValue("--fm-dt") !== value) box.style.setProperty("--fm-dt", value);
  }

  // Where a part's first line stays as the window scrolls the spec (--fm-stick in fermata.css):
  // under the line that stays at the window's top. In a pane, at its top (fermata.css).
  function stickUnder(s) {
    const line = topLine();
    const stick = `${line ? line.getBoundingClientRect().height : 0}px`;
    if (s.page.style.getPropertyValue("--fm-stick") !== stick) s.page.style.setProperty("--fm-stick", stick);
    markStuck(s);
  }

  // A part's first line while it stays at the top, its block scrolled up under it: is-stuck, a
  // rule under it in fermata.css. It has left the block's top then, where it stands otherwise
  // (under the rule between blocks), and not yet reached the end of its block, where it goes with
  // the block.
  function markStuck(s) {
    if (LOOK || !s || !s.spec) return;
    for (const row of s.spec.querySelectorAll(".fm-table > .fm-row")) {
      const head = row.firstElementChild;
      if (!head) continue;
      const r = row.getBoundingClientRect();
      const h = head.getBoundingClientRect();
      const end = r.bottom - (parseFloat(getComputedStyle(row).paddingBottom) || 0);
      head.classList.toggle("is-stuck", h.top > r.top + row.clientTop + 0.5 && h.bottom < end - 0.5);
    }
  }

  // As the spec scrolls, in its pane or with the window, once a frame: the first lines that stay,
  // the screen's id and name on the line at the top, and, in a pane, where it is read (keepReading)
  // and the stage (trackPart). The stage scrolled on its own stays where the user puts it. A badge's
  // card goes at once; as the page itself brings something into view (movePane), only with its
  // badge: the pointer may be on the next badge while the row of the one pressed is on its way.
  // The part being read goes with the spec too (showReading), the row that comes under a pointer at
  // rest left out.
  function listenForScroll() {
    let frame = 0;
    let read = false; // whether the spec's pane scrolled
    document.addEventListener("scroll", (event) => {
      if (current && current.going.has(event.target)) keepTip();
      else hideTip();
      if (current && current.spec && event.target === paneOf(current, current.spec)) read = true;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const inPane = read;
        frame = 0;
        read = false;
        if (!current) return;
        for (const [pane, to] of current.going) {
          if (Math.abs(pane.scrollTop - to.top) < 1 && Math.abs(pane.scrollLeft - to.left) < 1) current.going.delete(pane); // there
        }
        markStuck(current);
        markHere(current);
        if (inPane) { keepReading(current); trackPart(current); }
        if (current.spec && (inPane || paneOf(current, current.spec) === document.documentElement)) {
          current.hoverPart = focusedPart(current);
          showReading(current);
        }
      });
    }, { capture: true, passive: true });
    // In panes the window scrolls nothing: a key that would scroll it goes to the spec, or, while
    // that is folded, to the stage, which the browser then scrolls. Not with something in focus,
    // except a pane a key went to before (its tabindex): the spec may be folded or unfolded since.
    document.addEventListener("keydown", (event) => {
      const s = current;
      const at = document.activeElement;
      if (!SCROLL_KEYS.includes(event.key) || !s || !s.spec) return;
      if (at !== document.body && !at.matches(".fm-page > [tabindex]")) return;
      const pane = paneOf(s, s.folded ? s.stage : s.spec);
      if (pane === document.documentElement || pane === at) return;
      pane.tabIndex = -1;
      pane.focus({ preventScroll: true });
    });
  }
  const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

  // ---------- panes: the spec and the stage, each scrolling on its own ----------

  // What scrolls the spec, or the stage: in a window 480px high or more its own box, or the page of
  // a unit with no screen (fermata.css, panes); in a lower one, or in look mode, the window.
  const PANES = window.matchMedia("screen and (min-height: 480px)");
  const paneOf = (s, el) => (LOOK || !PANES.matches ? document.documentElement : s.stage ? el : s.page);

  // What shows of a pane, in the window: under what stays at its top (the toolbar, the grip; the
  // window's, the line of entry pages or tabs), and over the talk box where it lies on it.
  function shownIn(pane) {
    const whole = pane === document.documentElement;
    const r = whole ? { left: 0, top: 0 } : pane.getBoundingClientRect();
    const left = r.left + pane.clientLeft;
    const top = r.top + pane.clientTop;
    const right = left + pane.clientWidth;
    const stays = whole ? topLine() : pane.querySelector(":scope > :is(.fm-stage-head, .fm-island-grip)");
    const box = island && island.box.getBoundingClientRect();
    return {
      left,
      right,
      top: stays && getComputedStyle(stays).position === "sticky" ? Math.max(top, stays.getBoundingClientRect().bottom) : top,
      bottom: Math.min(top + pane.clientHeight, box && box.left < right && box.right > left ? box.top - 8 : Infinity),
    };
  }

  // How far a pane scrolls, along one way, to show what is from a to b in it between `from` and
  // `to` (all of them in the window): none when it shows; else its middle to theirs (middle), or
  // only as far as it takes, 16px clear of the edge, less where little shows; what is longer than
  // that, its start.
  function shiftFor(a, b, from, to, middle) {
    if (a >= from && b <= to) return 0;
    if (middle && b - a <= to - from) return (a + b - from - to) / 2;
    const clear = Math.min(16, (to - from) / 8);
    if (a < from || b - a > to - from - 2 * clear) return a - from - clear;
    return b - to + clear;
  }

  const rowOf = (s, n) => s.spec.querySelector(`.fm-table > .fm-row[data-row="${CSS.escape(n)}"]`);

  // Part n's row in view, or a question's box in it (note), clear of the row's first line, which
  // stays over its block: to the middle of what shows of the spec (middle), or as far as it takes.
  function showRow(s, n, middle, note) {
    const row = !s.off.has(n) && rowOf(s, n);
    if (row) showBlock(s, note || row, middle, note ? row.firstElementChild.getBoundingClientRect().height : 0);
  }

  // The same of any block of the spec; over: how much of its pane's top something else covers there.
  function showBlock(s, el, middle, over) {
    if (s.folded) return;
    const pane = paneOf(s, s.spec);
    const view = shownIn(pane);
    const at = goingTo(s, pane);
    const down = at.top - pane.scrollTop;
    const r = el.getBoundingClientRect();
    movePane(s, pane, at.top + shiftFor(r.top - down, r.bottom - down, view.top + over, view.bottom, middle), at.left);
  }

  // Part n on the wireframe in view: the stage scrolled only as far as it takes, sideways too where
  // the device can be wider than its pane.
  function showPart(s, n) {
    const pane = paneOf(s, s.stage);
    const view = shownIn(pane);
    const box = partBox(s, n, view);
    if (!box) return;
    const at = goingTo(s, pane);
    const down = at.top - pane.scrollTop;
    const along = at.left - pane.scrollLeft;
    movePane(s, pane,
      at.top + shiftFor(box.top - down, box.bottom - down, view.top, view.bottom),
      s.layout === "under" ? at.left + shiftFor(box.left - along, box.right - along, view.left, view.right) : at.left);
  }

  // How far a pane is scrolled, or, while it is on its way somewhere (till), will be: what is to
  // show is reckoned from there, so what comes meanwhile doesn't start it over.
  function goingTo(s, pane) {
    const to = s.going.get(pane);
    return to && performance.now() < to.till ? to : { top: pane.scrollTop, left: pane.scrollLeft, till: 0 };
  }

  // A pane scrolled to a place in it, as near as it goes: smoothly, unless the user asked for less
  // motion.
  function movePane(s, pane, top, left) {
    const at = goingTo(s, pane);
    const to = {
      top: Math.max(0, Math.min(pane.scrollHeight - pane.clientHeight, top)),
      left: Math.max(0, Math.min(pane.scrollWidth - pane.clientWidth, left)),
    };
    if (Math.abs(to.top - at.top) < 1 && Math.abs(to.left - at.left) < 1) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    s.going.set(pane, { ...to, till: still ? 0 : performance.now() + 700 }); // as long as a smooth scroll takes
    pane.scrollTo({ ...to, behavior: still ? "instant" : "smooth" });
  }

  // Part n's row and its part on the wireframe in view, the row to the middle unless it is what was
  // pressed (row); the part once its badge is placed (placeBadges). Where the window scrolls both,
  // the one that wasn't pressed. note: a question's box in the row, to show in its place.
  function showBoth(s, n, row, note) {
    const panes = paneOf(s, s.spec) !== document.documentElement;
    if (panes || !row) showRow(s, n, !row, note);
    if (s.stage && (panes || row)) s.due = n;
  }

  // As the spec is read, the stage goes with it: the part picked, the one serve.mjs --show named,
  // or else the one read (readPart) stays in view, the stage moving only when it would be out of
  // it; its top while the screen's own block is read. Not when the spec was only put back where it
  // was (readOn): another state shows its device from the top. Nor while the cursor draws what
  // changed, which brings each part into view in its turn (wayTo).
  function trackPart(s) {
    if (!s.stage || s.folded || s.acting || s.spec.scrollTop === s.readTo) return;
    s.readTo = s.spec.scrollTop;
    const n = [s.pick, s.hot].find((at) => at != null && !s.off.has(at)) || readPart(s);
    if (n != null) showPart(s, n);
    else movePane(s, s.stage, 0, s.stage.scrollLeft);
  }

  // The part read: the last row of the table, of a part that shows on the wireframe, whose top is
  // above the reading line, a third of the way down what shows of the spec, or further down as its
  // end nears, so its last rows are read too; null at the spec's start, and while the screen's own
  // block is read.
  function readPart(s) {
    const pane = paneOf(s, s.spec);
    if (pane.scrollTop < 1) return null;
    const { top, bottom } = shownIn(pane);
    const left = pane.scrollHeight - pane.clientHeight - pane.scrollTop;
    const line = top + (bottom - top) * Math.max(1 / 3, Math.min(1, 1 - left / (bottom - top)));
    let n = null;
    for (const row of s.spec.querySelectorAll(".fm-table > .fm-row[data-row]")) {
      if (row.getBoundingClientRect().top > line) break;
      const at = row.getAttribute("data-row");
      const badge = s.badges.get(at);
      if (badge && !badge.hidden && !s.off.has(at)) n = at;
    }
    return n;
  }

  // The part being read: the one whose row the pointer or the keyboard's focus is on, when it shows
  // on the wireframe; else the one picked, the one that stands out (spotlight), or the one at the
  // reading line (readPart), which a folded spec has none of. Null when there is none.
  function readingPart(s) {
    const on = (n) => n != null && !s.off.has(n);
    const badge = on(s.hoverPart) && s.badges.get(s.hoverPart);
    if (badge && !badge.hidden) return s.hoverPart;
    const n = [s.pick, s.hot].find(on);
    if (n != null) return n;
    return s.folded ? null : readPart(s);
  }

  // The part being read marked: its row and its badge (is-reading), and a tint on each of its
  // elements that shows, first in the layer, under the boxes and the badges; made the first time a
  // part is read. When it is another than before, or with the badges placed (placed), as its
  // elements may have moved. Not in look mode, nor for a unit with no screen.
  function showReading(s, placed) {
    if (LOOK || !s.root || !s.spec) return;
    const n = readingPart(s);
    if (n === s.reading && !placed) return;
    s.reading = n;
    for (const row of s.spec.querySelectorAll(".fm-table > .fm-row[data-row]")) row.classList.toggle("is-reading", row.getAttribute("data-row") === n);
    for (const [at, badge] of s.badges) badge.classList.toggle("is-reading", at === n);
    const els = n == null || isStaged(s, n) ? [] : Array.from(s.root.querySelectorAll(numSelector(n))).filter((el) => el.getClientRects().length > 0);
    if (els.length && !s.reads) {
      s.reads = h("div", { class: "fm-reads" });
      s.layer.prepend(s.reads);
    }
    if (!s.reads) return;
    const local = inLayer(s, s.layer.getBoundingClientRect());
    drawBoxes(s.reads, els.map((el) => ({ r: local(el.getBoundingClientRect()), kind: "fm-read" })));
  }

  // The part whose row has the keyboard's focus, while the row shows in the spec, or null.
  function focusedPart(s) {
    const el = document.activeElement;
    const row = el && s.spec.contains(el) && el.matches(":focus-visible") ? el.closest(".fm-table > .fm-row[data-row]") : null;
    if (!row) return null;
    const r = row.getBoundingClientRect();
    const { top, bottom } = shownIn(paneOf(s, s.spec));
    return r.bottom > top && r.top < bottom ? row.getAttribute("data-row") : null;
  }

  // The row a mouse or a pen moves onto, not a finger, or else the one with the keyboard's focus,
  // is the one read. As the spec scrolls the reading line says it again (listenForScroll).
  function listenForReading() {
    const rowAt = (target) => {
      const row = target instanceof Element && current && current.spec && current.spec.contains(target) ? target.closest(".fm-table > .fm-row[data-row]") : null;
      return row && row.getAttribute("data-row");
    };
    const read = (n) => {
      if (!current || !current.spec) return;
      current.hoverPart = n == null ? focusedPart(current) : n;
      showReading(current);
    };
    document.addEventListener("pointermove", (event) => { if (event.pointerType !== "touch") read(rowAt(event.target)); });
    document.addEventListener("pointerout", (event) => { if (!event.relatedTarget) read(null); }); // out of the window
    document.addEventListener("focusin", () => { if (current && current.spec && focusedPart(current) != null) read(null); });
    document.addEventListener("focusout", (event) => { if (current && rowAt(event.target) != null && rowAt(event.target) === current.hoverPart) read(null); });
  }

  // Where part n is in the window, to show it in `view`: its first element showing and its badge,
  // or, where the two are taller or wider than that, the badge; null when neither shows.
  function partBox(s, n, view) {
    const el = Array.from(s.root.querySelectorAll(numSelector(n))).find((e) => e.getClientRects().length > 0);
    const badge = s.badges.get(String(n));
    const rects = [el, badge].filter((e) => e && !e.hidden && e.getClientRects().length > 0).map((e) => e.getBoundingClientRect());
    if (!rects.length) return null;
    const last = rects[rects.length - 1];
    const box = {
      left: Math.min(...rects.map((r) => r.left)), top: Math.min(...rects.map((r) => r.top)),
      right: Math.max(...rects.map((r) => r.right)), bottom: Math.max(...rects.map((r) => r.bottom)),
    };
    if (box.bottom - box.top > view.bottom - view.top - 32) { box.top = last.top; box.bottom = last.bottom; }
    if (box.right - box.left > view.right - view.left - 32) { box.left = last.left; box.right = last.right; }
    return box;
  }

  // As the spec scrolls in its pane, where it is read, or, on its way somewhere, will be: the block
  // at the top of what shows of it, part n's or the screen's own (n null), and how much of its
  // height is above that; null at the spec's start. A part the version took out has no number to be
  // found by (goneRow): the one after it, not reached yet. Once it stops, that goes with the page in
  // the browser's history too, as the browser keeps how far a window is scrolled: Back and a reload
  // (serve.mjs --done) read on there.
  let keeping = 0;
  function keepReading(s) {
    const pane = paneOf(s, s.spec);
    if (replay || s.folded || pane === document.documentElement) return;
    const to = goingTo(s, pane).top;
    const top = shownIn(pane).top + to - pane.scrollTop;
    const at = Array.from(s.spec.querySelectorAll(".fm-own, .fm-table > .fm-row[data-row]"), (el) => ({ el, r: el.getBoundingClientRect() })).find(({ r }) => r.bottom > top);
    s.readAt = to >= 1 && at ? { n: at.el.getAttribute("data-row"), above: (top - at.r.top) / at.r.height } : null;
    clearTimeout(keeping);
    keeping = setTimeout(() => {
      try { if (s === current && !replay) history.replaceState({ read: s.readAt }, ""); } catch (err) { /* it opens at its top */ }
    }, 200);
  }

  // The spec read on where it was (readAt), its lines broken otherwise or not; from its top, when
  // the state picked doesn't have that part. A folded one, as it unfolds.
  function readOn(s) {
    const at = s.readAt;
    const pane = paneOf(s, s.spec);
    if (!at || s.folded || pane === document.documentElement) return;
    const el = at.n == null ? s.spec.querySelector(".fm-own") : rowOf(s, at.n);
    if (!el) return;
    const r = el.getBoundingClientRect();
    s.going.delete(pane);
    if (s.off.has(at.n)) pane.scrollTop = 0;
    else pane.scrollTop += r.top + at.above * r.height - shownIn(pane).top;
    s.readTo = pane.scrollTop;
    markStuck(s);
  }

  // The outcomes setup can run (screen.outcome), by id: the screen's own, then its parts', each
  // with the others of its list (siblings), whose slots it clears.
  function indexOutcomes(id, def) {
    const index = new Map();
    const items = def.items || {};
    const lists = [Array.isArray(def.outcomes) ? def.outcomes : []].concat(sortedKeys(items).map((n) => (items[n] && items[n].outcomes) || []));
    for (const list of lists) {
      for (const o of list) {
        if (!o) continue;
        if (index.has(o.id)) console.warn(`fermata: ${id} has more than one outcome "${o.id}"`);
        index.set(o.id, { o, siblings: list });
      }
    }
    return index;
  }

  // ---------- the state picked: what the screen has in it, in the spec and on the badges ----------

  // On what the state picked doesn't have: a row, an outcome's line, a list or the table with none
  // left, a badge, a box. Hidden on screen only (fermata.css): paper has all of the spec.
  const STATE_OFF = "is-state-off";

  // The outcomes that show their message in part n (`show`).
  const saysIn = (s, n) => Array.from(s.states.keys()).filter((o) => o.show != null && String(o.show) === n);

  // Marks what the state picked doesn't have, on a screen with two states or more, as the wireframe
  // stands now: a part a press brings up comes back with it. Whether that changed anything. Not in
  // look mode, whose images number all that shows.
  // An outcome is in the states statesOfOutcome says. The first state, the default one, has the
  // parts that show, those with an outcome in it, and those such an outcome says its message in.
  // Another has only what is its own: the parts with an outcome in it, or that such an outcome says
  // its message in, and those that show only in it. A state with nothing of its own is the default
  // one drawn otherwise, and has what that has. A part that names its states is in those.
  function markStates(s) {
    const { def, state } = s;
    const keys = stateKeys(def);
    if (LOOK || !s.root || keys.length < 2) return false;
    const items = def.items || {};
    if (!s.states) {
      s.states = new Map([def, ...Object.values(items)].flatMap((owner) => outcomesOf(owner).map((o) => [o, statesOfOutcome(def, owner, o, s.ran.has(o) ? state : null)])));
    }
    const named = (item) => namedStates(def, item && item.states);
    const own = Array.from(s.states.values()).some((of) => of.has(state)) || Object.values(items).some((item) => (named(item) || []).includes(state));
    const as = own ? state : keys[0];
    const first = as === keys[0];
    // One that names its states isn't in another with nothing of its own.
    const has = (o, owner) => (s.states.get(o) || statesOfOutcome(def, owner, o, null)).has(as) && (as === state || !named(o));
    const live = s.stage.classList.contains("is-live"); // the app in place of the wireframe
    const shows = (n) => s.api.els(n).some((el) => (live ? !el.closest("[hidden]") : el.getClientRects().length > 0));
    const inState = (n) => {
      const item = items[n] || {};
      const its = named(item);
      if (n === s.kept || (its && its.includes(state))) return true;
      if (its && first) return false;
      return outcomesOf(item).some((o) => has(o, item)) || saysIn(s, n).some((o) => has(o, def))
        || (shows(n) && (first || (!writtenIn(def, n, keys[0]) && htmlOf(def).querySelector(numSelector(n)) !== null)));
    };
    // A part the version took out: with its outcomes, or, with none, with the default state.
    const goneIn = ({ owner }) => (named(owner) ? named(owner).includes(state) : outcomesOf(owner).length ? outcomesOf(owner).some((o) => has(o, owner)) : first);

    let changed = false;
    const mark = (el, on) => {
      if (el.classList.contains(STATE_OFF) !== on) return;
      el.classList.toggle(STATE_OFF, !on);
      changed = true;
    };
    const anyIn = (box) => Array.from(box.children).some((el) => !el.classList.contains(STATE_OFF));
    for (const line of s.spec.querySelectorAll(".fm-oc")) { const { o, owner } = drawn.get(line); mark(line, has(o, owner)); }
    for (const list of s.spec.querySelectorAll(".fm-ocs")) mark(list, anyIn(list));
    s.off = new Set(s.keys.filter((n) => !inState(n)));
    for (const row of s.spec.querySelectorAll(".fm-table > .fm-row")) {
      const n = row.getAttribute("data-row");
      mark(row, n === null ? goneIn(drawn.get(row)) : !s.off.has(n));
    }
    for (const table of s.spec.querySelectorAll(":scope > .fm-table")) mark(table, anyIn(table));
    return changed;
  }

  // The same, and, when that changed what shows, what goes by it: the names' column, the lines that
  // stay at the top, and what the colors stand for.
  function showStates(s) {
    if (!markStates(s)) return false;
    fitLabels(s);
    markStuck(s);
    markKey();
    return true;
  }

  // Part n in the spec and on the wireframe, though the state picked doesn't have it.
  function keepPart(s, n) {
    s.kept = n;
    showStates(s);
    s.schedule();
  }

  // The screen with an outcome (line, its line in the spec) showing, or, with none, part n: as it is,
  // when it does; else drawn again in the first state that has it, the address with it. A part no
  // state is known to have shows in the one picked (keepPart).
  function inStateOf(s, n, line) {
    if (line ? !line.classList.contains(STATE_OFF) : !s.off.has(n)) return s;
    const { def } = s;
    const item = (def.items || {})[n] || {};
    const its = line ? [drawn.get(line).o] : outcomesOf(item).concat(saysIn(s, n));
    const key = stateKeys(def).find((k) => its.some((o) => s.states.get(o).has(k))
      || (!line && ((namedStates(def, item.states) || []).includes(k) || writtenIn(def, n, k))));
    if (key && key !== s.state) {
      setAddress(hashFor(s.id, addressState(def, key)), false);
      render(s.id, key);
    }
    if (current.off.has(n)) keepPart(current, n);
    return current;
  }

  // ---------- sample values: their letters shaded ----------

  // The highlights fermata.css shades: a sample value's letters, and those on the main button. null
  // where the browser has none, and the dotted underline alone shows.
  const SHADES = typeof Highlight === "function" && CSS.highlights ? ["fm-sample", "fm-sample-invert"] : null;

  function clearSamples() {
    for (const name of SHADES || []) CSS.highlights.delete(name);
  }

  // Shades the letters of the sample values (wf-sample) that show. In highlights, so nothing in the
  // wireframe changes for it: a change inside root would make the MutationObserver place the badges
  // again. None on what waits to be drawn, or is being typed (actOnScreen).
  function paintSamples(s) {
    if (!SHADES) return;
    const ranges = SHADES.map(() => []);
    const texts = document.createTreeWalker(s.root, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) {
      const el = texts.currentNode.parentElement;
      if (!el.closest(".wf-sample") || el.closest(`.${WAITS}, .${TYPING}`) || getComputedStyle(el).visibility !== "visible") continue;
      ranges[el.closest(".wf-button.is-primary:not(:disabled)") ? 1 : 0].push(...lettersOf(texts.currentNode));
    }
    SHADES.forEach((name, i) => {
      if (ranges[i].length) CSS.highlights.set(name, new Highlight(...ranges[i]));
      else CSS.highlights.delete(name);
    });
  }

  // A text's letters as the browser broke it into lines, a range for each: from the line's first to
  // its last, so no space at either end, and none for a line of spaces, as export-page.js has them.
  function lettersOf(node) {
    const lines = [];
    let at = null; // the box of the last word's end
    for (const word of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const boxes = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
      if (!boxes.length) continue;
      if (at && Math.abs(boxes[0].top - at.top) <= at.height / 2) lines[lines.length - 1].setEnd(node, range.endOffset);
      else lines.push(range);
      at = boxes[boxes.length - 1];
    }
    return lines;
  }

  // ---------- badges ----------

  // What a badge must not cover: rects of text and controls in the screen, each with its node.
  function contentRects(root) {
    const rects = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width && r.height) rects.push({ r, node });
    }
    for (const el of root.querySelectorAll("input, select, textarea, button, img, svg")) {
      for (const r of el.getClientRects()) rects.push({ r, node: el });
    }
    return rects;
  }

  function placeBadges(s) {
    s.raf = 0;
    if (s !== current) return;
    layOut(s); // the window, or the room the page has, may have changed since
    showStates(s); // so may what shows on the wireframe
    // A unit with no screen has no badges; look mode still wants the page's height.
    if (!s.root) {
      if (LOOK) sayShown(s, pageHeight(s));
      restage(s);
      return;
    }
    restage(s); // setup may have drawn some of what waits anew

    // Read phase: every number in use, and the first visible element for each; and the box of
    // each visible element of a part with one (partColors), and of the part picked, every row of a
    // list included. Each box where it is in the badges' layer (inLayer).
    const base = s.layer.getBoundingClientRect();
    const local = inLayer(s, base);
    const numbers = new Set(s.keys);
    const first = new Map();
    const owned = [];
    const picked = [];
    const color = (n) => s.colors.get(n) || NO_COLOR;
    for (const el of s.root.querySelectorAll("[data-n]")) {
      const n = el.getAttribute("data-n");
      numbers.add(n);
      const visible = el.getClientRects().length > 0;
      if (!first.has(n) && visible) first.set(n, el);
      if (isStaged(s, n)) continue; // its boxes come with it
      if (visible && color(n).box) owned.push({ r: local(el.getBoundingClientRect()), kind: s.off.has(n) ? `${color(n).box} ${STATE_OFF}` : color(n).box });
      if (visible && n === s.pick && !s.off.has(n)) picked.push({ r: local(el.getBoundingClientRect()), kind: "fm-pick" });
    }
    const screen = local(s.root.getBoundingClientRect());
    const pad = getComputedStyle(s.root);
    const narrow = (s.root.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight)) * 0.45;
    const roomLeft = screen.left + 2;
    const roomRight = screen.right - 2;
    // Each where it would be on the wireframe at its own size, as big as there (BADGE), though one
    // shown smaller draws them a little bigger (badgeSize).
    const k = zoomOf(s);
    const half = BADGE / 2 + 1;
    // Every number in order, with its element's box if it has one to place a badge at.
    const spots = Array.from(numbers).sort(byNumber).map((n) => {
      const el = first.get(n);
      if (!el) return { n };
      const r = local(el.getBoundingClientRect());
      // A large region (a card, a list, a panel: more than a row high, or with numbered parts of
      // its own in it) has its badge at its top-left corner, as a title is, clear of its parts'.
      return { n, el, r, isArea: !el.matches(CONTROLS) && (r.height >= AREA_H || Boolean(el.querySelector("[data-n]"))) };
    });
    const placed = [];
    let obstacles = null; // measured once, when first needed
    const clear = (x, y) => !placed.some((p) => Math.hypot(p.x - x, p.y - y) < BADGE + 2);
    // Whether a badge at x, y would cover text or a control, leaving out the nodes `skip` accepts.
    const covers = (x, y, skip) => {
      obstacles = obstacles || contentRects(s.root).map(({ r, node }) => ({ r: local(r), node }));
      const left = x - half;
      const right = x + half;
      const top = y - half;
      const bottom = y + half;
      return obstacles.some(({ r, node }) => !skip(node)
        && Math.min(right, r.right) - Math.max(left, r.left) > 0.5
        && Math.min(bottom, r.bottom) - Math.max(top, r.top) > 0.5);
    };
    // Beside an element: anything inside it may be covered.
    const free = (x, y, el) => !covers(x, y, (node) => el.contains(node));
    // On or above an element: inside the screen, and covering no text or control, the
    // element's own included; only the element itself may be covered, if it is a control.
    const open = (x, y, el) => {
      const self = el.matches(CONTROLS) ? el : null;
      return x - BADGE / 2 >= screen.left && x + BADGE / 2 <= screen.right
        && y - BADGE / 2 >= screen.top && y + BADGE / 2 <= screen.bottom
        && !covers(x, y, (node) => node === self);
    };
    // Look mode: the page's height, written after the badges.
    const height = LOOK ? pageHeight(s) : 0;
    // The large regions first, so a small part's badge beside it never takes the corner of the
    // region in the next column; a small part has more places to go.
    const order = spots.filter((spot) => spot.el).sort((a, b) => b.isArea - a.isArea);
    for (const spot of order) {
      const { el, r, isArea } = spot;
      let x = null;
      let y = null;
      // Narrow elements (links, small buttons, short labels): just outside the right edge,
      // level with the middle, so the badge sits beside the text instead of on it; if the
      // element ends at the screen's right edge, just outside its left edge instead.
      if (!isArea && r.width <= narrow) {
        y = r.top + r.height / 2;
        const right = r.right + BADGE / 2 + 3;
        const left = r.left - BADGE / 2 - 3;
        if (right + BADGE / 2 <= roomRight && clear(right, y) && free(right, y, el)) x = right;
        else if (left - BADGE / 2 >= roomLeft && clear(left, y) && free(left, y, el)) x = left;
      }
      // Then the top-right corner, the top-left corner, along the top edge leftwards from
      // the right corner, and just above the element at its right end, then its left end:
      // the first spot clear of other badges that covers nothing. For a large region, the
      // top-left corner, just above it, then along the top edge rightwards to its right end.
      if (x == null) {
        const above = r.top - 2 - BADGE / 2;
        const tries = [];
        if (isArea) {
          tries.push([r.left, r.top], [r.left + BADGE / 2, above]);
          for (let along = r.left + BADGE + 2; along + BADGE / 2 <= r.right; along += BADGE + 2) tries.push([along, r.top]);
          tries.push([r.right, r.top], [r.right - BADGE / 2, above]);
        } else {
          tries.push([r.right, r.top], [r.left, r.top]);
          for (let along = r.right - BADGE - 2; along - BADGE / 2 >= r.left; along -= BADGE + 2) tries.push([along, r.top]);
          tries.push([r.right - BADGE / 2, above], [r.left + BADGE / 2, above]);
        }
        const found = tries.find(([tx, ty]) => clear(tx, ty) && open(tx, ty, el));
        if (found) [x, y] = found;
      }
      // Nothing fits: the top-right corner anyway. A nested element can sit right under
      // its parent's badge: use its top-left corner, then slide further left. A large region's
      // top-left corner, then further right.
      if (x == null) {
        y = r.top;
        x = isArea ? r.left : r.right;
        if (isArea) while (!clear(x, y) && x + BADGE + 2 <= r.right) x += BADGE + 2;
        if (!clear(x, y)) x = isArea ? r.right : r.left;
        while (!clear(x, y)) x -= BADGE + 2;
      }
      x = Math.min(Math.max(x, BADGE / 2), base.width / k - BADGE / 2); // never outside the frame
      placed.push({ x, y });
      spot.x = x;
      spot.y = y;
    }

    paintSamples(s); // the lines its texts are on may have changed too

    // Write phase. The boxes of the part picked go after the others, further out, and under the
    // badges; made the first time a part is picked. The tint of the part being read goes under them
    // all (showReading).
    if (s.outlines) drawBoxes(s.outlines, owned);
    if (picked.length && !s.picks) {
      s.picks = h("div", { class: "fm-picks" });
      const under = s.outlines || s.reads;
      if (under) under.after(s.picks);
      else s.layer.prepend(s.picks);
    }
    if (s.picks) drawBoxes(s.picks, picked);
    for (const spot of spots) {
      let badge = s.badges.get(spot.n);
      if (!badge) {
        badge = h("span", { class: ["fm-badge", color(spot.n).num, s.rough.has(spot.n) && "is-rough"].filter(Boolean).join(" "), text: spot.n });
        s.badges.set(spot.n, badge);
        s.layer.append(badge);
      }
      badge.hidden = spot.x == null;
      badge.classList.toggle(STATE_OFF, s.off.has(spot.n));
      badge.classList.toggle(WAITS, isStaged(s, spot.n));
      showMark(badge, partMark(s.id, spot.n));
      badge.classList.toggle("is-hot", spot.n === s.hot);
      badge.classList.toggle("is-picked", spot.n === s.pick);
      if (spot.x != null) {
        badge.style.left = `${spot.x}px`;
        badge.style.top = `${spot.y}px`;
      }
    }
    keepTip();
    showReading(s, true);
    drawNews(s, base);
    if (s.hover && !s.hover.hidden) tint(s, s.tinted && s.tinted.isConnected ? s.tinted : adding ? addingEl(s) : null);
    if (s.due != null) showPart(s, s.due);
    s.due = null;
    if (LOOK) sayShown(s, height);
  }

  // One box per element, of its class (kind), at its place in the layer (inLayer); fermata.css
  // draws the border a little outside it: for an outline, solid, in the color of what the version
  // did, of a `want` (the page's) or of an `unbuilt`; for the part picked, in ink, further out.
  // Boxes are reused, so a list redrawn by setup only moves them.
  function drawBoxes(box, rects) {
    while (box.childElementCount > rects.length) box.lastElementChild.remove();
    while (box.childElementCount < rects.length) box.append(h("span"));
    rects.forEach(({ r, kind }, i) => {
      box.children[i].className = kind;
      const { style } = box.children[i];
      style.left = `${r.left}px`;
      style.top = `${r.top}px`;
      style.width = `${r.width}px`;
      style.height = `${r.height}px`;
    });
  }

  // Where a box in the window is in the badges' layer (base, its box in the window), in the
  // layer's own pixels: the wireframe's at its own size, which a desktop's beside the spec shows
  // smaller (fermata.css's --fm-zoom on the wireframe and the layer alike, on screen only). So the
  // badges and boxes stand where they would on the wireframe at its own size, and stay there
  // printed.
  const zoomOf = (s) => parseFloat(getComputedStyle(s.layer).zoom) || 1;
  // A badge's size in the layer, as fermata.css draws it: BADGE, or more on a wireframe shown at
  // `zoom` of its size, so it is at least 16px across in the window (16.5: rounding stays above).
  const badgeSize = (zoom) => BADGE * Math.max(1, 16.5 / (BADGE * zoom));
  function inLayer(s, base) {
    const k = zoomOf(s);
    return (r) => ({
      left: (r.left - base.left) / k, top: (r.top - base.top) / k, right: (r.right - base.left) / k, bottom: (r.bottom - base.top) / k,
      width: r.width / k, height: r.height / k,
    });
  }

  // ---------- a part picked: its badge, or its number in the table, pressed ----------

  // Picks part n of a screen, or none (null). Its row's number and its badge get a ring; the boxes
  // around its elements come as the badges are placed (placeBadges), so they follow the screen.
  function pick(s, n) {
    s.pick = n;
    markPick(s);
    s.schedule();
  }

  // The rings, and the block in the spec on a ground of its own: the part picked's, and the
  // screen's own (its id ringed) while the talk box is the screen's.
  function markPick(s) {
    for (const row of s.spec.querySelectorAll(".fm-table .fm-row[data-row]")) row.classList.toggle("is-picked", row.getAttribute("data-row") === s.pick);
    for (const [n, badge] of s.badges || []) badge.classList.toggle("is-picked", n === s.pick);
    const own = Boolean(island) && island.place.screen === s.id && island.place.part == null && !island.place.add;
    for (const el of s.spec.querySelectorAll(".fm-own, .fm-head .fm-id")) el.classList.toggle("is-picked", own);
  }

  // A badge pressed picks its part and brings its row into view; a number in the table picks its
  // part and brings the part into view on the wireframe. Either opens the talk box for it, and the
  // screen's id for the screen; a number to add (dashed) for it. The number picked already, pressed
  // again, lets it go and closes the box; so does Esc, unless it ends a change to a text. A number
  // in the table and the screen's id, in focus, are pressed with Enter or Space too (opensTalk).
  // On a screen that takes no notes (canNote) no talk box opens, so its id does nothing.
  // Not in look mode: nothing there is pressed but the screen's own parts.
  function listenForPicks() {
    document.addEventListener("click", (event) => {
      const s = current;
      const target = event.target instanceof Element ? event.target : null;
      if (!s || !s.spec || !target) return;
      const more = target.closest(".fm-more");
      if (more && s.spec.contains(more)) { showWays(s, more); return; }
      const rest = target.closest(".fm-del-more");
      if (rest && s.spec.contains(rest)) { showGone(s, rest); return; }
      const ask = target.closest(".fm-unsure-go");
      if (ask && s.spec.contains(ask)) { showQuestion(s, ask.getAttribute("data-unsure-part")); return; }
      const grip = target.closest(".fm-island-grip");
      if (grip && s.spec.contains(grip)) { fold(s, !s.folded); return; }
      const fresh = s.layer ? target.closest(".fm-badge.is-new") : null;
      if (fresh && s.layer.contains(fresh)) {
        const place = s.newPlaces.get(fresh);
        if (place) toggleIsland(s, place, place.el ? chainOf(s, place.el) : null);
        return;
      }
      const id = target.closest(".fm-head .fm-id");
      if (id && s.spec.contains(id)) {
        if (!canNote(s.id)) return;
        if (s.pick != null) pick(s, null);
        toggleIsland(s, { screen: s.id });
        return;
      }
      const badge = s.layer ? target.closest(".fm-badge") : null;
      const num = !badge && target.closest(".fm-num");
      const row = num && s.spec.contains(num) ? num.closest(".fm-row[data-row]") : null;
      const n = badge && s.layer.contains(badge) ? badge.textContent : row ? row.getAttribute("data-row") : null;
      if (n != null) pressPart(s, n, Boolean(row));
    });
    document.addEventListener("keydown", (event) => {
      const s = current;
      const el = event.target instanceof Element ? event.target : null;
      if ((event.key === "Enter" || event.key === " ") && el && s && s.spec && s.spec.contains(el) && el.matches(".fm-row-head .fm-num, .fm-head .fm-id")) {
        if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault(); // Space would scroll the page, and neither types in the box it opens
        el.click();
        return;
      }
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || editing) return;
      if (island) { event.preventDefault(); closeIsland(); } else if (current && current.pick != null) pick(current, null);
    });
  }

  // The screen's ways in past the first WAYS, shown where they are for as long as the page is open;
  // the keyboard's focus, on the line that showed them, goes to the first of them.
  function showWays(s, more) {
    const ways = more.closest(".fm-ways");
    waysOpen.add(s.id);
    ways.classList.add("is-open");
    more.setAttribute("aria-expanded", "true");
    const next = ways.querySelector(".fm-way.is-more .fm-way-id");
    if (next && document.activeElement === more) next.focus({ preventScroll: true });
    s.schedule();
  }

  // The rest of what the version took out (goneRest) shown where it is, or put away again.
  function showGone(s, more) {
    const key = more.getAttribute("data-gone");
    const open = !goneOpen.has(key);
    if (open) goneOpen.add(key);
    else goneOpen.delete(key);
    more.closest(".fm-row, .fm-own").classList.toggle("is-unfolded", open);
    more.setAttribute("aria-expanded", String(open));
    more.textContent = open ? T.delLess : T.delMore;
    s.spec.style.removeProperty("--fm-dt"); // a name broken at the column's old width measures short
    fitLabels(s);
    markStuck(s);
  }

  // A press on a place of unsureBar: the box of its first question with no answer yet, or else of
  // its first, in view: the screen's own (n null), or part n's, which stands out for a while and
  // shows on the wireframe, another part picked let go. One the state picked doesn't have shows in
  // the state that does (inStateOf). No talk box opens: the question is answered there.
  function showQuestion(s, n) {
    if (s.folded) fold(s, false);
    const block = n == null ? s.spec.querySelector(".fm-own") : rowOf(s, n);
    const boxes = Array.from(block.querySelectorAll(".fm-note.is-unsure"));
    const open = (group) => places.has(group) && unanswered(places.get(group));
    const box = boxes.find((el) => Array.from(el.querySelectorAll(".fm-choices")).some(open)) || boxes[0];
    const there = inStateOf(s, n, box.closest(".fm-oc"));
    if (there !== s) { showQuestion(there, n); return; }
    if (n == null) { showBlock(s, box, true, 0); return; }
    if (s.pick != null && s.pick !== n) {
      if (island) closeIsland();
      else pick(s, null);
    }
    spotlight(s, n, box);
  }

  // Part n pressed: its badge, its number in the table (row), or, adding a number, its element.
  // Picks it, opens the talk box for it, where the screen takes notes, and shows its row, of a spec
  // folded too; picked already, lets it go.
  function pressPart(s, n, row) {
    if (n === s.pick) {
      if (island) closeIsland();
      else pick(s, null);
      return;
    }
    if (s.folded) fold(s, false);
    if (s.off.has(n)) keepPart(s, n); // its element pressed, adding a number
    pick(s, n);
    if (canNote(s.id)) openIsland({ screen: s.id, part: n });
    showBoth(s, n, row);
  }

  // ---------- a badge under the pointer: its part's row, in a card beside it ----------

  const TIP_GAP = 8;   // from the badge
  const TIP_EDGE = 12; // from the window's edges
  // The classes the page finds a part's number and the texts the user changes by, each with the
  // card's own in its place, so that what looks for them finds the row's only.
  const TIP_CLASSES = { "fm-row-head": "fm-tip-head", "fm-num": "fm-tip-num", "fm-edit": "fm-tip-text" };
  let tip = null;  // the card while it shows: { box, at }, at: where its badge is
  let over = null; // the badge the pointer came onto, whether its card shows or not

  // A mouse or a pen that moves onto a badge shows its part's row in a card: not a finger, nor one
  // that drags, nor for the part picked, whose row is in view, nor while adding a number. A badge
  // that comes under a pointer at rest (a pane scrolled, the page loaded) shows none: the browser
  // sends no move for it. The card goes as the pointer leaves the badge. Pressed, or with Esc, it
  // goes and stays away until the pointer comes onto the badge again.
  function listenForTips() {
    document.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || event.buttons) return;
      const badge = event.target instanceof Element ? event.target.closest(".fm-badge:not(.is-new)") : null;
      if (badge === over) return;
      hideTip();
      over = badge;
      if (badge && !adding && badge.textContent !== current.pick) showTip(current, badge);
    });
    document.addEventListener("pointerout", (event) => {
      if (event.target !== over) return;
      hideTip();
      over = null;
    });
    for (const type of ["pointerdown", "click"]) document.addEventListener(type, () => hideTip(true), true);
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") hideTip(true); }, true);
  }

  // The card of a badge: its part's row as the page has it now, the user's changes included, to
  // read only, so with no undo, choices or line to write in, nor the line that shows the rest of one
  // taken out, and of its attributes the classes alone; none for a number with no row. It is on the
  // window, not on the wireframe: a desktop's
  // shown smaller leaves its text at its own size, and no pane cuts it.
  function showTip(s, badge) {
    const row = rowOf(s, badge.textContent);
    if (!row) return;
    const box = h("div", { class: "fm-tip", "aria-hidden": "true" }, Array.from(row.cloneNode(true).children));
    for (const el of box.querySelectorAll(".fm-undo, .fm-choices, .fm-del-more")) el.remove();
    for (const el of box.querySelectorAll("*")) {
      for (const name of el.getAttributeNames()) if (name !== "class") el.removeAttribute(name);
      for (const [from, to] of Object.entries(TIP_CLASSES)) el.classList.replace(from, to);
    }
    document.body.append(box);
    fitColumn(box);
    tip = { box, at: badge.getBoundingClientRect() };
    placeTip(s);
  }

  // Beside its badge, on the right or else on the left, its number level with the badge's; where
  // the window is too narrow for either, under the badge, or else over it, or, too low for both,
  // where there is more room. All of it in the window, below what stays at the top (the menus, the
  // toolbar). What it has no room for fades out at its bottom (is-clipped).
  function placeTip(s) {
    const { box, at } = tip;
    const { clientWidth, clientHeight } = document.documentElement;
    const top = Math.max(TIP_EDGE, shownIn(paneOf(s, s.stage)).top);
    const right = clientWidth - TIP_EDGE;
    const bottom = clientHeight - TIP_EDGE;
    if (box.offsetWidth > right - TIP_EDGE) box.style.maxWidth = `${right - TIP_EDGE}px`; // 100vw counts a scrollbar in
    const { width, height } = box.getBoundingClientRect();
    let x = at.right + TIP_GAP;
    if (x + width > right) x = at.left - TIP_GAP - width;
    let y;
    let room = bottom - top;
    if (x >= TIP_EDGE) {
      const num = box.querySelector(".fm-tip-num");
      const level = (at.top + at.bottom) / 2 - box.clientTop - num.offsetTop - num.offsetHeight / 2;
      y = Math.max(top, Math.min(bottom - height, level));
    } else {
      x = Math.max(TIP_EDGE, Math.min(right - width, (at.left + at.right - width) / 2));
      const under = bottom - at.bottom - TIP_GAP;
      room = under >= height ? under : Math.max(under, at.top - TIP_GAP - top);
      y = room === under ? at.bottom + TIP_GAP : at.top - TIP_GAP - Math.min(height, room);
    }
    if (height > room) box.style.maxHeight = `${room}px`;
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.classList.toggle("is-clipped", box.scrollHeight > box.clientHeight + 1);
  }

  // Takes the card away: until the pointer moves on its badge, or (stay) until it has left it.
  function hideTip(stay) {
    if (!tip) return;
    tip.box.remove();
    tip = null;
    if (!stay) over = null;
  }

  // Takes it away when its badge isn't where it was any more, or is gone.
  function keepTip() {
    if (!tip) return;
    const { left, top } = over.getBoundingClientRect();
    if (left !== tip.at.left || top !== tip.at.top) hideTip();
  }

  // ---------- outcomes ----------

  // `{key}` in a message is filled from screen.outcome(id, { key: value }); a key with no value stays as it is.
  const PLACEHOLDER = /\{([\p{L}\p{N}_]+)\}/gu;
  function fill(message, values) {
    if (!values || typeof values !== "object") return message;
    return message.replace(PLACEHOLDER, (whole, key) =>
      (Object.prototype.hasOwnProperty.call(values, key) && values[key] != null ? String(values[key]) : whole));
  }

  function runOutcome(s, oid, values) {
    if (s !== current) return;
    const hit = s.outcomes.get(oid);
    if (!hit) {
      console.warn(`fermata: ${s.id} has no outcome "${oid}"`);
      return;
    }
    const { o, siblings } = hit;
    if (s.setting) s.ran.add(o);
    const hasMessage = o.message != null && o.message !== "";
    const message = hasMessage ? fill(String(o.message), values) : "";
    const pressed = !s.setting && (hasActed() || Boolean(window.event)); // the user's, not the screen's own doing
    // A screen the version took out still moves to the others it did; and what the user presses in a
    // step of a replay, to one written since.
    const leaving = Boolean(o.go && (screens.has(o.go) || (isDeletedScreen(s.id) && deletedScreens.has(o.go)) || (replay && pressed && isWritten(o.go))));

    // Outcomes of one item are alternatives: clear the slots the others use.
    for (const other of siblings) {
      if (other === o || other.show == null || other.show === o.show) continue;
      const slot = s.api.el(other.show);
      if (slot) slot.hidden = true;
    }

    const lines = [];
    const slot = o.show != null && !leaving ? s.api.el(o.show) : null;
    if (slot) {
      if (hasMessage) slot.textContent = message;
      slot.hidden = false;
    } else if (hasMessage) {
      lines.push(message);
    }
    if (o.go && !leaving) lines.push(`${o.go} · ${T.missing}`);

    // Run from setup (a screen's own outcome under a state, say), the move waits until this
    // screen is drawn, and goes only if it is still the one showing. In a replay, what the screen does
    // of itself leaves the step where it is, and what the user presses goes to the spec as it is now.
    const move = () => {
      if (leaving && replay) { if (pressed) leaveFor(String(o.go)); return; }
      if (leaving && pressed) pauseWatch();
      if (leaving) go(o.go);
      if (lines.length) toast(lines); // after go(), so it shows on the new screen
    };
    if (leaving && s.setting) setTimeout(() => { if (s === current) move(); });
    else move();
  }

  // Moving to another screen adds a history entry (#S-NN), so Back returns; it opens
  // in its default state. The hash is set first and the screen rendered right away;
  // the hashchange that follows finds the screen already current and does nothing.
  function go(id) {
    if (flowPage) keepFlow();
    if (overview || flowPage || (current && current.id !== id)) setAddress(hashFor(id), true);
    else if (current && readHash().state) setAddress(hashFor(id), false);
    render(id);
  }

  // An unknown state, or the default one spelled out, is rewritten to the plain address.
  function tidyAddress(id, asked) {
    if (!asked || !current || current.id !== id) return;
    const shown = addressState(current.def, current.state);
    if (asked !== shown) setAddress(hashFor(id, shown), false);
  }

  // One toast at a time; a new one replaces the old. Later lines are muted.
  function toast(lines) {
    // On a walk it isn't shown: the walk reports it on the press that caused it.
    if (PRESS) { toasted = lines.join(" · "); return; }
    const s = current;
    const box = s.toastBox;
    box.replaceChildren(...lines.map((line) => h("span", { text: line })));
    box.classList.remove("is-on");
    placeToast(s); // reads its size, which also restarts the fade-in
    box.classList.add("is-on");
    clearTimeout(s.toastTimer);
    s.toastTimer = setTimeout(() => box.classList.remove("is-on"), 2600);
  }

  // The toast is fixed to the window, so it shows even when the device runs past the bottom of its
  // pane, or of the window: 32px above the device's bottom edge when that edge shows (with room
  // for the toast), else 32px above the pane's. Centred on what shows of the device and no wider
  // than it minus 32px, kept inside the window. On a unit with no screen there is no device: 32px
  // above the window's bottom edge, centred on the page.
  function placeToast(s) {
    const box = s.toastBox;
    const frame = box.parentElement.getBoundingClientRect();
    const viewWidth = document.documentElement.clientWidth;
    const viewHeight = document.documentElement.clientHeight;
    const pane = s.stage && paneOf(s, s.stage) === s.stage ? s.stage.getBoundingClientRect() : { left: 0, right: viewWidth, bottom: viewHeight };
    const left = Math.max(frame.left, pane.left);
    const right = Math.min(frame.right, pane.right);
    box.style.maxWidth = `${Math.max(0, right - left - 32)}px`;
    const width = box.offsetWidth;
    const inView = s.stage && frame.bottom <= pane.bottom && frame.bottom - 32 - box.offsetHeight >= 0;
    // Above the talk box, when it is open.
    const above = island ? viewHeight - island.box.getBoundingClientRect().top + 8 : 0;
    box.style.bottom = `${Math.max(viewHeight - (inView ? frame.bottom : pane.bottom) + 32, above)}px`;
    box.style.left = `${Math.min(Math.max(left + (right - left - width) / 2, 16), viewWidth - 16 - width)}px`;
  }

  // ---------- beside the running app: serve.mjs --app and --show ----------

  function metaContent(name) {
    const meta = document.querySelector(`meta[name="${name}"]`);
    return meta ? (meta.getAttribute("content") || "").trim() : "";
  }

  // The app's address for a screen it has today: --app plus `url`, or a `route` that starts with /
  // and has no parameters, as look.mjs --app; null when there is neither, or no app.
  function appAddress(def) {
    if (!app || !listOf(def.source).length) return null;
    const path = typeof def.url === "string" && def.url.startsWith("/") ? def.url
      : typeof def.route === "string" && def.route.startsWith("/") && !ROUTE_PARAM.test(def.route) ? def.route : null;
    return path && app + path;
  }

  // App puts the app in the device in place of the wireframe, its badges, states and toast;
  // the app loads the first time App is picked on the screen, and stays while Spec shows.
  function showView(s, on) {
    if (on && adding) setAdding(false); // the app shows in place of the wireframe
    s.stage.classList.toggle("is-live", on);
    for (const button of s.stage.querySelectorAll(".fm-view")) {
      setCurrent(button, (button.getAttribute("data-view") === "live") === on, "true");
    }
    if (on && !s.liveFrame) {
      s.liveFrame = h("iframe", { class: "fm-live", src: s.appUrl, title: s.def.name || s.id });
      s.frame.append(s.liveFrame);
    }
  }

  // A part the AI asks about, or one whose question is looked for (note, its box: showQuestion): its
  // badge and its row's number stand out for a while, counted from when the page is in view. In a
  // state that has the part, when the one picked doesn't (inStateOf).
  function spotlight(shown, n, note) {
    const s = inStateOf(shown, n, null);
    clearTimeout(s.hotTimer);
    s.hot = n;
    for (const row of s.page.querySelectorAll(".fm-table .fm-row[data-row]")) row.classList.toggle("is-hot", row.getAttribute("data-row") === n);
    if (s.folded) fold(s, false);
    showBoth(s, n, false, note);
    s.schedule(); // the badge, as it is placed, and the part, in view then
    const cool = () => {
      if (s.hot !== n) return;
      if (document.hidden) { document.addEventListener("visibilitychange", cool, { once: true }); return; }
      clearTimeout(s.hotTimer);
      s.hotTimer = setTimeout(() => {
        if (s.hot !== n) return;
        s.hot = null;
        for (const el of s.page.querySelectorAll(".is-hot")) el.classList.remove("is-hot");
        if (s === current) showReading(s);
      }, HOT_MS);
    };
    cool();
  }

  // serve.mjs --show sends { screen, n } to every open page: go there, in the spec as it is now
  // whichever version is on the page, and point at n.
  // A screen this page doesn't have is ignored, unless the next { watch } brings it: a page that
  // opens, or comes back after a break, hears of the last --show first. { watch } says what the
  // spec's files hold now (takeWatch), and { move: address } where this page is from now on
  // (moveTo). serve.mjs --done sends { reload: true }; a memo
  // sent, or an answer --reply gave one, { talk: entry }; --notes or --wait that printed notes,
  // how far the agent has read them, { read: id }. A memo this page knows nothing of, as one sent
  // from another tab, isn't among the notes it read: it reads them again, so the memo waits for
  // an answer here too. Each is done with before the next, as a { watch } waits for its files
  // (queueWatch). In a replay, a { watch } waits for its end, and { screen, n } ends it.
  function follow(path) {
    const events = new EventSource(watchState ? `${path}?key=${encodeURIComponent(watchState.key)}` : path);
    // After reloading for --done, the server sends its last --show again, as to any page that
    // opens: the page that reloaded skips it once and stays on its screen.
    let skip = null;
    try { skip = sessionStorage.getItem(RELOADED); sessionStorage.removeItem(RELOADED); } catch (err) { /* no skip */ }
    // Back after a break, the page may have missed answers and what the agent read: it reads the
    // notes and the talk again.
    let opened = false;
    events.onopen = () => {
      if (opened && NOTES_ON) {
        if (notesUrl) loadSent();
        if (talkUrl) loadTalk();
      }
      if (opened && watchState) countSteps();
      opened = true;
    };
    const show = ({ screen: id, n }) => keepFocus(() => {
      if (watchPending && watchPending.screen === id) setWatch(watchOn, null);
      if (!atLatest()) {
        useVersion(versionsData.current.version);
        syncNav();
        go(id);
      } else if (!current || current.id !== id) go(id);
      if (n != null && n !== "") spotlight(current, String(n));
    });
    let early = null; // a { screen, n } of a screen this page doesn't have yet
    const onEvent = async (event) => {
      let ask = null;
      try { ask = JSON.parse(event.data); } catch (err) { return; }
      if (reloading) return;
      if (ask && ask.reload === true) { reloadForNotes(event.lastEventId); return; }
      if (ask && typeof ask.move === "string") { moveTo(ask.move, event.lastEventId); return; }
      if (ask && ask.watch && typeof ask.watch === "object") {
        if (replay && ask.watch.runtime === watchState.runtime) { replay.deferred = ask.watch; return; }
        const asked = early;
        early = null;
        await takeWatch(ask.watch, event.lastEventId);
        if (asked && liveScreens.has(asked.screen)) show(asked);
        return;
      }
      if (ask && ask.talk && typeof ask.talk === "object") {
        if (!NOTES_ON) return;
        const id = String(ask.talk.id);
        const known = talk.some((e) => String(e.id) === id) || sent.some((n) => String(n.id) === id);
        takeTalk([ask.talk], false);
        if (!known && notesUrl) loadSent();
        return;
      }
      if (ask && typeof ask.read === "number") { if (NOTES_ON) { takeRead(ask.read); drawTalk(); } return; }
      const skipping = skip;
      skip = null;
      if (skipping && event.lastEventId === skipping) return;
      if (!ask || typeof ask.screen !== "string") return;
      await exitReplay();
      if (liveScreens.has(ask.screen)) show(ask);
      else early = ask;
    };
    events.onmessage = (event) => queueWatch(() => onEvent(event));
  }

  // ---------- Watch: the spec's files as they are written (serve.mjs) ----------

  // serve.mjs says what the spec's files hold, in a meta tag as the page opens (startWatch) and in a
  // { watch } as one of them changes: each file by the SHA-256 of what it holds, index.html's title,
  // and the screens in its order. The page loads those it has otherwise, and none shows before all
  // are there (takeWatch); of one that can't run, it keeps what it had. Then it puts them in place
  // of what it had (putWatched), and shows what changed as far as what the user is doing lets it
  // (showWatched).
  let watchState = null;   // what the page has of them: { url, key, runtime, title, flows, versions, screens, order }; null on a page that doesn't watch
  let watchOn = true;      // Watch is on: the page goes to what changed
  let watchPending = null; // { screen, n, was, texts }: the last change the page didn't go to yet; n: its part's number, or null; was: what the page last showed the screen say, null for a new one, and texts: what stood on it then (textsOn); neither after a reload
  let watchDirty = 0;      // what shows that isn't as written now: 1 the spec, by what other screens say, the overview or the flow page; 2 the screen
  let watchTimer = 0;
  let lastActAt = 0;       // when the user last scrolled, pressed or typed
  let pressedAt = 0;       // when the press under way began, or 0
  let reloading = false;   // the page is on its way out: it loads again, or goes to another address
  let watchQueue = Promise.resolve(); // what is done one after another (queueWatch)
  const stagingByScript = new Map(); // the script of a file being loaded → what it calls, put aside (loadWatched)
  // The files that ran, and those that came and couldn't, by fileKey: none is loaded again. Of one that
  // ran, what it called: flows.js's { list }, versions.js's { meta, snapshots }, a screen's definition.
  const watchedFiles = new Map();
  const watchFailed = new Set();
  const ACT_MS = 4000;       // how long after that the user is still at it
  const WATCH_WAIT_MS = 250; // between two looks at whether they still are
  // sessionStorage: { on, pending }, by the spec's folder, as another spec may come to this address.
  const watchedKey = () => `fermata-watch:${watchState.key.split(".")[0]}`;

  // A manifest as serve.mjs gives it, its screens by id.
  const manifestOf = ({ runtime, title, flows, versions, screens: files, order }) => ({ runtime, title, flows, versions, screens: new Map(Object.entries(files)), order });

  // A file as it was with a hash.
  const fileKey = (name, hash) => `${name}\0${hash}`;
  const fileOf = (id) => `screens/${id}.js`;
  // A manifest's files, each [name, hash].
  const filesIn = ({ flows, versions, screens: files }) => [["flows.js", flows], ["versions.js", versions]]
    .concat(Array.from(files, ([id, hash]) => [fileOf(id), hash])).filter(([, hash]) => hash);

  // One after another, and never two at a time: the server's events, a replay's start and its end.
  function queueWatch(act) {
    watchQueue = watchQueue.then(act).catch((err) => console.error(err));
  }

  // What the page opened with, and Watch as it was in this tab. With no such tag (an earlier
  // serve.mjs), the page doesn't watch.
  function startWatch() {
    try {
      const meta = JSON.parse(metaContent("fermata-watch"));
      if (/^\/(?!\/)/.test(meta.url)) watchState = Object.assign(manifestOf(meta), { url: meta.url, key: meta.key });
    } catch (err) { /* it doesn't */ }
    if (!watchState) return;
    try {
      const { on, pending } = JSON.parse(sessionStorage.getItem(watchedKey()) || "{}");
      watchOn = on !== false;
      if (pending && liveScreens.has(pending.screen)) watchPending = { screen: pending.screen, n: pending.n == null ? null : String(pending.n) };
    } catch (err) { /* on, as at first */ }
    // The files index.html loaded, as loadWatched would have them: a replay starts from these.
    if (liveEntries) watchedFiles.set(fileKey("flows.js", watchState.flows), { list: liveEntries });
    if (versionsData) watchedFiles.set(fileKey("versions.js", watchState.versions), { meta: versionsData, snapshots: new Map(snapshots) });
    for (const [id, hash] of watchState.screens) if (liveScreens.has(id)) watchedFiles.set(fileKey(fileOf(id), hash), liveScreens.get(id));
    listenForWatch();
    listenForSpeeds();
    countSteps();
  }

  // ----- the button -----

  // Watch, after the versions on the line at the top: on or off and, with a change the page didn't
  // go to, its screen.
  function watchButton() {
    if (!watchState) return null;
    const button = h("button", { type: "button", class: "fm-watch-btn" });
    drawWatch(button);
    button.addEventListener("click", () => keepFocus(pressWatch));
    return button;
  }

  function drawWatch(button) {
    button.setAttribute("aria-pressed", String(watchOn));
    button.textContent = watchPending ? `Watch · ${watchPending.screen}` : "Watch";
  }

  // Watch on or off, and the change it names: on its button, and kept for this tab.
  function setWatch(on, pending) {
    watchOn = on;
    watchPending = pending;
    try { sessionStorage.setItem(watchedKey(), JSON.stringify({ on, pending: pending && { screen: pending.screen, n: pending.n } })); } catch (err) { /* on again after a reload */ }
    const button = topLine() && topLine().querySelector(".fm-watch-btn");
    if (button) drawWatch(button);
  }

  function pauseWatch() {
    if (watchState && watchOn) setWatch(false, watchPending);
  }

  // Pressed: off, or on again, and then at once to the change it names, in the spec as it is now.
  function pressWatch() {
    if (replay) { leaveReplay(watchOn ? null : pressWatch, watchOn); return; }
    if (editing) finishEdit(false);
    const change = watchPending;
    if (!watchOn) {
      lastActAt = 0;
      if (!atLatest()) showVersion(versionsData.current.version, diffOn);
    }
    setWatch(!watchOn, change);
    showWatched(watchOn);
  }

  // ----- what the user is doing -----

  const hasActed = () => Date.now() - lastActAt < ACT_MS;
  const isPressing = () => pressedAt > 0 && Date.now() - pressedAt < ACT_MS;
  const hasSelected = () => { const at = window.getSelection(); return Boolean(at) && !at.isCollapsed; };
  // At something that ends if the screen is drawn again under it: changing a text, writing in the
  // talk box, adding a number, in the app (App) or a field of the wireframe, in the middle of a
  // press, or with a text selected: just now, once the screen itself is written anew.
  const holdsPage = () => Boolean(editing || island || adding || (live && current && current.appUrl)
    || (current && current.root && current.root.contains(document.activeElement))) || isPressing() || (hasSelected() && (watchDirty < 2 || hasActed()));
  // Or at something they aren't to be taken from: with a text selected, in a version kept before, or
  // having scrolled, pressed or typed a moment ago.
  const isUserBusy = () => holdsPage() || hasSelected() || !atLatest() || hasActed();

  const MODIFIERS = ["Shift", "Control", "Alt", "AltGraph", "Meta", "CapsLock", "Fn"];
  // What a user presses to go to another screen, the overview or the flow page, besides the wireframe's own parts
  // (runOutcome); Back and a typed address come as a hashchange (below).
  const WAYS_ON = ".fm-tab, .fm-entry, .fm-feature, .fm-card, .fm-doc, .fm-flow-link, .fm-flow-all, .fm-way-id, :is(.fm-overview, .fm-flow-page) [data-screen]";

  // Watch's own buttons: a press on one is no sign of the user being at something else.
  const WATCH_TOOLS = ".fm-watch-btn, .fm-replay-open, .fm-replay-bar, .fm-replay-menu";

  function listenForWatch() {
    const onTools = (event) => event.target instanceof Element && Boolean(event.target.closest(WATCH_TOOLS));
    const act = (event) => {
      if (!event.isTrusted) return;
      if (event.type === "pointerdown") pressedAt = Date.now();
      if (event.type === "keydown" && MODIFIERS.includes(event.key)) return;
      if (onTools(event)) return;
      lastActAt = Date.now();
      // What the cursor was drawing is all there at once, before what was pressed hears of it.
      if (!replay && current) finishActing(current);
    };
    for (const type of ["wheel", "touchmove", "pointerdown", "keydown"]) window.addEventListener(type, act, { capture: true, passive: true });
    // The click comes right after the release: until then, the press is under way.
    for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, () => setTimeout(() => { pressedAt = 0; }), true);
    window.addEventListener("click", (event) => { if (onTools(event)) pressedAt = 0; }, true); // over, as its button hears of it
    // The user goes their own way, and Watch is off; not with a key held, which opens a link
    // elsewhere, nor at a screen that isn't written yet. From a replay, they go there in the spec as it
    // is now.
    document.addEventListener("click", (event) => {
      const way = event.target instanceof Element ? event.target.closest(WAYS_ON) : null;
      if (!way || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (replay) {
        if (way.matches(".is-missing") && !isWritten(way.getAttribute("data-screen"))) return; // it says so
        event.preventDefault();
        event.stopPropagation();
        leaveBy(way);
        return;
      }
      if (!way.hasAttribute("data-screen") || defOf(way.getAttribute("data-screen"))) pauseWatch();
    }, true);
    // In a replay Esc closes it, before it lets a part picked go (listenForPicks), and with the focus in
    // its bar the arrows go a step back and on.
    window.addEventListener("keydown", (event) => {
      if (!replay || event.isComposing || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const by = event.target instanceof Element && event.target.closest(".fm-replay-bar") ? { ArrowLeft: -1, ArrowRight: 1 }[event.key] : 0;
      if (by) keepFocus(() => stepReplay(by));
      else if (event.key === "Escape" && !more && !verMenu && !speedMenu) closeReplay();
      else return;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  // Does what may draw the page again with no press of the user's. What had the keyboard's focus, a
  // control in the menus or a number in the spec, gives it to what took its place, if its screen is
  // still the one on the page.
  const FOCUSED = ":is(.fm-tabs, .fm-entries, .fm-flows, .fm-flow-page) :is(a, button), .fm-spec :is(.fm-num, .fm-id)";
  const TOLD_BY = ["data-screen", "data-entry", "data-feature", "data-side", "data-part", "data-outcome", "data-type", "data-to"]; // which of its like it is
  function keepFocus(act) {
    const over = [more, verMenu].find((open) => open && open.box.contains(document.activeElement));
    const at = over ? over.button : document.activeElement;
    const like = at && at.matches(FOCUSED) ? [
      at.closest("[data-row]") && `[data-row="${CSS.escape(at.closest("[data-row]").getAttribute("data-row"))}"]`,
      `.${at.classList[0]}${TOLD_BY.filter((name) => at.hasAttribute(name)).map((name) => `[${name}="${CSS.escape(at.getAttribute(name))}"]`).join("")}`,
    ].filter(Boolean).join(" ") : null;
    const screen = like && at.closest(".fm-spec") ? current.id : null;
    act();
    if (!like || at.isConnected || document.activeElement !== document.body || (screen !== null && !(current && current.id === screen))) return;
    const again = document.querySelector(like);
    if (again) again.focus({ preventScroll: true });
  }

  // ----- the files -----

  // What the spec's files hold now. Those the page has otherwise are loaded, then put in place of
  // what it had, together. One that came and couldn't run isn't asked for again until it changes;
  // one that didn't come is, as serve.mjs next says what is there. Another runtime/ loads the page
  // again.
  async function takeWatch(manifest, lastId) {
    const have = watchState;
    if (!have) return;
    const next = manifestOf(manifest);
    if (next.runtime !== have.runtime) { reloadForNotes(lastId); return; }
    const had = new Map(filesIn(have));
    const files = filesIn(next).filter(([name, hash]) => hash !== had.get(name) && !watchFailed.has(fileKey(name, hash)));
    const moved = (have.flows && !next.flows) || (have.versions && !next.versions) || Array.from(have.screens.keys()).some((id) => !next.screens.has(id))
      || next.title !== have.title || next.order.join() !== have.order.join();
    if (!files.length && !moved) return;
    await loadWatched(files);
    const ran = new Map(files.filter(([name, hash]) => watchedFiles.has(fileKey(name, hash))).map(([name, hash]) => [name, watchedFiles.get(fileKey(name, hash))]));
    while (isPressing()) await new Promise((done) => setTimeout(done, 50)); // it ends on what it began on
    if (ran.size || moved) putWatched(next, ran);
  }

  // Runs files as serve.mjs keeps them, each [name, hash], but those it has run before, and keeps what
  // each one calls, put aside by its script meanwhile (stagingByScript), in watchedFiles; or, of one
  // that came and didn't call what it should, or not with what it should, that it can't run
  // (watchFailed). One that didn't come is in neither.
  async function loadWatched(files) {
    const fresh = new Map(files.map(([name, hash]) => [fileKey(name, hash), [name, hash]]));
    await Promise.all(Array.from(fresh, ([key, [name, hash]]) => (watchedFiles.has(key) || watchFailed.has(key) ? null : new Promise((done) => {
      const script = h("script", { src: `${watchState.url}?file=${encodeURIComponent(name)}&hash=${hash}` });
      const box = { flows: null, versions: null, snapshots: new Map(), screens: new Map() };
      const end = (came) => {
        stagingByScript.delete(script);
        script.remove();
        const value = name === "flows.js" ? box.flows
          : name === "versions.js" ? box.versions && { meta: box.versions, snapshots: box.snapshots } : box.screens.get(name);
        if (came && value) watchedFiles.set(key, value);
        else if (came) watchFailed.add(key);
        done();
      };
      stagingByScript.set(script, box);
      script.async = false; // in the order asked for
      script.addEventListener("load", () => end(true));
      script.addEventListener("error", () => end(false));
      document.head.append(script);
    }))));
  }

  // A map's entries in place of another's.
  function refill(map, entriesOf) {
    const all = Array.from(entriesOf);
    map.clear();
    for (const [key, value] of all) map.set(key, value);
  }

  // Puts the files that ran (by name, what each called) in place of what the page had, and takes out
  // what isn't there any more. Gives the screens that are new or say otherwise.
  function putFiles(next, ran) {
    const have = watchState;
    if (ran.has("flows.js") || (have.flows && !next.flows)) {
      liveEntries = next.flows ? ran.get("flows.js").list : null;
      have.flows = next.flows;
    }
    if (ran.has("versions.js") || (have.versions && !next.versions)) {
      const { meta, snapshots: kept } = next.versions ? ran.get("versions.js") : { meta: null, snapshots: [] };
      versionsData = meta;
      refill(snapshots, kept);
      have.versions = next.versions;
    }
    const changed = [];
    for (const [id, hash] of next.screens) {
      if (!ran.has(fileOf(id))) continue;
      const def = ran.get(fileOf(id));
      if (!sameDef(liveScreens.get(id), def)) changed.push(id);
      liveScreens.set(id, def);
      have.screens.set(id, hash);
    }
    // A screen whose id serve.mjs can't say stays as index.html loaded it.
    for (const id of new Set([...have.screens.keys(), ...liveScreens.keys()])) {
      if (next.screens.has(id) || !NOTE_SCREEN.test(id)) continue;
      liveScreens.delete(id);
      have.screens.delete(id);
    }
    refill(liveScreens, inOrder(liveScreens, next.order));
    have.order = next.order;
    if (next.title !== have.title && next.title && next.title !== document.title.trim()) retitle(next.title);
    have.title = next.title;
    openCache = null;
    return changed;
  }

  // The screens of a map, those in `order` first.
  const inOrder = (map, order) => new Map(order.filter((id) => map.has(id)).concat(Array.from(map.keys())).map((id) => [id, map.get(id)]));

  // Puts them there, and what hangs on them: a page on the latest version stays on it, and what is
  // selected in the navigation stays so (useEntries). Then the change to go to: the one screen that
  // is new or says otherwise, none when more than one does or one went, and the first part of it that
  // does (changedPart).
  function putWatched(next, ran) {
    const was = new Map(liveScreens);
    const latest = atLatest();
    const { versions } = watchState;
    const entry = entries && entries[entryIndex];
    const feature = entry && entry.features[featureIndex];
    const spec = current && !watchDirty ? renderSpec(current.id, current.def).outerHTML : "";
    const changed = putFiles(next, ran);

    putVersion(latest ? null : atVersion);
    if (current) current.version = atVersion;
    if (current && entries) {
      const { name, features } = entries[entryIndex];
      if (!entry || entry.name !== name) pickFlow(current.id, true);
      else if (!feature || !features[featureIndex] || features[featureIndex].name !== feature.name) pickFeature(current.id);
    }

    const def = current && defOf(current.id);
    if (current && (!def || versions !== watchState.versions || (def !== current.def && !sameDef(current.def, def)))) watchDirty = 2;
    else if (current ? !watchDirty && renderSpec(current.id, current.def).outerHTML !== spec : overview && renderOverview().outerHTML !== overview.outerHTML) watchDirty = 1;
    else if (flowPage) watchDirty = 1; // whatever changed: its previews are in shadow roots, so there is no comparing it
    moveAdds();
    if (island) drawHead();
    if (changed.length === 1 && Array.from(was.keys()).every((id) => liveScreens.has(id))) {
      const [screen] = changed;
      // Of more changes than one since the page showed it, all are drawn: from what it said first.
      const { was: first, texts } = watchPending && watchPending.screen === screen && watchPending.was !== undefined ? watchPending
        : { was: was.get(screen) || null, texts: textsOn(current) };
      setWatch(watchOn, { screen, n: changedPart(was.get(screen), liveScreens.get(screen)), was: first, texts });
    } else if (watchPending && !liveScreens.has(watchPending.screen)) setWatch(watchOn, null);
    keepFocus(() => { syncNav(); showWatched(false); });
    if (current) current.schedule(); // the menus may be higher or lower now
    seeSteps(2); // what was there before, and this
  }

  // Whether a file says of its screen what it did before. What its setup does may hang on the rest of
  // the file, so with one it never counts as the same.
  function sameDef(was, now) {
    if (!was || typeof now.setup === "function") return false;
    const text = (def) => JSON.stringify(def, (key, value) => (typeof value === "function" ? String(value) : value));
    return text(was) === text(now);
  }

  // The numbers on the elements of a screen's html, in order.
  const numbersIn = (def) => Array.from(new Set(Array.from(htmlOf(def).querySelectorAll("[data-n]"), (el) => el.getAttribute("data-n")))).sort(byNumber);

  // The first numbered part of a screen that is new or says otherwise: by its row, else by its
  // elements. null with none, and for a screen that wasn't there.
  function changedPart(was, now) {
    if (!was) return null;
    const a = was.items || {};
    const b = now.items || {};
    return sortedKeys(b).find((n) => JSON.stringify(a[n]) !== JSON.stringify(b[n]))
      || numbersIn(now).find((n) => partHtml(was, n) !== partHtml(now, n)) || null;
  }

  // Another title for the spec: the notes not sent, which this browser keeps by it (pageKey), go with
  // it.
  function retitle(title) {
    const mine = readDrafts();
    writeDrafts([]);
    document.title = title;
    storeKey = pageKey("notes");
    writeDrafts(Array.from(new Map(readDrafts().concat(mine).map((n) => [placeKey(n), n])).values()));
    readMarks();
    syncBar();
  }

  // A number to add, not sent, that the spec has on something of its own now: it takes the next one
  // on its screen, with what was written for it, in the order the numbers were, as after a reload
  // (restoreIsland).
  function moveAdds() {
    const box = island && unsentAdd(island.place) ? island.place : null;
    const numbers = (screen) => numbersIn(liveScreens.get(screen) || {});
    const taken = Array.from(unsent.values()).concat(box || []).filter((p) => hasPart(p.screen, p.add.n) || numbers(p.screen).includes(String(p.add.n)));
    for (const p of taken.sort((a, b) => Number(a.add.n) - Number(b.add.n))) {
      const open = island && island.place.add && island.place.screen === p.screen ? [island.place.add.n] : [];
      const now = Object.assign({}, p, { add: Object.assign({}, p.add, { n: nextNumber(p.screen, numbers(p.screen).concat(open)) }) });
      const words = typed.get(placeId(p));
      typed.delete(placeId(p));
      unsent.delete(placeId(p));
      if (p === box) island.place = now;
      else unsent.set(placeId(now), now);
      if (words != null) typed.set(placeId(now), words);
    }
  }

  // ----- what changed, on the page -----

  // Shows what changed, as far as what the user is doing lets it, and looks again until all of it
  // shows. With Watch on, the page goes to the change, once the user isn't busy, or at once when they
  // ask for it (asked). Else it stays where it is: the screen on it is drawn again in place, once
  // nothing there ends by it; one that is gone gives way to the first; and the first ever written
  // takes the place of the empty stage.
  function showWatched(asked) {
    clearTimeout(watchTimer);
    if (reloading) return;
    const first = Boolean(blank);
    if (!screens.size) showBlank();
    else if (watchOn && watchPending && (asked || !isUserBusy())) goToChange();
    else if (!current && !overview && !flowPage) openAddress();
    else if (current && !defOf(current.id)) {
      if (asked || !(editing || island || adding)) { setAddress(hashFor(firstId()), false); render(firstId()); }
    } else if (watchDirty && (asked || !holdsPage())) drawAgain();
    if (first && !blank) restoreIsland();
    if (watchDirty || (watchOn && watchPending)) watchTimer = setTimeout(() => keepFocus(() => showWatched(false)), WATCH_WAIT_MS);
  }

  // To the screen that changed, with no history entry of its own: Back goes to where the user was
  // last on their own. On the page already, it is drawn again in place. Then the cursor draws what
  // changed.
  function goToChange() {
    const { screen, n, was, texts } = watchPending;
    setWatch(watchOn, null);
    if (current && current.id === screen) { if (watchDirty) drawAgain(); } else {
      setAddress(hashFor(screen), false);
      if (pickFlow(screen, true)) buildFlows();
      render(screen);
    }
    if (n != null) spotlight(current, n);
    if (was !== undefined) actLive(current, was, texts);
  }

  // What is on the page drawn again as it is written now, in the state picked, and where it was
  // scrolled and read; the spec alone, when only that says something else.
  function drawAgain() {
    if (overview) { showOverview(); return; }
    if (flowPage) { showFlow(); return; }
    const s = current;
    if (watchDirty === 1) { watchDirty = 0; refreshSpec(); return; }
    const at = scrolledAt(s);
    keepReading(s);
    if (s.pick != null && !hasPart(s.id, s.pick)) s.pick = null;
    render(s.id, s.state);
    tidyAddress(s.id, readHash().state);
    scrollBack(current, at);
    readOn(current);
  }

  // How far what scrolls on the page is scrolled, and a screen drawn since scrolled so.
  const panesOf = ({ page, stage, root, spec }) => [document.documentElement, page, stage, root, spec];
  const scrolledAt = (s) => panesOf(s).map((el) => el && [el.scrollLeft, el.scrollTop]);
  const scrollBack = (s, at) => panesOf(s).forEach((el, i) => { if (el && at[i]) [el.scrollLeft, el.scrollTop] = at[i]; });

  // No screen to show yet, or any more: an empty device, where the first will be.
  function showBlank() {
    if (blank) return;
    hideTip();
    if (editing) finishEdit(false);
    if (island) closeIsland(true);
    if (adding) setAdding(false);
    const page = h("main", { class: "fm-page is-empty" }, h("section", { class: "fm-stage" }, h("div", { class: "fm-device is-phone is-empty" })));
    const old = current ? current.page : overview || flowPage;
    if (current) current.stop();
    if (old) old.replaceWith(page);
    else document.body.append(page);
    if (overview) leaveOverview();
    if (flowPage) leaveFlow();
    current = null;
    blank = page;
    watchDirty = 0;
    markNav();
    markHere(null);
  }

  // ---------- what changed, drawn by a cursor: Watch and Replay ----------

  // As Watch goes to what changed, and as Replay plays a step, a cursor goes to each part that is new
  // or says otherwise in turn (the beats), presses there, and the part shows, its badge and its row
  // with it, its text typed letter by letter. Nothing of the screen or the spec changes for it: what
  // waits for its turn is only clear (WAITS), where it will be and pressed as ever, and a text being
  // typed is clear under a copy of it (startTyping). Each time below is at a speed of 1.
  const WAITS = "fm-stage-wait";
  const TYPING = "fm-stage-typing";
  const GLIDE_MS = [260, 560]; // the least and the most from one to the next, by how far it is
  const GLIDE_PX = 0.8;        // a pixel's
  const CLICK_MS = 120;
  const RING_MS = 260;         // the ring a press leaves
  const TYPE_MS = [220, 760];  // a text's, by how long it is
  const TYPE_CHAR = 40;        // a letter's
  const LEAVE_MS = 260;        // the cursor fades, the last one drawn
  const FULL_PACE = 12;        // of more beats than these, each takes less
  const between = (least, value, most) => Math.min(most, Math.max(least, value));
  // The time since the last frame: a page that drew none for a while goes on from where it was.
  const sinceFrame = (at, now) => between(0, now - at, 100);
  const LETTERS = typeof Intl === "object" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const lettersIn = (text) => (LETTERS ? Array.from(LETTERS.segment(text), (one) => one.segment) : Array.from(text));

  // Whether part n waits for its turn: its badge and its boxes wait with it (placeBadges).
  const isStaged = (s, n) => Boolean(s.staged) && s.staged.parts.has(String(n));

  // ----- what stands on a screen -----

  // What each numbered part of a screen says as it stands, to tell what setup writes otherwise:
  // { id, state, of }, of: by number, a field's value or hint, or a text without the parts in it.
  function textsOn(s) {
    if (!s || !s.root) return null;
    const of = new Map();
    for (const el of s.root.querySelectorAll("[data-n]")) {
      const n = el.getAttribute("data-n");
      of.set(n, `${of.has(n) ? `${of.get(n)}\n` : ""}${saysOf(el)}`);
    }
    return { id: s.id, state: s.state, of };
  }
  function saysOf(el) {
    if (el.matches("input, textarea")) return el.value || el.placeholder || "";
    if (el.localName === "select") return el.selectedOptions[0] ? flat(el.selectedOptions[0].textContent) : "";
    if (!el.querySelector("[data-n]")) return flat(el.textContent);
    const copy = el.cloneNode(true);
    for (const inner of copy.querySelectorAll("[data-n]")) inner.remove();
    return flat(copy.textContent);
  }

  // ----- the beats -----

  // Each { part, target, waits }: target, what the cursor goes to; waits, what shows as it presses;
  // part, the number whose badge comes with it, or null. Both are looked for as they are needed, as
  // the spec (refreshSpec) and the screen (setup) may be drawn again meanwhile.
  const waitsOf = (beat) => beat.waits.flatMap((find) => find()).filter(Boolean);
  const rowShown = (s, n) => { const row = rowOf(s, n); return row && shown(row) ? row : null; };
  const elsOf = (s, n) => (s.root ? s.api.els(n).filter(shown) : []);

  // A new screen's: from an empty device, each of its blocks, a numbered part or what has no number
  // in it or round it, as they are read, with its row; the screen's own block with the first; then
  // the rows of what doesn't show on the wireframe now. Of a unit with no screen, its own block, then
  // each row. What only holds others comes with the first of them (reveal).
  function newBeats(s) {
    const find = (selector) => () => [s.spec.querySelector(selector)];
    const blocks = [];
    const holders = [];
    const walk = (box) => Array.from(box.children, (el) => {
      if (el.matches("[data-n]")) return shown(el);
      if (!shown(el)) return walk(el); // hidden, or a box of no size round some that show
      if (el.querySelector("[data-n]") && walk(el)) holders.push(el);
      else if (el.localName !== "br") blocks.push({ n: null, el });
      return true;
    }).some(Boolean);
    const parts = new Map();
    if (s.root) {
      walk(s.root);
      for (const el of s.root.querySelectorAll("[data-n]")) {
        const n = el.getAttribute("data-n");
        if (!parts.has(n) && shown(el)) parts.set(n, { n, el });
      }
    }
    const beats = [...parts.values(), ...blocks].map((one) => ({ ...one, r: one.el.getBoundingClientRect() }))
      .sort((a, b) => Math.round(a.r.top) - Math.round(b.r.top) || Math.round(a.r.left) - Math.round(b.r.left)
        || (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map(({ n, el }) => (n === null ? { part: null, target: () => el, waits: [() => [el]] }
        : { part: n, target: () => elsOf(s, n)[0], waits: [() => elsOf(s, n), () => [rowShown(s, n)]] }));
    for (const n of sortedKeys(s.def.items || {}).filter((key) => !parts.has(key) && rowShown(s, key))) {
      beats.push({ part: n, target: () => rowOf(s, n).querySelector(".fm-item strong"), waits: [() => [rowShown(s, n)]] });
    }
    if (!s.root || !beats.length) beats.unshift({ part: null, target: () => s.spec.querySelector(".fm-head h1"), waits: [] });
    // The screen's id shows from the start.
    beats[0].waits.push(...[".fm-unsure-bar", ".fm-head-text", ".fm-own > .fm-desc"].map(find));
    const firstRow = beats.find((beat) => beat.part !== null && rowShown(s, beat.part));
    if (firstRow) firstRow.waits.push(find(".fm-table"));
    const all = beats.map(waitsOf);
    for (const el of holders) beats[all.findIndex((waited) => waited.some((one) => el.contains(one)))].waits.push(() => [el]);
    return beats;
  }

  // A changed screen's: its own block, or its title on the wireframe; each part that is new or says
  // otherwise, on the wireframe and then in its row; and each rough place that is new. What didn't
  // change shows all along. texts: what stood on it before (textsOn), or null.
  const OWN_SAYS = ["name", "purpose", "pre", "outcomes", "want", "unsure"];
  function changedBeats(s, was, texts) {
    const now = s.def;
    const beats = [];
    const differs = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
    // A line of the spec that says what it didn't before, typed anew; with none, as when something
    // went, only a press on `el`.
    const addLine = (box, old, el, title) => {
      const line = () => freshLine(box(), old);
      beats.push({ part: null, target: () => title || line() || el(), waits: [() => [title, line()]] });
    };

    const titles = new Set(Array.from(htmlOf(was).querySelectorAll(".wf-title"), (el) => flat(el.textContent)));
    const title = s.root && Array.from(s.root.querySelectorAll(".wf-title")).find((el) => shown(el) && !el.closest("[data-n]") && !el.querySelector("[data-n]") && !titles.has(flat(el.textContent)));
    if (title || OWN_SAYS.some((key) => differs(was[key], now[key]))) {
      addLine(() => s.spec.querySelector(".fm-own"), wordsOf(OWN_SAYS.map((key) => was[key])), () => s.spec.querySelector(".fm-head h1"), title);
    }

    const wasItems = was.items || {};
    const items = now.items || {};
    const before = new Set(numbersIn(was));
    const after = numbersIn(now);
    const standing = typeof now.setup === "function" && texts && texts.id === s.id && texts.state === s.state ? textsOn(s).of : null;
    const isDrawnAnew = (n) => !(hasKey(wasItems, n) || before.has(n)) || partHtml(was, n) !== partHtml(now, n)
      || Boolean(standing && texts.of.has(n) && standing.has(n) && texts.of.get(n) !== standing.get(n));
    const keys = Array.from(new Set(Object.keys(items).concat(after))).sort(byNumber);
    const anew = new Set(keys.filter((n) => elsOf(s, n).length && isDrawnAnew(n)));
    for (const n of keys) {
      const isNewRow = !hasKey(wasItems, n);
      if (anew.has(n)) {
        // One round a part that stays as it was can't wait: that would go with it.
        const els = () => elsOf(s, n).filter((el) => Array.from(el.querySelectorAll("[data-n]")).every((inner) => anew.has(inner.getAttribute("data-n"))));
        beats.push({ part: n, target: () => elsOf(s, n)[0], waits: [els, () => [isNewRow && rowShown(s, n)]] });
        if (isNewRow) continue;
      }
      if (!differs(wasItems[n], items[n]) || !rowShown(s, n)) continue;
      const name = () => rowOf(s, n).querySelector(".fm-item strong");
      if (isNewRow) beats.push({ part: null, target: name, waits: [() => [rowShown(s, n)]] });
      else addLine(() => rowOf(s, n), wordsOf(wasItems[n]), name, null);
    }

    const roughs = new Set(Array.from(htmlOf(was).querySelectorAll(".wf-rough"), (el) => flat(el.textContent)));
    for (const el of s.root ? s.root.querySelectorAll(".wf-rough") : []) {
      if (shown(el) && !el.closest("[data-n]") && !roughs.has(flat(el.textContent))) beats.push({ part: null, target: () => el, waits: [() => [el]] });
    }
    return beats;
  }

  // All that a value of the spec says, each text on a line, without the code places the page leaves
  // out; and the first text in a box of the spec that isn't in it, what a version before said left out.
  function wordsOf(value) {
    const said = [];
    JSON.stringify(value, (key, one) => {
      if (typeof one === "string" || typeof one === "number") said.push(flat(one), flat(String(one).replace(BRACKETED, "")));
      return one;
    });
    return said.join("\n");
  }
  const freshLine = (box, old) => (box ? Array.from(box.querySelectorAll("h1, strong, .fm-line, .fm-when, .fm-msg")) : [])
    .find((el) => shown(el) && !el.closest(".is-ver-del, .fm-ver-was") && flat(el.textContent) && !old.includes(flat(el.textContent)));

  // ----- what waits, and comes -----

  function wait(s, el) {
    s.staged.elements.add(el);
    if (!el.classList.contains(WAITS)) el.classList.add(WAITS); // only then, as the badges are placed anew for it
  }
  function unmark(el, name) {
    el.classList.remove(name);
    if (!el.getAttribute("class")) el.removeAttribute("class");
  }
  // An element that waits, and what it is in, which would hide it.
  function reveal(s, el) {
    for (const at of Array.from(s.staged.elements)) {
      if (!at.contains(el)) continue;
      unmark(at, WAITS);
      s.staged.elements.delete(at);
    }
  }
  function showPartBadge(s, n) {
    if (n === null || !s.staged.parts.delete(n)) return;
    const badge = s.badges && s.badges.get(n);
    if (badge) badge.classList.remove(WAITS);
    s.schedule(); // and its boxes
  }

  // What is still to come waits, where the spec or the screen was drawn again too; a text being typed
  // that is gone with it is over.
  function restage(s) {
    const a = s.acting;
    if (!a) return;
    if (s.staged.typing) {
      if (s.staged.typing.el.isConnected && s.staged.typing.copy.isConnected) placeTyping(s);
      else endTyping(s);
    }
    for (const beat of a.beats.slice(a.phase === "glide" ? a.at : a.at + 1)) for (const el of waitsOf(beat)) wait(s, el);
  }

  // ----- the cursor -----

  // Draws on a screen what it says that it didn't before (was: its definition then, null for a new
  // one; texts: what stood on it, or null), from here on by its clock (advance). null with nothing to
  // draw, or where no one sees it move.
  function actOnScreen(s, was, texts) {
    if (LOOK || printing || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
    const beats = was ? changedBeats(s, was, texts) : newBeats(s);
    if (!beats.length) return null;
    stopActing(s);
    const ring = h("span", { class: "fm-actor-ring" });
    const cursor = h("span", { class: "fm-actor-cursor" }, svg("svg", { viewBox: "0 0 20 20", width: 20, height: 20 },
      svg("path", { d: "M3 2v14.2l3.9-3.5 2.4 5.5 2.7-1.2-2.4-5.3 5.2-.4z" })));
    s.staged = { parts: new Set(beats.map(({ part }) => part).filter((n) => n !== null)), elements: new Set(), typing: null };
    s.acting = {
      beats, at: 0, phase: "glide", spent: 0, lasts: 0, pace: Math.max(0.75, Math.min(1, FULL_PACE / beats.length)),
      el: null, way: null, x: null, y: 0, from: null, to: null, ringAt: null, ringFor: RING_MS, raf: 0,
      due: s.due, // the part that stands out (showBoth), in view once all is drawn
      box: h("div", { class: "fm-actor", "aria-hidden": "true" }, ring, cursor), ring, cursor,
    };
    s.due = null;
    s.page.classList.add("is-acting");
    restage(s);
    startBeat(s);
    drawActor(s, 0);
    document.body.append(s.acting.box);
    s.schedule();
    return s.acting;
  }

  // The same with a clock of its own, a frame at a time.
  function actLive(s, was, texts) {
    const a = actOnScreen(s, was, texts);
    if (!a) return;
    let at = performance.now();
    const tick = (now) => {
      if (s.acting !== a) return;
      const ms = sinceFrame(at, now);
      at = now;
      if (advance(s, ms)) a.raf = requestAnimationFrame(tick);
    };
    a.raf = requestAnimationFrame(tick);
  }

  // Ends it: all of the screen shows, as it is, and the cursor is gone (stopActing); on a screen that
  // stays, with its boxes and its samples' shading (finishActing).
  function stopActing(s) {
    if (!s.acting) return;
    cancelAnimationFrame(s.acting.raf);
    endTyping(s);
    for (const el of s.staged.elements) unmark(el, WAITS);
    for (const badge of s.badges ? s.badges.values() : []) badge.classList.remove(WAITS);
    s.acting.box.remove();
    s.page.classList.remove("is-acting");
    s.acting = null;
    s.staged = null;
  }
  function finishActing(s) {
    if (!s.acting) return;
    stopActing(s);
    s.schedule();
  }

  // As much further as `ms` takes it. Whether there is more.
  function advance(s, ms) {
    const a = s.acting;
    a.ringFor += ms;
    let left = ms;
    while (left >= a.lasts - a.spent) {
      left -= a.lasts - a.spent;
      a.spent = a.lasts;
      drawActor(s, 0);
      if (!nextPhase(s)) return false;
    }
    a.spent += left;
    drawActor(s, ms);
    return true;
  }

  // A beat: the cursor goes there (glide), presses (click), and a text is typed (type); after the
  // last, the cursor fades (leave).
  function nextPhase(s) {
    const a = s.acting;
    a.spent = 0;
    if (a.phase === "leave") {
      finishActing(s);
      s.due = a.due == null ? null : a.due;
      return false;
    }
    if (a.phase === "glide") {
      a.phase = "click";
      a.lasts = CLICK_MS * a.pace;
      clickBeat(s, a.beats[a.at]);
      return true;
    }
    if (a.phase === "click" && s.staged.typing) {
      a.phase = "type";
      a.lasts = between(TYPE_MS[0], s.staged.typing.letters.length * TYPE_CHAR, TYPE_MS[1]) * a.pace;
      return true;
    }
    endTyping(s);
    showPartBadge(s, a.beats[a.at].part);
    a.at += 1;
    if (a.at < a.beats.length) startBeat(s);
    else { a.phase = "leave"; a.lasts = LEAVE_MS; }
    return true;
  }

  // Off to the next, in view by the time the cursor is there. The first time, from near it.
  function startBeat(s) {
    const a = s.acting;
    a.phase = "glide";
    a.el = a.beats[a.at].target() || null;
    if (!a.el || !shown(a.el)) { a.el = null; a.lasts = 0; return; } // gone meanwhile
    const spot = spotOn(a.el);
    a.way = wayTo(s, a.el);
    a.to = landing(a);
    const isFirst = a.x === null;
    if (isFirst) {
      a.x = between(0, a.to.x + 56, window.innerWidth - 24);
      a.y = between(0, a.to.y + 44, window.innerHeight - 24);
    }
    a.from = { x: a.x, y: a.y };
    a.lasts = (isFirst ? GLIDE_MS[0] : between(GLIDE_MS[0], Math.hypot(spot.x - a.x, spot.y - a.y) * GLIDE_PX, GLIDE_MS[1])) * a.pace;
  }

  // Where the cursor presses an element: near where its text starts.
  function spotOn(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + Math.min(r.width / 2, 28), y: r.top + Math.min(r.height / 2 + 4, 32) };
  }

  // The same where it will be once its pane is scrolled.
  function landing({ el, way }) {
    const { x, y } = spotOn(el);
    return way ? { x: x - way.to[0] + way.pane.scrollLeft, y: y - way.to[1] + way.pane.scrollTop } : { x, y };
  }

  // How its pane scrolls to have what the cursor goes to in view, only as far as it takes, as the cursor
  // goes there: { pane, from, to }, each [left, top]. null when it shows, or will where the pane is on
  // its way already (movePane).
  function wayTo(s, el) {
    const inSpec = s.spec.contains(el);
    if (inSpec && s.folded) return null;
    const pane = paneOf(s, inSpec ? s.spec : s.stage);
    const view = shownIn(pane);
    const row = inSpec && el.closest(".fm-table > .fm-row");
    const head = row && row.firstElementChild;
    const over = head && !head.contains(el) ? head.getBoundingClientRect().height : 0;
    const at = goingTo(s, pane);
    const down = at.top - pane.scrollTop;
    const along = at.left - pane.scrollLeft;
    const r = el.getBoundingClientRect();
    const by = [!inSpec && s.layout === "under" ? shiftFor(r.left - along, r.right - along, view.left, view.right) : 0,
      shiftFor(r.top - down, r.bottom - down, view.top + over, view.bottom)];
    if (!by[0] && !by[1]) return null;
    s.going.delete(pane);
    return {
      pane, from: [pane.scrollLeft, pane.scrollTop],
      to: [between(0, at.left + by[0], pane.scrollWidth - pane.clientWidth), between(0, at.top + by[1], pane.scrollHeight - pane.clientHeight)],
    };
  }

  // Pressed: what waited for it shows, its text typed when it came with it.
  function clickBeat(s, beat) {
    const a = s.acting;
    const waited = waitsOf(beat);
    for (const el of waited) reveal(s, el);
    if (a.el) {
      a.ringAt = { x: a.x, y: a.y };
      a.ringFor = 0;
      if (waited.some((el) => el.contains(a.el))) startTyping(s, a.el);
    }
    if (!s.staged.typing) showPartBadge(s, beat.part);
  }

  // The cursor as it is now: on its way, a little off the straight line, to where its target is at
  // this frame, whatever else scrolled, its pane scrolling along; smaller as it presses; and under the
  // letter being typed.
  function drawActor(s, ms) {
    const a = s.acting;
    const t = a.lasts ? Math.min(1, a.spent / a.lasts) : 1;
    let size = 1;
    if (a.phase === "glide" && a.el) {
      if (!a.el.isConnected) a.el = a.beats[a.at].target() || a.el;
      const along = 1 - (1 - t) ** 3;
      if (a.way) [a.way.pane.scrollLeft, a.way.pane.scrollTop] = [0, 1].map((i) => a.way.from[i] + (a.way.to[i] - a.way.from[i]) * along);
      if (shown(a.el)) a.to = landing(a);
      const dx = a.to.x - a.from.x;
      const dy = a.to.y - a.from.y;
      const far = Math.hypot(dx, dy);
      const bow = far ? (Math.min(14, far * 0.08) * 4 * along * (1 - along)) / far : 0;
      a.x = a.from.x + dx * along + dy * bow;
      a.y = a.from.y + dy * along - dx * bow;
    } else if (a.phase === "click") {
      size = 1 - 0.12 * Math.sin(Math.PI * t);
    } else if (a.phase === "type" && s.staged.typing) {
      const { letters, said, caret } = s.staged.typing;
      const text = letters.slice(0, Math.floor(letters.length * t)).join("");
      if (said.textContent !== text) said.textContent = text;
      placeTyping(s);
      const r = caret.getBoundingClientRect();
      const near = 1 - Math.exp(-ms / 30);
      a.x += (r.right + 8 - a.x) * near;
      a.y += (r.bottom + 1 - a.y) * near;
    }
    a.cursor.style.transform = `translate3d(${a.x}px, ${a.y}px, 0) scale(${size})`;
    a.cursor.style.opacity = a.phase === "leave" ? String(1 - t) : "";
    const ring = Math.min(1, a.ringFor / RING_MS);
    a.ring.hidden = ring === 1;
    if (ring < 1) {
      a.ring.style.transform = `translate3d(${a.ringAt.x}px, ${a.ringAt.y}px, 0) scale(${0.4 + 0.9 * ring})`;
      a.ring.style.opacity = String(0.6 * (1 - ring));
    }
  }

  // ----- a text, typed -----

  // How a text is typed: { box, look, letters, hint, kind }, box: the element it stands in; look: the
  // one whose letters it has; hint: whether it is a field's. null for what just shows: a list, a part
  // with parts or controls in it, a text with more than one place.
  const TYPED_IN = /^(text|search|email|tel|url|password|number)$/;
  const isInline = (el) => getComputedStyle(el).display.startsWith("inline");
  const onlyKid = (el) => (el.childElementCount === 1 && !Array.from(el.childNodes).some((node) => node.nodeType === 3 && node.data.trim()) ? el.firstElementChild : null);
  function typingOf(el) {
    const typed = (box, look, text, hint, kind) => (text ? { box, look, letters: lettersIn(text), hint, kind } : null);
    if (el.localName === "input") {
      if (!TYPED_IN.test(el.type)) return null;
      const value = el.type === "password" ? "•".repeat(Array.from(el.value).length) : el.value;
      return typed(el, el, value || el.placeholder, !value, "line");
    }
    if (el.localName === "textarea") return typed(el, el, el.value || el.placeholder, !el.value, "lines");
    if (el.localName === "select") return typed(el, el, saysOf(el), false, "line");
    const text = flat(el.innerText);
    if (!text || el.matches("ul, ol, table, .wf-list") || el.querySelector("[data-n], input, select, textarea, button, img, svg, table, ul, ol, br")) return null;
    let box = el;
    for (let kid = onlyKid(box); kid && !isInline(kid); kid = onlyKid(box)) box = kid;
    if (Array.from(box.querySelectorAll("*")).some((kid) => shown(kid) && !isInline(kid))) return null;
    if (/flex|grid/.test(getComputedStyle(box).display) && box.childElementCount && !onlyKid(box)) return null;
    // One that runs on in its line, broken over two or more, has the box of the block it fills.
    while (isInline(box) && box.getClientRects().length > 1 && flat(box.parentElement.innerText) === text) box = box.parentElement;
    if (isInline(box) && box.getClientRects().length > 1) return null;
    let look = box;
    for (let kid = onlyKid(look); kid; kid = onlyKid(look)) look = kid;
    return typed(box, look, text, false, "text");
  }

  // Types it in a copy over it, which has its place, its letters and its lines: in the badges' layer
  // for the wireframe, so it is as large as that shows and scrolls with it (inLayer), and in the spec
  // for its texts. The text itself is clear meanwhile.
  const LOOKS = ["fontFamily", "fontSize", "fontStyle", "fontWeight", "fontStretch", "fontVariantNumeric", "letterSpacing", "wordSpacing", "lineHeight"];
  const SETS = ["textAlign", "textIndent", "wordBreak", "overflowWrap", "whiteSpace"];
  function startTyping(s, el) {
    const how = typingOf(el);
    if (!how) return;
    const { box, look, letters, hint, kind } = how;
    const said = h("span");
    const caret = h("span", { class: "fm-actor-caret" });
    const line = h("span", { class: "fm-actor-line" }, said, caret);
    const copy = h("div", { class: "fm-actor-type", "aria-hidden": "true" }, line);
    const style = getComputedStyle(box);
    const letter = getComputedStyle(look);
    for (const name of LOOKS) copy.style[name] = letter[name];
    for (const name of SETS) copy.style[name] = style[name];
    for (const side of ["Top", "Right", "Bottom", "Left"]) copy.style[`padding${side}`] = `${parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`])}px`;
    copy.style.color = hint ? getComputedStyle(box, "::placeholder").color : letter.color;
    if (!hint && letter.textDecorationLine !== "none") said.style.textDecoration = letter.textDecoration;
    const isRow = kind === "text" && /flex/.test(style.display) && /^row/.test(style.flexDirection);
    const isCentred = kind === "line" || box.localName === "button" || isInline(box);
    copy.style.alignItems = isRow ? style.alignItems : isCentred ? "center" : "flex-start";
    if (isRow) { copy.style.justifyContent = style.justifyContent; line.style.flex = "0 1 auto"; }
    if (kind === "line" || (kind === "text" && isOneLine(box))) copy.style.whiteSpace = "pre"; // no rounding breaks it
    if (kind === "lines") copy.style.whiteSpace = "pre-wrap";
    s.staged.typing = { el: box, copy, said, caret, letters, tall: isInline(box) && box.localName !== "button" && kind === "text" };
    box.classList.add(TYPING);
    (s.root && s.root.contains(box) ? s.layer : s.spec).append(copy);
    placeTyping(s);
  }

  function isOneLine(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width && r.height);
    return rects.length > 0 && Math.max(...rects.map((r) => r.bottom)) - Math.min(...rects.map((r) => r.top)) < 1.6 * rects[0].height;
  }

  // The copy where its text is now.
  function placeTyping(s) {
    const { el, copy, tall } = s.staged.typing;
    const r = el.getBoundingClientRect();
    let at = null;
    if (copy.parentElement === s.spec) {
      const base = s.spec.getBoundingClientRect();
      at = { left: r.left - base.left - s.spec.clientLeft + s.spec.scrollLeft, top: r.top - base.top - s.spec.clientTop + s.spec.scrollTop, width: r.width, height: r.height };
    } else at = inLayer(s, s.layer.getBoundingClientRect())(r);
    for (const side of ["left", "top", "width", "height"]) copy.style[side] = `${at[side]}px`;
    if (tall) copy.style.lineHeight = `${at.height}px`; // a text in a line is as tall as its letters
  }

  function endTyping(s) {
    const { typing } = s.staged;
    if (!typing) return;
    s.staged.typing = null;
    typing.copy.remove();
    unmark(typing.el, TYPING);
    if (s.root && s === current) paintSamples(s);
  }

  // ---------- Replay: the steps the spec went through (serve.mjs), one after another ----------

  // serve.mjs keeps each step the spec went through, as the manifest it told the pages then, and has
  // them when it is started again. Once there are two, a button beside Watch shows them in turn
  // (openReplay), each as the spec was then (replayFrames), in place of the spec as it is now, which is
  // put back as it ends (exitReplay). No file of a step before is asked for until that button is pressed.
  let replay = null;      // while it shows: { frames, at, playing, speed, saved, deferred }, and its clock's { raf, spent, rested, lasts, acted, over } (timeReplay); saved: what it took the place of (putBack), deferred: the last { watch } that came meanwhile
  let replayOpens = false; // its frames are on their way
  let stepCount = 0;      // how many steps there are, as far as the page knows
  const REPLAY_MS = 2000; // a step's least, at a speed of 1
  const REPLAY_REST = 1100; // and what it stays for once all of it is drawn
  const REPLAY_SPEEDS = [0.5, 0.75, 1, 1.5, 2];
  const REPLAY_SPEED = "fermata-replay-speed"; // sessionStorage: the one picked in this tab

  // ----- its button, and its bar -----

  function countSteps() {
    fetch(`${watchState.url}?steps=1`, { cache: "no-store" })
      .then((reply) => (reply.ok ? reply.json() : null))
      .then((body) => { if (body && Array.isArray(body.steps)) seeSteps(body.steps.length); })
      .catch(() => { /* counted as the page is told of another */ });
  }

  function seeSteps(count) {
    if (count <= stepCount) return;
    stepCount = count;
    if (!replay) drawReplay();
  }

  // After Watch on the line at the top: the button, once there are two steps to show, or in a replay its
  // bar.
  function replayControl() {
    if (!watchState || (!replay && stepCount < 2)) return null;
    const button = (name, says, text, press, props) => {
      const el = h("button", { type: "button", class: `fm-replay-${name}`, title: says, "aria-label": says, text, ...props });
      el.addEventListener("click", () => keepFocus(press));
      return el;
    };
    if (!replay) return button("open", T.replay, "▶", openReplay);
    const { at, frames, playing, speed } = replay;
    const toggleSpeeds = () => { if (speedMenu) closeSpeedMenu(true); else openSpeedMenu(speedButton); };
    const speedButton = button("speed", T.speed, `${speed}×`, toggleSpeeds, { "aria-haspopup": "listbox", "aria-expanded": String(Boolean(speedMenu)), "aria-controls": SPEED_MENU_ID });
    speedButton.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      toggleSpeeds();
    });
    if (speedMenu) speedMenu.button = speedButton; // in place of the one its list was opened from
    return h("div", { class: "fm-replay-bar", role: "group", "aria-label": T.replay },
      button("play", playing ? T.pause : T.play, playing ? "⏸" : "▶", playReplay),
      // Not disabled at either end, which would take the keyboard's focus away.
      button("prev", T.prevStep, "‹", () => stepReplay(-1), { "aria-disabled": String(at <= 0) }),
      h("span", { class: "fm-replay-step", text: `${at + 1}/${frames.length}` }),
      button("next", T.nextStep, "›", () => stepReplay(1), { "aria-disabled": String(at >= frames.length - 1) }),
      speedButton,
      button("close", T.close, "×", closeReplay));
  }

  // Draws it again, when the line it is on isn't.
  function drawReplay() {
    const watch = topLine() && topLine().querySelector(".fm-watch-btn");
    if (!watch) return;
    keepFocus(() => {
      const old = topLine().querySelector(".fm-replay-open, .fm-replay-bar");
      if (old) old.remove();
      watch.after(...[replayControl()].filter(Boolean));
    });
    placeSpeedMenu();
  }

  // ----- the list of speeds its button opens -----

  const SPEED_MENU_ID = "fm-replay-menu";
  const SPEED_EDGE = 8; // its least distance from the window's sides
  let speedMenu = null; // while it is open: { box, button, middle }, middle: that of its button, as it was placed

  // Under its button, pointing at it; on the body, as the line at the top scrolls sideways and would cut
  // it. The slowest first, the one it plays at marked and focused. The arrows, Home and End go from one
  // to another; one pressed is how fast it plays from the next frame on, and the focus goes back to the
  // button. The replay plays on all the while, and the list stays from step to step, under the button of
  // the bar drawn anew (replayControl).
  function openSpeedMenu(button) {
    closeMore();
    closeVerMenu();
    const box = h("div", { class: "fm-replay-menu", id: SPEED_MENU_ID, role: "listbox", "aria-label": T.speed }, REPLAY_SPEEDS.map((speed) => {
      const on = speed === replay.speed;
      return h("button", { type: "button", role: "option", class: `fm-replay-opt${on ? " is-current" : ""}`, "data-speed": speed, "aria-selected": String(on), text: `${speed}×` });
    }));
    const options = Array.from(box.children);
    box.addEventListener("click", (event) => {
      const option = event.target.closest(".fm-replay-opt");
      if (!option) return;
      closeSpeedMenu(true);
      speedReplay(Number(option.getAttribute("data-speed")));
    });
    box.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Tab") { closeSpeedMenu(true); return; } // on from its button, or back
      const at = options.indexOf(document.activeElement);
      const to = { ArrowDown: Math.min(at + 1, options.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: options.length - 1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      focusOption(options[to]);
    });
    document.body.append(box);
    speedMenu = { box, button };
    button.setAttribute("aria-expanded", "true");
    placeSpeedMenu();
    focusOption(box.querySelector(".is-current"));
  }

  function placeSpeedMenu() {
    if (!speedMenu) return;
    const { box, button } = speedMenu;
    const at = button.getBoundingClientRect();
    const { width } = box.getBoundingClientRect();
    const middle = at.left + at.width / 2;
    const left = between(SPEED_EDGE, middle - width / 2, window.innerWidth - width - SPEED_EDGE);
    box.style.left = `${left}px`;
    box.style.top = `${at.bottom + 7}px`;
    box.style.setProperty("--fm-arrow-x", `${middle - left - box.clientLeft}px`);
    speedMenu.middle = middle;
  }

  function closeSpeedMenu(back) {
    if (!speedMenu) return;
    const { box, button } = speedMenu;
    speedMenu = null;
    button.setAttribute("aria-expanded", "false");
    box.remove();
    if (back) button.focus({ preventScroll: true });
  }

  // It closes with Esc, which then does nothing else, a press or the focus elsewhere, the window
  // resized, and the line at the top scrolled from under it: not as a step scrolls that (keepInView),
  // after which it is placed anew. Heard after listenForWatch, whose Esc would close the replay too.
  function listenForSpeeds() {
    window.addEventListener("keydown", (event) => {
      if (!speedMenu || event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeSpeedMenu(true);
    }, true);
    const inIt = (node) => node instanceof Node && (speedMenu.box.contains(node) || speedMenu.button.contains(node));
    for (const type of ["pointerdown", "focusin"]) document.addEventListener(type, (event) => { if (speedMenu && !inIt(event.target)) closeSpeedMenu(); }, true);
    const hasMoved = () => { const at = speedMenu.button.getBoundingClientRect(); return Math.abs(at.left + at.width / 2 - speedMenu.middle) > 1; };
    document.addEventListener("scroll", ({ target }) => { if (speedMenu && target === topLine() && hasMoved()) closeSpeedMenu(); }, { capture: true, passive: true });
    window.addEventListener("resize", () => closeSpeedMenu());
  }

  // ----- its frames -----

  // The steps the server has, as frames to show: each { title, flows, entries, versions, versionsData,
  // snapshots, screens, hashes, focus }, flows, versions and hashes (by screen) being the hashes of the
  // files what they hold came from. A file that couldn't run leaves what was there before, as it does as
  // it is written (takeWatch), and a step that changes nothing then is none. focus: { screen, n }, the
  // screen that is new or says otherwise, the first of more, and its first part that does, when it alone
  // changed; null with none. null when the server doesn't answer.
  async function replayFrames() {
    let steps = [];
    try {
      const reply = await fetch(`${watchState.url}?steps=1`, { cache: "no-store" });
      if (reply.ok) ({ steps } = await reply.json());
    } catch (err) { return null; }
    steps = steps.map(manifestOf);
    await loadWatched(steps.flatMap(filesIn));
    // A screen whose id serve.mjs can't say is in none of them, and stays as index.html loaded it.
    const others = Array.from(liveScreens).filter(([id]) => !NOTE_SCREEN.test(id));
    const frames = [];
    let was = { title: "", flows: null, entries: null, versions: null, versionsData: null, snapshots: new Map(), screens: new Map(), hashes: new Map() };
    for (const step of steps) {
      // The server let one of its files go meanwhile, and the step with it.
      if (filesIn(step).map(([name, hash]) => fileKey(name, hash)).some((key) => !watchedFiles.has(key) && !watchFailed.has(key))) continue;
      const flows = watchedFiles.get(fileKey("flows.js", step.flows));
      const versions = watchedFiles.get(fileKey("versions.js", step.versions));
      const now = { ...was, title: step.title || was.title, screens: new Map(), hashes: new Map(), focus: null };
      if (flows || !step.flows) Object.assign(now, { flows: step.flows, entries: flows ? flows.list : null });
      if (versions || !step.versions) Object.assign(now, { versions: step.versions, versionsData: versions ? versions.meta : null, snapshots: versions ? versions.snapshots : new Map() });
      for (const [id, hash] of step.screens) {
        const def = watchedFiles.get(fileKey(fileOf(id), hash));
        if (!def && !was.screens.has(id)) continue;
        now.screens.set(id, def || was.screens.get(id));
        now.hashes.set(id, def ? hash : was.hashes.get(id));
      }
      now.screens = new Map([...inOrder(now.screens, step.order), ...others]);
      const last = frames[frames.length - 1];
      const changed = Array.from(now.screens.keys()).filter((id) => !last || !last.screens.has(id)
        || (last.hashes.get(id) !== now.hashes.get(id) && !sameDef(last.screens.get(id), now.screens.get(id))));
      was = now;
      if (last && !changed.length && ["title", "flows", "versions"].every((key) => last[key] === now[key])
        && Array.from(last.screens.keys()).join() === Array.from(now.screens.keys()).join()) continue;
      if (last && changed.length) {
        const [screen] = changed;
        const alone = changed.length === 1 && Array.from(last.screens.keys()).every((id) => now.screens.has(id));
        now.focus = { screen, n: alone ? changedPart(last.screens.get(screen), now.screens.get(screen)) : null };
      }
      frames.push(now);
    }
    return frames;
  }

  // ----- playing -----

  function openReplay() {
    if (replay || replayOpens) return;
    replayOpens = true;
    queueWatch(async () => {
      try {
        const frames = await replayFrames();
        if (!frames || reloading) return;
        stepCount = frames.length;
        if (frames.length < 2) drawReplay(); // nothing to show after all
        else startReplay(frames);
      } finally {
        replayOpens = false;
      }
    });
  }

  // What the user is at on the spec as it is now ends, as another screen would end it, and what the
  // replay takes the place of is kept: what was on the page, where it was scrolled and read, and what
  // the steps are put in place of.
  function startReplay(frames) {
    clearTimeout(watchTimer);
    closeMore();
    closeVerMenu();
    hideTip();
    if (editing) finishEdit(false);
    if (island) closeIsland(true);
    if (adding) setAdding(false);
    keepFlow();
    const saved = {
      screens: new Map(liveScreens), entries: liveEntries, versionsData, snapshots: new Map(snapshots),
      atVersion, live, folded, lastScreen, entryIndex, featureIndex, watchPending,
      view: current ? { kind: "screen", id: current.id, state: current.state, pick: current.pick, readAt: current.readAt, at: scrolledAt(current) }
        : { kind: overview ? "overview" : flowPage ? "flow" : "blank", x: window.scrollX, y: window.scrollY },
    };
    let speed = 1;
    try { speed = Number(sessionStorage.getItem(REPLAY_SPEED)); } catch (err) { /* as at first */ }
    live = false;
    lastActAt = 0; // what the screens do from now on is their own doing, until the user presses something
    replay = { frames, at: 0, playing: true, speed: REPLAY_SPEEDS.includes(speed) ? speed : 1, raf: 0, saved, deferred: null };
    const pressed = document.activeElement && document.activeElement.matches(".fm-replay-open");
    showStep(0);
    if (pressed) topLine().querySelector(".fm-replay-play").focus({ preventScroll: true });
  }

  // A step on the page: on the screen it changed, the part that did standing out, as Watch shows it; the
  // first, on the screen the next one changes, or on what the user was on; one that changed no screen,
  // on what shows. Played, the cursor draws what it changed; the first, and one the user steps to
  // (manual), show whole. The last over, it stops, and its bar stays.
  function showStep(i, manual) {
    const { frames, saved: { view } } = replay;
    const { screens: defs, entries: list, versionsData: meta, snapshots: kept, focus } = frames[i];
    const texts = textsOn(current);
    replay.at = i;
    refill(liveScreens, defs);
    refill(snapshots, kept);
    liveEntries = list;
    versionsData = meta;
    putVersion(null);
    if (current) current.pick = null;

    const open = (id) => { pickFlow(id, true); syncNav(); render(id); };
    const next = i === 0 && frames[1].focus ? frames[1].focus.screen : null;
    if (!screens.size) { syncNav(); showBlank(); }
    else if (focus) {
      open(focus.screen);
      if (focus.n != null) spotlight(current, focus.n);
    } else if (i === 0 && view.kind === "flow") { syncNav(); showFlow(); }
    else if (i === 0 && view.kind === "overview") { syncNav(); showOverview(); }
    else if (i === 0) open([next, view.id].find((id) => id != null && screens.has(id)) || firstId());
    else if (flowPage) { syncNav(); showFlow(); }
    else if (overview) { syncNav(); showOverview(); }
    else if (current && screens.has(current.id)) { syncNav(); render(current.id, current.state); }
    else open(firstId());
    keepInView(topLine(), topLine().querySelector(".fm-replay-bar")); // the line is drawn anew, the current screen's place in view
    placeSpeedMenu();
    const acted = Boolean(i > 0 && !manual && replay.playing && current && actOnScreen(current, frames[i - 1].screens.get(current.id) || null, texts));
    Object.assign(replay, { spent: 0, rested: 0, lasts: REPLAY_MS * (i === 0 ? 0.45 : 1), acted, over: Boolean(manual) && i === frames.length - 1 }); // the first has the least to see
    timeReplay();
  }

  // The step's clock, while it plays: it draws what the step changed (advance), then lets it rest, and
  // goes on to the next, or stops at the last. Paused, all of it stays as it stands, and played again it
  // goes on from there; the speed counts from the next frame on. While the user presses something, the
  // next step waits until they let go, so the press ends on what it began on.
  function timeReplay() {
    cancelAnimationFrame(replay.raf);
    if (!replay.playing) return;
    const mine = replay;
    let at = performance.now();
    const tick = (now) => {
      if (replay !== mine) return;
      const ms = sinceFrame(at, now) * replay.speed;
      at = now;
      replay.spent += ms;
      if (!(current && current.acting)) replay.rested += ms;
      else advance(current, ms);
      const isOver = !(current && current.acting) && replay.spent >= replay.lasts && (!replay.acted || replay.rested >= REPLAY_REST);
      if (!isOver || isPressing()) { replay.raf = requestAnimationFrame(tick); return; }
      if (replay.at < replay.frames.length - 1) { keepFocus(() => showStep(replay.at + 1)); return; }
      replay.playing = false;
      replay.over = true;
      drawReplay();
    };
    replay.raf = requestAnimationFrame(tick);
  }

  // Play or pause; once the last step is over, from the first again.
  function playReplay() {
    replay.playing = !replay.playing;
    if (replay.playing && replay.over) { showStep(0); return; }
    timeReplay();
    drawReplay();
  }

  // A step on or back, which pauses it, and shows whole; at either end, the one there does.
  function stepReplay(by) {
    replay.playing = false;
    cancelAnimationFrame(replay.raf);
    if (replay.frames[replay.at + by]) { showStep(replay.at + by, true); return; }
    if (current) finishActing(current);
    replay.over = replay.at === replay.frames.length - 1;
    drawReplay();
  }

  // As the user picks one there (openSpeedMenu).
  function speedReplay(speed) {
    replay.speed = speed;
    try { sessionStorage.setItem(REPLAY_SPEED, String(replay.speed)); } catch (err) { /* 1 again after a reload */ }
    drawReplay();
  }

  // ----- back to the spec as it is now -----

  // The spec as it was when the replay began in place of its steps; the caller draws it.
  function putBack(saved) {
    refill(liveScreens, saved.screens);
    refill(snapshots, saved.snapshots);
    ({ entries: liveEntries, versionsData, live, folded, lastScreen } = saved);
    putVersion(saved.atVersion);
    ({ entryIndex, featureIndex } = saved);
  }

  // Ends the replay, in its turn (queueWatch): what it took the place of is on the page again, then what
  // was written meanwhile, as Watch shows it; then `act`. moving: the user goes somewhere, and Watch is
  // off before it could take them elsewhere.
  function leaveReplay(act, moving) {
    queueWatch(() => exitReplay(act, moving));
  }
  async function exitReplay(act, moving) {
    if (!replay) return;
    const { raf, saved, deferred } = replay;
    cancelAnimationFrame(raf);
    replay = null;
    closeSpeedMenu();
    keepFocus(() => {
      putBack(saved);
      syncNav();
      showSaved(saved);
    });
    setWatch(watchOn && !moving, saved.watchPending);
    if (deferred) await takeWatch(deferred);
    if (act) keepFocus(act);
    showWatched(false);
  }

  // What was on the page, drawn again where it was scrolled and read.
  function showSaved({ view, entryIndex: entry, featureIndex: feature }) {
    if (view.kind === "flow") showFlow();
    else if (view.kind === "overview") showOverview();
    else if (!screens.size) showBlank();
    else {
      const id = defOf(view.id) ? view.id : firstId();
      render(id, view.state);
      if (id !== view.id) setAddress(hashFor(id), false);
      else {
        pick(current, view.pick);
        scrollBack(current, view.at);
        current.readAt = view.readAt;
        readOn(current);
      }
    }
    if (view.kind === "flow" || view.kind === "overview") window.scrollTo(view.x, view.y);
    // A screen that opens picks an entry page and a feature that have it: these are the user's.
    if (entries && (entryIndex !== entry || featureIndex !== feature)) {
      entryIndex = entry;
      featureIndex = feature;
      buildFlows();
    }
  }

  // Closed: the focus goes back to the button that opened it, and Watch to what was written meanwhile.
  function closeReplay() {
    leaveReplay(() => {
      const button = topLine() && topLine().querySelector(".fm-replay-open");
      if (button) button.focus({ preventScroll: true });
    });
    lastActAt = 0;
  }

  // Whether the spec has a screen by now, whichever step is on the page.
  const isWritten = (id) => replay.saved.screens.has(id) || Boolean(replay.deferred && replay.deferred.screens[id]);

  // To a screen in the spec as it is now; where the page was, when that has it no more.
  function leaveFor(id) {
    leaveReplay(() => { if (defOf(id)) { pauseWatch(); go(id); } }, isWritten(id));
  }

  // Where something pressed in a step goes (WAYS_ON), told by what it says, as what stands there in the
  // spec as it is now may be another: a screen by its id, an entry page and a feature by their names,
  // else by its address.
  function leaveBy(way) {
    const says = way.textContent;
    const id = way.matches(".fm-way-id") ? says : way.getAttribute("data-screen");
    if (id) { leaveFor(id); return; }
    if (way.matches(".fm-entry, .fm-feature")) {
      const isFeature = way.matches(".fm-feature");
      const page = isFeature ? entries[entryIndex].name : says;
      leaveReplay(() => {
        const i = (entries || []).findIndex(({ name, features }) => name === page && (!isFeature || features.some((feature) => feature.name === says)));
        if (i < 0) return;
        if (isFeature && i !== entryIndex) { entryIndex = i; buildFlows(); }
        Array.from(document.querySelectorAll(isFeature ? ".fm-feature" : ".fm-entry")).find((el) => el.textContent === says).click();
      }, true);
      return;
    }
    const all = way.matches(".fm-flow-all");
    const hash = all ? FLOW_VIEW : way.getAttribute("href");
    leaveReplay(() => {
      setAddress(hash, true);
      followAddress();
      if (all && flowPage && !flowAll) scopeFlow(null);
    }, true);
  }

  // serve.mjs has this spec at another address now, or beside another app: the page goes there. What
  // isn't sent is kept in this browser by address, so with any the page stays at its own, where the
  // same server answers, and only loads again.
  function moveTo(address, lastId) {
    if (!/^http:\/\/(localhost|127\.0\.0\.1):\d{1,5}\/$/.test(address)) return;
    if (editing) finishEdit(false);
    if (address === `${location.origin}/` || readDrafts().length || island || adding || typed.size) { reloadForNotes(lastId); return; }
    reloading = true;
    location.replace(`${address}${location.hash}`);
  }

  // ---------- notes: the user's changes to the table's texts, and memos, for the agent ----------

  // A note is where it goes and what it says: { screen, part, outcome, field, line, from, to }
  // for a changed text (from: the spec's text, to: the user's), { screen, part, memo } for a
  // memo (the talk box sends it at once: { screen, add, memo } for a number to add), { screen,
  // part, outcome, question, answer } for an answer to a question (question: the
  // `unsure`'s text, answer: the choice picked or the text written; one per question); a screen's
  // own have no part. Notes not sent yet are kept in this browser's localStorage,
  // one key per spec, and drawn from there; sent ones come from serve.mjs (GET /__fermata/notes).
  // The page's files never change: the agent writes the notes into the spec as SKILL.md says.
  const NOTES_ON = !LOOK; // look mode and walks show none of it
  const LINES = ["desc", "pre", "default", "rules", "data", "process"]; // a part's fields of one or more lines, in the table's order
  const PART_LINES = LINES.concat("example"); // and its example, last in its description
  const SCREEN_LINES = ["pre"]; // the screen's own
  const OUTCOME_FIELDS = ["when", "text", "message"];
  const NOTE_CHARS = 2000; // as serve.mjs takes them, and its screen ids and part numbers
  const NOTE_SCREEN = /^[\w.-]{1,40}$/;
  const NOTE_PART = /^\d{1,4}$/;
  const RELOADED = "fermata-reloaded"; // sessionStorage: the last event seen before --done's reload
  const places = new WeakMap(); // an editable text, or a question's answer → its place
  const splits = new WeakSet(); // the editable texts that show a sentence a line (linesOf)
  let storeKey = "";
  let memoryStore = null; // the notes, while this browser keeps no localStorage
  let notesUrl = "";      // serve.mjs's notes, on a page it serves; "" opened as a file
  let folder = "";        // the spec's folder ("fermata/"), for the copied text's first line
  let sent = [];          // the notes serve.mjs keeps: sent, and not done yet
  let readThrough = null; // the id of the last note the agent read (serve.mjs --notes, --wait); null while the server doesn't say
  let marks = { drafts: new Map(), sent: new Map() }; // the notes by place
  let editing = null;     // { el, before, from } while the user changes a text; from: what the spec said there as they began
  let caretAt = null;     // { el, offset }: where a press in a text shown a sentence a line landed
  let bar = null;         // the bar at the window's bottom, while there are notes
  let sending = false;
  let sayTimer = 0;
  let editMode = "true";  // contenteditable's value: "plaintext-only" where the browser has it

  // A note's place as one string: screen, part, outcome, field (or "memo", or "answer"), line,
  // question.
  const placeKey = (p) => [p.screen, p.part == null ? "" : p.part, p.outcome == null ? "" : p.outcome,
    p.memo != null ? "memo" : p.question != null ? "answer" : p.field, p.line == null ? "" : p.line,
    p.question == null ? "" : p.question].join("\n");
  // A text a note can change: a non-empty string (or a number), else null.
  const textOf = (value) => (typeof value === "string" && value !== "" ? value : typeof value === "number" ? String(value) : null);
  // Typed text as a note keeps it: on one line, trimmed, at most NOTE_CHARS characters.
  const tidyText = (text) => Array.from(String(text).replace(/\s+/g, " ").trim()).slice(0, NOTE_CHARS).join("");

  // A place on a screen (part null: the screen's own), or null where a note can't go: in look
  // mode, on a version kept before or a screen taken out (canNote), or with an id or number
  // serve.mjs wouldn't take.
  function notePlace(screen, part, more) {
    if (!canNote(screen) || !NOTE_SCREEN.test(screen) || (part != null && !NOTE_PART.test(String(part)))) return null;
    return Object.assign({ screen }, part == null ? {} : { part: String(part) }, more);
  }

  // A line of a field of one or more lines, from 1, or null.
  const lineOf = (value, line) => (value == null || value === "" ? null : textOf([].concat(value)[line - 1]));

  // An outcome of a screen's own (owner: the screen) or of a part's, by its id, or undefined.
  const outcomeIn = (owner, oid) => (Array.isArray(owner.outcomes) ? owner.outcomes : []).find((x) => x && x.id === oid);

  // The spec's text at a place, or null when the spec has none there. Notes are on the spec as it is
  // now, whichever version is on the page.
  function textAt(p) {
    const def = liveScreens.get(p.screen);
    if (!def) return null;
    if (p.part == null) {
      if (p.outcome != null) {
        const o = OUTCOME_FIELDS.includes(p.field) && outcomeIn(def, p.outcome);
        return o ? textOf(o[p.field]) : null;
      }
      if (p.field === "name" || p.field === "purpose") return textOf(def[p.field]);
      return SCREEN_LINES.includes(p.field) ? lineOf(def[p.field], p.line) : null;
    }
    const items = def.items || {};
    if (!Object.prototype.hasOwnProperty.call(items, p.part)) return null;
    const item = items[p.part] || {};
    if (p.field === "name") return textOf(item.name);
    if (PART_LINES.includes(p.field)) return lineOf(item[p.field], p.line);
    if (!OUTCOME_FIELDS.includes(p.field)) return null;
    const o = outcomeIn(item, p.outcome);
    return o ? textOf(o[p.field]) : null;
  }

  // The questions (`unsure`) at a place: the screen's own, a part's or an outcome's (a part's or
  // the screen's own); none where the spec has no such place.
  function questionsAt(p) {
    const def = liveScreens.get(p.screen);
    if (!def) return [];
    let owner = def;
    if (p.part != null) {
      const items = def.items || {};
      if (!Object.prototype.hasOwnProperty.call(items, p.part)) return [];
      owner = items[p.part] || {};
    }
    if (p.outcome == null) return questionsOf(owner.unsure);
    const o = outcomeIn(owner, p.outcome);
    return o ? questionsOf(o.unsure) : [];
  }

  // The spec still has the place: the text, for a memo the screen and part, for an answer the
  // question, its text as it was.
  function hasPlace(p) {
    if (p.question != null) return questionsAt(p).some((q) => q.text === p.question);
    if (p.memo == null) return textAt(p) !== null;
    const def = liveScreens.get(p.screen);
    return Boolean(def) && (p.part == null || Object.prototype.hasOwnProperty.call(def.items || {}, p.part));
  }

  // A note with only the keys serve.mjs takes, in its order; null for what isn't one.
  function cleanNote(n) {
    if (!n || typeof n !== "object" || typeof n.screen !== "string") return null;
    const note = { screen: n.screen };
    if (n.part != null) note.part = String(n.part);
    if (n.memo != null) return typeof n.memo === "string" && n.memo.trim() ? Object.assign(note, { memo: n.memo }) : null;
    if (n.question != null) {
      if (typeof n.question !== "string" || !n.question || typeof n.answer !== "string" || !n.answer.trim()) return null;
      if (n.outcome != null) note.outcome = String(n.outcome);
      return Object.assign(note, { question: n.question, answer: n.answer });
    }
    if (typeof n.field !== "string" || typeof n.to !== "string" || !n.to) return null;
    if (n.outcome != null) note.outcome = String(n.outcome);
    note.field = n.field;
    if (n.line != null) note.line = Number(n.line);
    note.from = typeof n.from === "string" ? n.from : "";
    note.to = n.to;
    return note;
  }

  // The notes not sent yet, read fresh each time, so another tab's stay.
  function readDrafts() {
    let raw = memoryStore;
    if (raw == null) {
      try { raw = localStorage.getItem(storeKey); } catch (err) { raw = null; }
    }
    try {
      const value = raw ? JSON.parse(raw) : null;
      return value && Array.isArray(value.notes) ? value.notes.map(cleanNote).filter(Boolean) : [];
    } catch (err) {
      return [];
    }
  }

  function writeDrafts(list) {
    const raw = JSON.stringify({ notes: list });
    try {
      if (list.length) localStorage.setItem(storeKey, raw);
      else localStorage.removeItem(storeKey);
      memoryStore = null;
    } catch (err) {
      memoryStore = raw; // kept for this page only
    }
  }

  // Puts a note at its place in place of any there (value: { from, to } or { memo }), or takes
  // it out (null).
  function setDraft(place, value) {
    const key = placeKey(place);
    const list = readDrafts().filter((n) => placeKey(n) !== key);
    const note = value && cleanNote(Object.assign({}, place, value));
    if (note) list.push(note);
    writeDrafts(list);
    readMarks();
    syncBar();
    markOpen();
  }

  // The notes by place, for drawing: those not sent, and those sent. Memos show in the talk box.
  function readMarks() {
    const sentEdits = new Map();
    for (const n of sent) if (n.memo == null) sentEdits.set(placeKey(n), n);
    marks = { drafts: new Map(readDrafts().map((n) => [placeKey(n), n])), sent: sentEdits };
    openCache = null;
  }

  // On opening: notes whose place the spec no longer has go (an answer whose question is gone or
  // reads otherwise), and so do changes the spec now makes itself; a change keeps the spec's text
  // now as what it changes.
  function tidyDrafts() {
    const kept = new Map();
    for (const n of readDrafts()) {
      if (!hasPlace(n)) continue;
      if (n.memo == null && n.question == null) {
        const now = textAt(n);
        if (tidyText(now) === n.to) continue;
        n.from = now;
      }
      kept.set(placeKey(n), n);
    }
    writeDrafts(Array.from(kept.values()));
  }

  // ----- drawing: a text with its note, the bar -----

  // The table's text in an element, as before; with a place, also editable and drawn with its
  // note (a fragment, so an undo button can follow it). With split, a sentence a line (linesOf).
  function textField(tag, props, value, place, split) {
    if (!place) return setText(h(tag, props), value, split);
    return h(tag, props, editable("span", null, textOf(value), place, split));
  }

  // With split, the text a sentence a line (linesOf), and while the user changes it, whole.
  function editable(tag, props, text, place, split) {
    const el = h(tag, props);
    if (!place) {
      markLines(setText(el, text, split).closest(".fm-split"));
      return el;
    }
    places.set(el, place);
    if (split) splits.add(el);
    el.classList.add("fm-edit");
    const box = document.createDocumentFragment();
    box.append(el);
    drawEdit(el);
    return box;
  }

  // An element's text, a sentence a line with split. Returns the element.
  function setText(el, text, split) {
    if (split && text != null) el.replaceChildren(...linesOf(text));
    else el.textContent = text == null ? "" : text;
    return el;
  }

  // A text as its note has it: the note's text, marked, with the spec's text in its tooltip and
  // an undo button after it; a sent note can't be changed any more. Without a note: the spec's.
  function drawEdit(el) {
    const place = places.get(el);
    const key = placeKey(place);
    const sentNote = marks.sent.get(key);
    const note = sentNote || marks.drafts.get(key);
    const spec = textAt(place);
    setText(el, note ? note.to : spec, splits.has(el));
    markLines(el.closest(".fm-split"));
    el.classList.toggle("is-noted", Boolean(note));
    el.classList.toggle("is-sent", Boolean(sentNote));
    if (note && spec !== null) el.title = spec;
    else el.removeAttribute("title");
    if (sentNote) {
      el.removeAttribute("contenteditable");
    } else {
      el.setAttribute("contenteditable", editMode);
      el.spellcheck = false;
    }
    toggleUndo(el, Boolean(note) && !sentNote);
    if (textMoves(el)) setTimeout(refreshSpec);
  }

  // Whether an outcome's text, as it shows now, belongs on the other line: a sentence on the top
  // line, more under it (outcomeLine).
  function textMoves(el) {
    const li = el.classList.contains("fm-text") ? el.closest(".fm-oc") : null;
    if (!li) return false;
    const top = li.querySelector(":scope > .fm-oc-top");
    const one = el.querySelectorAll(".fm-line").length <= 1;
    return Boolean(top && top.contains(el)) !== (one && Boolean(top && top.querySelector(":scope > .fm-tag, :scope > .fm-oc-say > .fm-when")));
  }

  const undoButton = () => h("button", { type: "button", class: "fm-undo", title: T.undo, "aria-label": T.undo, text: "↺" });

  function toggleUndo(el, on) {
    const next = el.nextElementSibling;
    const has = Boolean(next) && next.classList.contains("fm-undo");
    if (on && !has) el.after(undoButton());
    if (!on && has) next.remove();
  }

  // A question's answer as its note has it (answerBox's group): a choice picked is pressed and
  // marked, an answer written shows in the line, marked; with neither, the line is empty and shows
  // its hint. A sent answer can't be changed any more: its choices can't be pressed, and its line
  // can't be written in, nor shows when empty.
  function drawAnswer(group) {
    const key = placeKey(places.get(group));
    const sentNote = marks.sent.get(key);
    const note = sentNote || marks.drafts.get(key);
    const answer = note ? note.answer : null;
    const choices = Array.from(group.querySelectorAll(".fm-choice"));
    for (const choice of choices) {
      const on = choice.textContent === answer;
      choice.setAttribute("aria-pressed", String(on));
      choice.classList.toggle("is-noted", on);
      choice.classList.toggle("is-sent", on && Boolean(sentNote));
      choice.disabled = Boolean(sentNote);
    }
    const written = answer != null && !choices.some((choice) => choice.textContent === answer) ? answer : "";
    const reply = group.querySelector(".fm-reply");
    reply.textContent = written;
    reply.classList.toggle("is-noted", Boolean(written));
    reply.classList.toggle("is-sent", Boolean(written) && Boolean(sentNote));
    reply.hidden = Boolean(sentNote) && !written;
    if (sentNote) {
      reply.removeAttribute("contenteditable");
    } else {
      reply.setAttribute("contenteditable", editMode);
      reply.spellcheck = false;
    }
  }

  // The current screen's spec drawn again with the notes as they are now, where it was read,
  // unless a text in it is being changed, or the screen is about to be drawn again itself.
  function refreshSpec() {
    const s = current;
    if (!s || !s.spec || editing || watchDirty === 2) return;
    hideTip();
    const spec = renderSpec(s.id, s.def);
    keepReading(s);
    s.spec.replaceWith(spec);
    s.spec = spec;
    markStates(s);
    if (s.stage) drawFold(s);
    const hot = s.hot && spec.querySelector(`.fm-table .fm-row[data-row="${CSS.escape(s.hot)}"]`);
    if (hot) hot.classList.add("is-hot");
    fitLabels(s);
    markPick(s);
    readOn(s);
    markStuck(s);
    restage(s);
    showReading(s, true);
  }

  // The questions of the whole spec that take an answer on this page, each as its place and
  // whether it is to be answered before building (risky), in the spec's order: by screen, its own
  // and its own outcomes' first, then by part, a part's own before its outcomes'. In look mode with
  // `&marks`, where none does, all of them, for the marks of their numbers; none of the version before.
  function questionPlaces() {
    const list = [];
    const add = (value, at) => {
      for (const q of questionsOf(value)) {
        const place = questionPlace(at, q.text);
        if (place) list.push({ place, risky: q.risky });
      }
    };
    const addOwn = (owner, at) => {
      add(owner.unsure, at);
      for (const o of Array.isArray(owner.outcomes) ? owner.outcomes : []) {
        if (o && isNamed(o)) add(o.unsure, (more) => at(Object.assign({ outcome: o.id }, more)));
      }
    };
    const placeIn = MARKS ? (screen, part, more) => Object.assign({ screen, part }, more) : notePlace;
    for (const [id, def] of BEFORE ? [] : screens) {
      addOwn(def, (more) => placeIn(id, null, more));
      const items = def.items || {};
      for (const n of sortedKeys(items)) addOwn(items[n] || {}, (more) => placeIn(id, n, more));
    }
    return list;
  }

  // A question with no answer, sent or not.
  const unanswered = (p) => !marks.drafts.has(placeKey(p)) && !marks.sent.has(placeKey(p));

  // The questions with no answer yet, of those that take one on this page (questionPlaces): the
  // screens with one of their own (screens), and by screen the numbers of the parts with one on
  // themselves or an outcome (parts), each "risky" when one of them is to be answered before
  // building, else "open". Kept until the notes or the screens change; none in look mode without
  // `&marks`, where no question takes an answer.
  let openCache = null;
  function openQuestions() {
    if (!openCache) {
      openCache = { screens: new Map(), parts: new Map() };
      for (const { place: p, risky } of questionPlaces()) {
        if (!unanswered(p)) continue;
        if (p.part != null && !openCache.parts.has(p.screen)) openCache.parts.set(p.screen, new Map());
        const [map, key] = p.part == null ? [openCache.screens, p.screen] : [openCache.parts.get(p.screen), p.part];
        if (map.get(key) !== "risky") map.set(key, risky ? "risky" : "open");
      }
    }
    return openCache;
  }
  const NO_PARTS = new Map();
  // What a part's number or a screen's id shows: null, "open" (a "?") or "risky" (a "!").
  const partMark = (id, n) => (openQuestions().parts.get(id) || NO_PARTS).get(String(n)) || null;
  const screenMark = (id) => openQuestions().screens.get(id) || null;
  const markClasses = (mark) => [mark && "is-open", mark === "risky" && "is-risky"];
  function showMark(el, mark) {
    el.classList.toggle("is-open", Boolean(mark));
    el.classList.toggle("is-risky", mark === "risky");
  }

  // A question answered or its answer taken back, here or in another tab: the "?" and "!" marks
  // drawn again where they show, on the current screen's badges, numbers and id, there and first in
  // its spec (unsureBar), and on the screens' cards and tabs.
  function markOpen() {
    openCache = null;
    const s = current;
    if (s && s.spec) {
      for (const [n, badge] of s.badges || []) showMark(badge, partMark(s.id, n));
      for (const row of s.spec.querySelectorAll(".fm-table .fm-row[data-row]")) {
        const num = row.querySelector(".fm-num");
        if (num) showMark(num, partMark(s.id, row.getAttribute("data-row")));
      }
      const head = s.spec.querySelector(".fm-head .fm-id");
      if (head) showMark(head, screenMark(s.id));
      for (const ask of s.spec.querySelectorAll(".fm-unsure-go")) {
        const n = ask.getAttribute("data-unsure-part");
        showMark(ask, n == null ? screenMark(s.id) : partMark(s.id, n));
      }
    }
    for (const el of document.querySelectorAll(":is(.fm-flows, .fm-tabs) [data-screen]")) {
      const sid = el.querySelector(".fm-card-id, .fm-tab-id");
      if (sid) showMark(sid, screenMark(el.getAttribute("data-screen")));
    }
  }

  // The bar: what was sent and not done yet; with notes not sent, Send (served) and Copy. None
  // with neither. Its parts stay in place and only show or hide: a text that ends its change as
  // Send is pressed (on blur) changes the bar between the press and the release, and the click
  // must still land. The talk box is placed again each time, so as the bar comes, goes or
  // changes size the box stays above it.
  function syncBar() {
    if (!NOTES_ON) return;
    const drafts = readDrafts().length;
    const sentNotes = sent.filter((n) => n.memo == null).length; // memos show in the talk box
    if (!drafts && !sentNotes) {
      if (bar) bar.remove();
      bar = null;
      placeIsland();
      return;
    }
    if (!bar) {
      bar = h("div", { class: "fm-bar" },
        h("span", { class: "fm-sent" }),
        h("button", { type: "button", class: "fm-send" }),
        h("button", { type: "button", class: "fm-copy" }),
        h("span", { class: "fm-say", role: "status" }));
      document.body.append(bar);
    }
    const [sentBox, send, copy] = bar.children;
    const count = (n) => [" ", h("span", { class: "fm-count", text: n })];
    sentBox.hidden = !sentNotes;
    sentBox.replaceChildren(T.sent, ...count(sentNotes));
    send.hidden = !drafts || !notesUrl;
    send.disabled = sending;
    send.replaceChildren(T.send, ...count(drafts));
    copy.hidden = !drafts;
    copy.replaceChildren(T.copy, ...(notesUrl ? [] : count(drafts)));
    placeIsland();
  }

  // A word on the bar: Copied for a while, or that sending failed until the next send.
  function say(text, failed) {
    const box = bar && bar.querySelector(".fm-say");
    if (!box) return;
    clearTimeout(sayTimer);
    box.textContent = text;
    box.classList.toggle("is-failed", Boolean(failed));
    if (text && !failed) sayTimer = setTimeout(() => { box.textContent = ""; }, 2600);
  }

  // ----- changing a text -----

  // Ends a change: Esc (cancel) puts back the text it had. A changed text becomes the note, from what
  // the spec said as the change began, though it may say something else by now (Watch);
  // emptied, or the same as the spec's, then or now, it takes the note out. An answer
  // written takes the place of a choice picked; emptied, it takes the answer out.
  function finishEdit(cancel) {
    const { el, before, from } = editing;
    editing = null;
    if (cancel) el.textContent = before;
    const place = places.get(el);
    if (place.question != null) {
      if (el.textContent !== before) {
        const text = tidyText(el.textContent);
        setDraft(place, text ? { answer: text } : null);
      }
      const group = el.closest(".fm-choices");
      if (group) drawAnswer(group);
      return;
    }
    if (el.textContent !== before) {
      const text = tidyText(el.textContent);
      setDraft(place, text && ![from, textAt(place)].some((spec) => spec !== null && tidyText(spec) === text) ? { from, to: text } : null);
    }
    if (el.isConnected) drawEdit(el);
  }

  // Plain text where the selection is, as typing would put it.
  function insertText(text) {
    try { if (document.execCommand("insertText", false, text)) return; } catch (err) { /* by hand */ }
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function onNoteClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const undo = target.closest(".fm-undo");
    if (undo) {
      const el = undo.previousElementSibling;
      const place = el && places.get(el);
      if (!place) return;
      if (editing && editing.el === el) editing = null;
      setDraft(place, null);
      // From the keyboard (no click count), the focus goes where the undone text was.
      drawEdit(el);
      if (event.detail === 0) el.focus();
      return;
    }
    // A choice pressed is the question's answer, in place of any other; pressed again, it takes
    // the answer out.
    const choice = target.closest(".fm-choice");
    if (choice && places.has(choice)) {
      const place = places.get(choice);
      const key = placeKey(place);
      if (marks.sent.has(key)) return;
      const note = marks.drafts.get(key);
      setDraft(place, note && note.answer === choice.textContent ? null : { answer: choice.textContent });
      drawAnswer(choice.closest(".fm-choices"));
      return;
    }
    if (target.closest(".fm-send")) sendDrafts();
    else if (target.closest(".fm-copy")) copyDrafts(target.closest(".fm-copy"));
  }

  // The offset in an element's text of the point (x, y) in it, or null.
  function offsetAt(el, x, y) {
    let node = null;
    let offset = 0;
    if (document.caretPositionFromPoint) {
      const at = document.caretPositionFromPoint(x, y);
      if (at) ({ offsetNode: node, offset } = at);
    } else if (document.caretRangeFromPoint) {
      const at = document.caretRangeFromPoint(x, y);
      if (at) ({ startContainer: node, startOffset: offset } = at);
    }
    if (!node || !el.contains(node)) return null;
    const range = document.createRange();
    range.setStart(el, 0);
    range.setEnd(node, offset);
    return range.toString().length;
  }

  function putCaret(el, offset) {
    const node = el.firstChild;
    const selection = window.getSelection();
    if (!node || node.nodeType !== 3 || !selection) return;
    const range = document.createRange();
    range.setStart(node, Math.min(offset, node.length));
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function listenForNotes() {
    const editingIn = (node) => Boolean(editing) && (node === editing.el || editing.el.contains(node));
    // A text shown a sentence a line shows whole while it is changed, the caret where it was
    // pressed: its characters are the same, in the same order (linesOf).
    document.addEventListener("mousedown", (event) => {
      const el = event.target instanceof Element ? event.target.closest(".fm-edit") : null;
      caretAt = el && splits.has(el) && el.isContentEditable && !editingIn(el) && el.querySelector(".fm-line")
        ? { el, offset: offsetAt(el, event.clientX, event.clientY) } : null;
    }, true);
    document.addEventListener("mouseup", () => {
      const at = caretAt;
      caretAt = null;
      const selection = window.getSelection();
      if (at && at.offset != null && editing && editing.el === at.el && selection && selection.isCollapsed) putCaret(at.el, at.offset);
    });
    document.addEventListener("focusin", (event) => {
      const el = event.target;
      if (!(el instanceof Element) || !el.classList.contains("fm-edit") || !el.isContentEditable || !places.has(el)) return;
      if (editing && editing.el !== el) finishEdit(false);
      const from = el.classList.contains("is-noted") ? el.title : el.textContent;
      if (el.firstElementChild) {
        el.textContent = el.textContent;
        if (caretAt && caretAt.el === el && caretAt.offset != null) putCaret(el, caretAt.offset);
      }
      editing = { el, before: el.textContent, from };
    });
    document.addEventListener("focusout", (event) => { if (editing && event.target === editing.el) finishEdit(false); });
    document.addEventListener("keydown", (event) => {
      if (!editing || event.target !== editing.el) return;
      const el = editing.el;
      // Enter while an input method composes (Korean, Japanese…) only ends the composing.
      if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229) {
        event.preventDefault();
        finishEdit(false);
        el.blur();
      } else if (event.key === "Escape") {
        event.preventDefault();
        finishEdit(true);
        el.blur();
      } else if ((event.metaKey || event.ctrlKey) && /^[biu]$/i.test(event.key)) {
        event.preventDefault(); // no bold, italic or underline: a note is plain text
      }
    });
    document.addEventListener("paste", (event) => {
      if (!editingIn(event.target)) return;
      event.preventDefault();
      insertText((event.clipboardData ? event.clipboardData.getData("text/plain") : "").replace(/\s+/g, " "));
    });
    document.addEventListener("drop", (event) => {
      if (event.target instanceof Element && event.target.closest(".fm-edit")) event.preventDefault();
    });
    document.addEventListener("click", onNoteClick);
    // Another tab of the same spec changed its notes.
    window.addEventListener("storage", (event) => {
      if (event.key !== null && event.key !== storeKey) return;
      readMarks();
      refreshSpec();
      syncBar();
      markOpen();
    });
  }

  // ----- sending, copying, and what the server keeps -----

  // The notes not sent, in the spec's order, as the page shows them: by screen, its own first,
  // then by part; in the screen's own or a part, its name, its lines, its outcomes' texts and
  // answers (by case, as byCase), the answers to its own questions, a part's example's lines, then
  // its memo; answers in the order of their questions.
  function orderedDrafts() {
    const order = Array.from(liveScreens.keys());
    const groups = (n) => (n.part == null ? ["name", "purpose"].concat(SCREEN_LINES) : ["name"].concat(LINES));
    const rank = (n) => {
      const def = liveScreens.get(n.screen) || {};
      const owner = n.part == null ? def : (def.items && def.items[n.part]) || {};
      const outcome = n.outcome == null ? -1 : byCase(Array.isArray(owner.outcomes) ? owner.outcomes : []).findIndex((o) => o && o.id === n.outcome);
      const answer = n.question != null;
      const place = n.memo != null ? 11 : n.outcome != null ? 8 : answer ? 9 : n.field === "example" ? 10 : groups(n).indexOf(n.field);
      return [
        order.indexOf(n.screen), n.part == null ? -1 : Number(n.part), place,
        outcome, answer ? OUTCOME_FIELDS.length : OUTCOME_FIELDS.indexOf(n.field),
        answer ? questionsAt(n).findIndex((q) => q.text === n.question) : n.line || 0,
      ];
    };
    const ranked = readDrafts().map((n) => ({ n, r: rank(n) }));
    ranked.sort((a, b) => { for (let i = 0; i < a.r.length; i++) if (a.r[i] !== b.r[i]) return a.r[i] - b.r[i]; return 0; });
    return ranked.map(({ n }) => n);
  }

  // A memo's add on its line, as serve.mjs --notes prints it (addLine there).
  function addLine(add) {
    const state = add.state != null ? [`state ${JSON.stringify(add.state)}`] : [];
    if (add.n != null) {
      const what = `${add.tag}${add.class != null ? add.class.split(" ").filter(Boolean).map((c) => `.${c}`).join("") : ""}`;
      const where = [...state, `html ${add.path}${add.setup ? " drawn by setup" : ""}`, `box ${add.rect.join(",")}`];
      return `add number ${add.n} to ${what}${add.text ? ` ${JSON.stringify(add.text)}` : ""}${add.inside != null ? ` inside ${add.inside}` : ""} (${where.join(", ")})`;
    }
    const where = [...state, ...(add.path ? [`html ${add.path}`] : [])];
    return `add at ${add.at.join(",")}${where.length ? ` (${where.join(", ")})` : ""}`;
  }

  // The notes as the agent reads them: the lines serve.mjs --notes prints, numbered from 1.
  function copyText(list) {
    const width = String(list.length).length;
    return [`fermata notes: ${list.length} from the page${folder ? ` (${folder})` : ""}`].concat(list.map((n, i) => {
      const place = `${n.screen}${n.part != null ? ` part ${n.part}` : ""}${n.outcome != null ? `, outcome ${JSON.stringify(n.outcome)}` : ""}`
        + (n.add ? `, ${addLine(n.add)}` : "");
      const what = n.memo != null
        ? `memo: ${n.memo.replace(/\s+/g, " ").trim()}`
        : n.question != null
          ? `answer: ${JSON.stringify(n.question)} → ${JSON.stringify(n.answer)}`
          : `${n.field}${n.line != null ? ` line ${n.line}` : ""}: ${JSON.stringify(n.from)} → ${JSON.stringify(n.to)}`;
      return `${String(i + 1).padEnd(width)}  ${place}, ${what}`;
    })).join("\n");
  }

  function copyDrafts(button) {
    clip(copyText(orderedDrafts()), () => say(T.copied), button);
  }

  // Text on the clipboard, then `copied`; the focus back on `button` after.
  function clip(text, copied, button) {
    // Without the clipboard API (or with it refused): a selected text area, and the copy command.
    const byHand = () => {
      const area = h("textarea", { class: "fm-clip", readonly: true, "aria-hidden": "true" });
      area.value = text;
      document.body.append(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
      area.remove();
      if (button && button.isConnected) button.focus();
      if (ok) copied();
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") navigator.clipboard.writeText(text).then(copied, byHand);
    else byHand();
  }

  // How far the agent has read, as the server says: the highest id it said, as ids only rise.
  function takeRead(value) {
    if (typeof value === "number" && value >= 0) readThrough = readThrough == null ? value : Math.max(readThrough, value);
  }

  // What the server keeps: drawn as sent; a note not sent at the same place gives way to it. And
  // the talk, with it, from a send, and how far the agent has read the notes.
  function takeSent(body) {
    sent = body.notes.filter((n) => n && typeof n.screen === "string");
    if (typeof body.folder === "string") folder = body.folder;
    takeRead(body.read);
    if (Array.isArray(body.talk)) takeTalk(body.talk, true);
    const taken = new Set(sent.filter((n) => n.memo == null).map(placeKey));
    const drafts = readDrafts();
    const left = drafts.filter((n) => !taken.has(placeKey(n)));
    if (left.length !== drafts.length) writeDrafts(left);
    readMarks();
    refreshSpec();
    syncBar();
    markOpen();
    drawTalk(); // what waits for an answer, and the numbers to add, follow what is sent
    if (current && current.root) current.schedule();
  }

  // Send: the notes to serve.mjs. Those it took leave this browser and show as sent; on a
  // failure they stay, and the bar says so.
  async function sendDrafts() {
    const list = orderedDrafts();
    if (!list.length || sending || !notesUrl) return;
    sending = true;
    syncBar();
    let body = null;
    try {
      const reply = await fetch(notesUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Fermata": "notes" },
        body: JSON.stringify({ notes: list }),
      });
      body = reply.ok ? await reply.json() : null;
    } catch (err) {
      body = null;
    }
    sending = false;
    if (!body || !Array.isArray(body.notes)) {
      syncBar();
      say(T.sendFailed, true);
      return;
    }
    // A note written while sending stays.
    const gone = new Set(list.map((n) => JSON.stringify(n)));
    writeDrafts(readDrafts().filter((n) => !gone.has(JSON.stringify(n))));
    takeSent(body);
    say("");
  }

  // The notes the server keeps, on opening. A server that keeps none (an older serve.mjs) leaves
  // Copy only, in the bar and the talk box.
  function loadSent() {
    fetch(notesUrl, { cache: "no-store" })
      .then((reply) => (reply.ok ? reply.json() : null))
      .then((body) => {
        if (body && Array.isArray(body.notes)) takeSent(body);
        else { notesUrl = ""; talkUrl = ""; syncBar(); }
      })
      .catch(() => { /* Send says so, if the server is gone */ });
  }

  // serve.mjs --done: the agent is done with the notes, and the spec may have changed. A text
  // being changed is kept first.
  function reloadForNotes(lastId) {
    reloading = true;
    if (replay) putBack(replay.saved); // what keepIsland goes by
    if (editing) finishEdit(false);
    try { sessionStorage.setItem(RELOADED, lastId || ""); } catch (err) { /* it may show the last --show's screen */ }
    keepIsland();
    location.reload();
  }

  // Where this page keeps its notes in localStorage: its path, since every page opened as a file
  // shares one origin, and its title, since a server's port may serve another spec later.
  const pageKey = (kind) => `fermata-${kind}:${location.pathname.replace(/index\.html?$/i, "")}:${document.title}`;

  // The spec's folder, from a page opened as a file: the folder index.html is in, or the one an
  // exported single-file page names (<meta name="fermata-folder">).
  function folderOfPage() {
    const named = metaContent("fermata-folder");
    if (named) return named.endsWith("/") ? named : `${named}/`;
    const parts = decode(location.pathname).split("/").filter(Boolean);
    if (parts.length && /\.html?$/i.test(parts[parts.length - 1])) parts.pop();
    return parts.length ? `${parts[parts.length - 1]}/` : "";
  }

  function startNotes(events) {
    storeKey = pageKey("notes");
    try {
      const probe = document.createElement("span");
      probe.contentEditable = "plaintext-only";
      if (probe.contentEditable === "plaintext-only") editMode = "plaintext-only";
    } catch (err) { /* "true": paste and the keys above keep it plain */ }
    if (/^\/(?!\/)/.test(events) && /^https?:$/.test(location.protocol) && typeof fetch === "function") {
      notesUrl = new URL("notes", location.origin + events).pathname;
      talkUrl = new URL("talk", location.origin + events).pathname;
    } else {
      folder = folderOfPage();
    }
    listenForNotes();
    listenForIsland();
    tidyDrafts();
    readMarks();
    syncBar();
    if (notesUrl) loadSent();
    if (talkUrl) loadTalk();
  }

  // ---------- the talk box: what the user asks the AI about a part, the screen, or a number to add ----------

  // A place the box is about: { screen, part } a part's, { screen } the screen's, { screen, add,
  // el } a number to add to an element (el, on the screen now; add, as the memo carries it:
  // checkAdd in serve.mjs), { screen, add } a place pressed on the screen's frame itself.
  // What was said is the talk: each memo sent (with its id, as serve.mjs keeps it) and the AI's
  // answers to it. The box shows a thread of it: a part's, the screen's (with what was asked to be
  // added to it), or a number to add's, which is its part's once the spec has it and the AI is
  // done with it.
  let island = null;     // the box while it is open: { box, head, place, steps, log, field, send }
  let talk = [];         // the memos sent, with their answers (GET /__fermata/talk)
  let talkUrl = "";      // serve.mjs's talk, on a page it serves
  let copied = [];       // the numbers to add a page opened as a file copied: { screen, add }
  let adding = false;    // adding a number: the toolbar's last button on
  const typed = new Map(); // what was written in the box and not sent, by place
  // The numbers to add written for in a box since closed, and not sent: each one's place (its
  // screen, its number, its element's path and tag), by place; what was written, in typed. Each
  // stays on its element, dashed, until it is sent or what was written for it is cleared.
  const unsent = new Map();
  const posting = []; // the places of memos for numbers to add being sent, the server's word not back yet
  const ISLAND = "fermata-island"; // sessionStorage: the box open when --done reloads the page
  // What stops at the device's frame while adding a number, so setup hears none of it; those
  // that would act (a link, a field, a checkbox) are kept from it too.
  const ADD_EVENTS = ["click", "dblclick", "auxclick", "contextmenu", "mousedown", "mouseup", "pointerdown", "pointerup",
    "mouseover", "mouseout", "mouseenter", "mouseleave", "pointerover", "pointerout", "pointerenter", "pointerleave",
    "focus", "blur", "focusin", "focusout", "keydown", "keyup", "keypress", "input", "change", "submit"];
  const ADD_KEEP = new Set(["click", "dblclick", "auxclick", "contextmenu", "mousedown", "mouseup", "pointerdown", "pointerup", "keydown", "keypress", "submit"]);

  const hasPart = (screen, n) => Object.prototype.hasOwnProperty.call(((liveScreens.get(screen) || {}).items) || {}, String(n));
  // One place as a string, to tell places apart.
  const placeId = (p) => `${p.screen}\n${p.part != null ? p.part : !p.add ? "" : p.add.n != null ? `+${p.add.n}` : `@${p.add.at.join(",")}`}`;
  // The ids of the memos the AI isn't done with yet.
  const waitingIds = () => new Set(sent.filter((n) => n.memo != null).map((n) => String(n.id)));
  // The thread a place shows, or a memo is in (with `waiting`, the ids of those not done yet).
  function threadOf(p, waiting) {
    const n = p.add && p.add.n != null ? String(p.add.n) : null;
    const of = p.part != null ? String(p.part) : n == null ? "" : waiting && !waiting.has(String(p.id)) && hasPart(p.screen, n) ? n : `+${n}`;
    return `${p.screen}\n${of}`;
  }

  // The talk as the server keeps it (whole: from a send, or read), or an entry of it (an event): in
  // the order of ids. The whole talk is as the server had it when it answered, and an event may
  // have come since: an entry this page has with more answers stays as it is here, and so does
  // one newer than any the server had.
  function takeTalk(list, whole) {
    const fine = list.filter((e) => e && typeof e.screen === "string" && typeof e.memo === "string");
    if (whole) {
      const answers = (e) => (Array.isArray(e.replies) ? e.replies.length : 0);
      const here = new Map(talk.map((e) => [String(e.id), e]));
      const newest = fine.reduce((most, e) => Math.max(most, Number(e.id) || 0), 0);
      talk = fine.map((e) => { const had = here.get(String(e.id)); return had && answers(had) > answers(e) ? had : e; })
        .concat(talk.filter((e) => (Number(e.id) || 0) > newest));
    } else for (const entry of fine) talk = talk.filter((e) => String(e.id) !== String(entry.id)).concat(entry);
    talk.sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
    drawTalk();
    if (current && current.root) current.schedule();
  }

  function loadTalk() {
    fetch(talkUrl, { cache: "no-store" })
      .then((reply) => (reply.ok ? reply.json() : null))
      .then((body) => { if (body && Array.isArray(body.talk)) takeTalk(body.talk, true); })
      .catch(() => { /* none to show */ });
  }

  // The box's first line: the part's number and name, the screen's id and name, the number to
  // add and the element's text, or the screen's id and a "+" for what to add there. A number to
  // add not sent yet (steps, the elements it can be on: chainOf) shows them in turn, from its
  // element outwards, each a chip that moves the number there; the one it is on now pressed, and
  // one with a number, or a number to add, of its own as that number, not to be pressed.
  function islandHead(place, steps) {
    const def = liveScreens.get(place.screen) || {};
    if (place.part != null) {
      const item = (def.items || {})[place.part] || {};
      const rough = current && current.rough ? current.rough.has(place.part) : false;
      const color = (current && current.colors.get(place.part)) || NO_COLOR;
      return [h("span", { class: ["fm-num", color.num, rough && "is-rough"].filter(Boolean).join(" "), text: place.part }),
        item.name && h("span", { class: "fm-ask-name", text: item.name })];
    }
    if (place.add && place.add.n != null) {
      const num = h("span", { class: "fm-num is-new", text: place.add.n });
      if (!steps) return [num, place.add.text && h("span", { class: "fm-ask-name", text: place.add.text })];
      const s = current;
      const others = pendingAdds(place.screen).filter((p) => p.add.n != null && placeId(p) !== placeId(place));
      const chips = [];
      steps.forEach((el, i) => {
        if (i) chips.push(h("span", { class: "fm-ask-sep", "aria-hidden": "true", text: "›" }));
        const pending = s && s.root ? others.find((p) => elementOn(s, p.add.path, p.add.tag) === el) : null;
        if (el.hasAttribute("data-n")) chips.push(h("span", { class: "fm-num", text: el.getAttribute("data-n") }));
        else if (pending) chips.push(h("span", { class: "fm-num is-new", text: pending.add.n }));
        else chips.push(h("button", { type: "button", class: "fm-ask-step", "data-step": String(i), "aria-pressed": String(el === place.el), text: stepText(el) }));
      });
      return [num, h("span", { class: "fm-ask-steps" }, chips)];
    }
    return [h("span", { class: "fm-id", text: place.screen }), place.add
      ? h("span", { class: "fm-num is-new", text: "+" })
      : def.name && h("span", { class: "fm-ask-name", text: def.name })];
  }

  // The box's first line drawn again, after its place or its steps changed.
  function drawHead() {
    const { box, head, place, steps } = island;
    const kids = islandHead(place, steps);
    head.replaceChildren(...kids.filter(Boolean), head.querySelector(".fm-ask-close"));
    box.setAttribute("aria-label", headLabel(place, kids));
  }

  // The box's name: its first line's words; a number to add's, its number and its element's text.
  const headLabel = (place, kids) => (place.add && place.add.n != null ? [place.add.n, place.add.text]
    : kids.map((el) => el && el.textContent)).filter(Boolean).join(" ");

  // Opens the box for a place, or closes it when it is open for that place already.
  function toggleIsland(s, place, steps) {
    if (island && placeId(island.place) === placeId(place)) closeIsland();
    else openIsland(place, steps);
  }

  // steps: for a number to add not sent yet, the elements it can move to (chainOf). One kept
  // unsent is in the box again, and no longer among those closed.
  function openIsland(place, steps) {
    if (island) closeIsland(true);
    unsent.delete(placeId(place));
    const hint = place.add ? (place.add.n != null ? T.askNew : T.askHere) : T.ask;
    if (!(steps && place.add && place.add.n != null && place.el && !waitingAdd(place) && !postingAdd(place))) steps = null;
    const kids = islandHead(place, steps);
    const close = h("button", { type: "button", class: "fm-ask-close", title: T.close, "aria-label": T.close, text: "×" });
    const head = h("header", { class: "fm-ask-head" }, kids, close);
    const log = h("ol", { class: "fm-talk", "aria-live": "polite" });
    // It takes no more than a memo holds, so nothing written is cut off as it is sent.
    const field = h("textarea", { class: "fm-ask-field", rows: "1", maxlength: String(NOTE_CHARS), placeholder: hint, "aria-label": hint });
    const send = h("button", { type: "submit", class: "fm-ask-send", text: talkUrl ? T.send : T.copy });
    const form = h("form", { class: "fm-ask-form" }, field, send);
    const box = h("section", { class: "fm-ask", role: "dialog", "aria-label": headLabel(place, kids) }, head, log, form);
    field.value = typed.get(placeId(place)) || "";
    island = { box, head, place, steps, log, field, send, sending: null, timer: 0, wake: 0, bottom: 16, top: 0 };
    document.body.append(box);
    document.documentElement.classList.add("fm-asking");
    drawTalk(true);
    fitField();
    field.focus({ preventScroll: true });
    if (current) { markPick(current); if (current.root) { current.schedule(); showHover(current, null); } }
  }

  // Closes the box, keeping what was written in it; quiet: as another screen opens, which picks
  // nothing anyway. Else the part picked goes with it. A number to add not sent stays on its
  // element while something is written for it (unsent), and goes with an empty box.
  function closeIsland(quiet) {
    if (!island) return;
    const { box, place, field, timer, wake } = island;
    clearTimeout(timer);
    clearTimeout(wake);
    const id = placeId(place);
    const words = Boolean(field.value.trim());
    if (words) typed.set(id, field.value);
    else typed.delete(id);
    if (words && unsentAdd(place)) unsent.set(id, { screen: place.screen, add: place.add });
    else unsent.delete(id);
    island = null;
    box.remove();
    document.documentElement.classList.remove("fm-asking");
    placeIsland();
    if (quiet || !current) return;
    if (current.pick != null) pick(current, null);
    markPick(current);
    if (current.root) { current.schedule(); showHover(current, null); }
  }

  // Three dots, a shape and no word, while the AI hasn't answered.
  const dots = () => h("li", { class: "fm-talk-wait" }, h("span"), h("span"), h("span"));
  const UNREAD_MS = 3000; // how long a memo the AI hasn't read shows the dots before it says so

  // How long a memo not answered yet shows the dots before it says the AI hasn't read it: for
  // good once the AI has read it, or while the server doesn't say how far it has read (an older
  // serve.mjs); else until UNREAD_MS after it was sent (its time from the server, on this
  // machine). 0 or less: it says so now.
  function unreadIn(entry, now) {
    if (readThrough == null || Number(entry.id) <= readThrough) return Infinity;
    const at = Date.parse(entry.at);
    return Number.isNaN(at) ? 0 : at + UNREAD_MS - now;
  }

  // What was said at the box's place, in turn, the newest last. A memo not answered yet: the
  // dots, or a faint line in their place once it is clear the AI hasn't read it, drawn again when
  // that may change; one the AI is done with and didn't answer, a check after it, with only a name
  // for screen readers. Drawn again, it stays where it was read, and goes on to its end only when
  // it was at its end already, or when the user sends (toEnd), or as the box opens.
  function drawTalk(toEnd) {
    if (!island) return;
    if (island.steps && waitingAdd(island.place)) { island.steps = null; drawHead(); } // sent: it stays where it is
    clearTimeout(island.wake);
    const { log } = island;
    const top = log.scrollTop;
    const atEnd = toEnd === true || log.hidden || log.scrollHeight - log.clientHeight - top <= 2;
    const waiting = waitingIds();
    const key = threadOf(island.place, null);
    const now = Date.now();
    const lines = [];
    let busy = false;
    let wake = Infinity;
    for (const entry of talk) {
      if (threadOf(entry, waiting) !== key) continue;
      const replies = (Array.isArray(entry.replies) ? entry.replies : []).filter((r) => r && typeof r.text === "string");
      const waits = waiting.has(String(entry.id));
      const quiet = !replies.length && !waits && Boolean(entry.done);
      lines.push(h("li", { class: "fm-talk-me", text: entry.memo },
        quiet && h("span", { class: "fm-talk-done", role: "img", "aria-label": T.noAnswer, text: "✓" })));
      for (const r of replies) lines.push(h("li", { class: "fm-talk-ai", text: r.text }));
      if (replies.length || !waits) continue;
      const left = unreadIn(entry, now);
      if (left > 0) {
        lines.push(dots());
        busy = true;
        wake = Math.min(wake, left);
      } else lines.push(h("li", { class: "fm-talk-unread", text: T.unread }));
    }
    if (island.sending != null) { lines.push(h("li", { class: "fm-talk-me is-sending", text: island.sending }), dots()); busy = true; }
    log.replaceChildren(...lines);
    log.hidden = !lines.length;
    log.setAttribute("aria-busy", String(busy));
    if (wake < Infinity) island.wake = setTimeout(drawTalk, wake + 20);
    placeIsland();
    log.scrollTop = atEnd ? log.scrollHeight : top;
  }

  // The talk box at the window's bottom, at most 480px wide and no wider than the spec, in the middle
  // of it: beside the device, so it covers none of the device and the part picked shows on it, or
  // under it; else, on a unit with no screen, in the middle of the window. Above the bar when the two would meet. How far it, or the bar with no box
  // open, reaches up (--fm-island) lets the spec scroll its last lines clear of it (fermata.css).
  // Reaching higher than it did, as an answer comes, it leaves its part's first line in view.
  function placeIsland() {
    const viewWidth = document.documentElement.clientWidth;
    const viewHeight = document.documentElement.clientHeight;
    const b = bar && bar.getBoundingClientRect();
    const barTop = b && b.height ? viewHeight - b.top : 0;
    let reach = barTop;
    let was = 0; // the top of the box as it was
    if (island) {
      const { box } = island;
      let left = 16;
      let right = viewWidth - 16;
      const s = current;
      if (s && s.stage && s.layout) {
        const spec = s.spec.getBoundingClientRect();
        if (spec.width >= 320) { left = Math.max(left, spec.left); right = Math.min(right, spec.right); }
      }
      if (right - left < 320) { left = 8; right = viewWidth - 8; }
      const width = Math.min(480, right - left);
      const x = left + (right - left - width) / 2;
      island.bottom = barTop && b.left < x + width && b.right > x ? barTop + 8 : 16;
      box.style.width = `${width}px`;
      box.style.left = `${x}px`;
      box.style.bottom = `${island.bottom}px`;
      box.style.maxHeight = `${islandMost()}px`;
      was = island.top;
      island.top = viewHeight - island.bottom - box.offsetHeight;
      reach = Math.max(reach, viewHeight - island.top);
    }
    if (reach) document.documentElement.style.setProperty("--fm-island", `${Math.ceil(reach + 16)}px`);
    else document.documentElement.style.removeProperty("--fm-island");
    if (island && island.top < was && PANES.matches) clearRow(current, was);
  }

  // The first line of the part the box is for, when it showed over the box as that was, or is on
  // its way into view, and the box is over it now: its row in view again.
  function clearRow(s, was) {
    const row = s && s.pick != null && !s.off.has(s.pick) && rowOf(s, s.pick);
    if (!row) return;
    const { bottom } = row.querySelector(".fm-row-head").getBoundingClientRect();
    if (goingTo(s, paneOf(s, s.spec)).till || (bottom <= was && bottom > island.top - 8)) showRow(s, s.pick, false);
  }

  // How tall the box may be: 45% of the window's height, from 160px to 440px. Over the spec under
  // the device, less: low enough to leave a part's first line clear of it under the spec's grip,
  // and so none of the wireframe covered; 120px at least, its first line and the line to write in.
  function islandMost() {
    const most = Math.max(160, Math.min(440, Math.round(document.documentElement.clientHeight * 0.45)));
    const s = current;
    if (!s || s.layout !== "under" || paneOf(s, s.spec) !== s.spec) return most;
    const spec = parseFloat(getComputedStyle(s.spec).maxHeight) + 12; // the spec at its tallest, from the window's bottom
    return Math.max(120, Math.min(most, Math.floor(spec - 92 - island.bottom)));
  }

  // The line to write in grows with what is written, up to five lines, and no taller than the box
  // leaves it under its first line and what was said (its padding, which doesn't shrink, counted
  // whether it shows yet or not), so the line and Send stay in the box in a low window, and what
  // was said gets what is left; past that, it scrolls. What was said, at its end, stays at its end
  // as the line takes more of the box or less.
  function fitField() {
    const { box, head, log, field } = island;
    const atEnd = log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
    const style = getComputedStyle(log);
    const room = islandMost() - (box.offsetHeight - box.clientHeight) - head.offsetHeight
      - (parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)) - (field.parentElement.offsetHeight - field.offsetHeight);
    field.style.height = "auto";
    field.style.height = `${Math.max(36, Math.min(field.scrollHeight + 2, 116, Math.floor(room)))}px`;
    placeIsland();
    if (atEnd) log.scrollTop = log.scrollHeight;
  }

  // A word on Send for a while: Copied, or that sending failed.
  function flash(text) {
    const { send } = island;
    clearTimeout(island.timer);
    send.textContent = text;
    island.timer = setTimeout(() => { if (send.isConnected) send.textContent = talkUrl ? T.send : T.copy; }, 2600);
  }

  // Send: served, the words as a memo at the box's place, at once; they show at once, and stay
  // in the line to write in when they can't be sent. Opened as a file, the memo copied as a note.
  // The line takes NOTE_CHARS characters, but words put back in it (restoreIsland) can be more:
  // the first NOTE_CHARS go, and the rest stays in the line, to send next.
  async function sendAsk() {
    const box = island;
    if (!box || box.sending != null) return;
    const whole = box.field.value;
    const chars = Array.from(whole.replace(/\r\n?/g, "\n").trim());
    const memo = chars.slice(0, NOTE_CHARS).join("").trimEnd();
    const rest = chars.slice(NOTE_CHARS).join("").trimStart();
    if (!memo) return;
    const { place } = box;
    const note = Object.assign({ screen: place.screen }, place.part != null ? { part: place.part } : {}, place.add ? { add: place.add } : {}, { memo });
    if (!talkUrl) {
      clip(copyText([note]), () => {
        if (place.add && place.add.n != null && !copied.some((c) => placeId(c) === placeId(place))) copied.push({ screen: place.screen, add: place.add });
        unsent.delete(placeId(place)); // copied: kept unsent only by a box closed before the copy was done
        if (island !== box) return;
        drawTalk();
        box.field.value = rest;
        fitField();
        flash(T.copied);
      }, box.field);
      return;
    }
    box.sending = memo;
    box.field.value = rest;
    typed.delete(placeId(place));
    // A number to add being sent keeps its number, dashed on its element, as the box is left.
    const post = place.add ? { screen: place.screen, add: place.add } : null;
    if (post) posting.push(post);
    fitField();
    drawTalk(true);
    let body = null;
    try {
      const reply = await fetch(notesUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Fermata": "notes" },
        body: JSON.stringify({ notes: [note] }),
      });
      body = reply.ok ? await reply.json() : null;
    } catch (err) {
      body = null;
    }
    box.sending = null;
    if (post) posting.splice(posting.indexOf(post), 1);
    if (body && Array.isArray(body.notes)) {
      takeSent(body);
      return;
    }
    // Not sent: the words go back to the box's place, in the box open there (this one, or one
    // opened there again meanwhile) or kept for it (typed; a number to add's, with its place:
    // unsent). Alone, as they were written, the rest left in the line included; with words
    // written there meanwhile, before them, a line between.
    const id = placeId(place);
    const open = island && placeId(island.place) === id ? island : null;
    const later = open ? open.field.value : typed.get(id) || "";
    const back = !later.trim() || later === rest ? whole : `${memo}\n\n${later}`;
    if (open) {
      open.field.value = back;
      fitField();
      drawTalk();
      flash(T.sendFailed);
    } else {
      typed.set(id, back);
      if (unsentAdd(place)) unsent.set(id, { screen: place.screen, add: place.add });
    }
    if (current && current.root) current.schedule();
  }

  function listenForIsland() {
    // A press on the box's buttons (Send, close, a chip) leaves the focus where it is: a text of
    // the table being changed would end its change at the press, and the bar that brings could
    // come up under the pointer before the release, taking the click. The change ends as the user
    // presses somewhere else or presses Enter. The line to write in takes the focus as ever.
    document.addEventListener("mousedown", (event) => {
      const button = island && event.target instanceof Element ? event.target.closest("button") : null;
      if (button && island.box.contains(button)) event.preventDefault();
    });
    document.addEventListener("submit", (event) => {
      if (!island || event.target !== island.box.querySelector(".fm-ask-form")) return;
      event.preventDefault();
      sendAsk();
    });
    document.addEventListener("click", (event) => {
      if (!island || !(event.target instanceof Element)) return;
      if (event.target.closest(".fm-ask-close")) closeIsland();
      const step = event.target.closest(".fm-ask-step");
      if (step && island.box.contains(step)) moveAdd(Number(step.getAttribute("data-step")));
    });
    // A chip under the pointer tints its element; off it, the tint goes back.
    for (const type of ["mouseover", "mouseout"]) {
      document.addEventListener(type, (event) => {
        const step = island && island.steps && current && current.root && event.target instanceof Element ? event.target.closest(".fm-ask-step") : null;
        if (!step || !island.box.contains(step)) return;
        showHover(current, null, type === "mouseover" ? island.steps[Number(step.getAttribute("data-step"))] : null);
      });
    }
    document.addEventListener("input", (event) => { if (island && event.target === island.field) fitField(); });
    // Enter sends, Shift+Enter breaks the line; Enter while an input method composes only ends
    // the composing. Esc closes the box.
    document.addEventListener("keydown", (event) => {
      if (!island || event.target !== island.field || event.isComposing || event.keyCode === 229) return;
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendAsk();
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeIsland();
      }
    });
    // A window of another height leaves the line to write in another room.
    window.addEventListener("resize", () => { if (island) fitField(); });
  }

  // The box open as --done reloads the page, to open again after (restoreIsland): its place,
  // what was written in it, and whether a number was being added; what was written and not sent
  // in the boxes closed before, on every screen (typed), to be there again as each opens; the
  // numbers to add not sent (unsent), the open box's too; and the numbers to add not done yet on
  // every screen, which none given after may be.
  function keepIsland() {
    const open = island ? placeId(island.place) : null;
    const closed = Array.from(typed).filter(([id, text]) => id !== open && text.trim());
    if (!island && !adding && !closed.length) return;
    const place = island ? Object.assign({}, island.place) : null;
    if (place) delete place.el;
    const fresh = Array.from(unsent.values()).concat(island && unsentAdd(island.place) ? [place] : []);
    const taken = [];
    for (const id of liveScreens.keys()) for (const p of pendingAdds(id)) if (p.add.n != null) taken.push([id, String(p.add.n)]);
    if (place && place.add && place.add.n != null) taken.push([place.screen, String(place.add.n)]);
    try {
      sessionStorage.setItem(ISLAND, JSON.stringify({ place, text: island ? island.field.value : "", adding, typed: closed, unsent: fresh, taken }));
    } catch (err) { /* it opens closed, and the boxes empty */ }
  }

  // A number to add that the AI has since written is its part's; an element to number is found
  // again by its place in the screen; a place pressed is the screen's. What was written in a box
  // closed goes back to its place, a number to add's to its part's once the AI has written it;
  // the open box's goes after any a closed box left at the place it opens at. A number to add not
  // sent stays on its element with what was written for it; the spec having a part of that number
  // since (the AI wrote it for another memo), it takes the next number on its screen instead, in
  // the order the numbers were, for none of what was written is that part's.
  function restoreIsland() {
    let kept = null;
    try { kept = JSON.parse(sessionStorage.getItem(ISLAND) || "null"); sessionStorage.removeItem(ISLAND); } catch (err) { kept = null; }
    const taken = (kept && Array.isArray(kept.taken) ? kept.taken : []).filter((pair) => Array.isArray(pair) && typeof pair[0] === "string");
    const takenOn = (screen) => taken.filter((pair) => pair[0] === screen).map((pair) => pair[1]);
    const renamed = new Map(); // a number to add not sent, by its place as kept: as it is now
    const fresh = (kept && Array.isArray(kept.unsent) ? kept.unsent : []).filter((p) => p && typeof p === "object" && liveScreens.has(p.screen)
      && p.add && typeof p.add === "object" && /^\d+$/.test(String(p.add.n)) && typeof p.add.path === "string");
    for (const p of fresh.sort((a, b) => Number(a.add.n) - Number(b.add.n))) {
      const n = hasPart(p.screen, p.add.n) ? nextNumber(p.screen, takenOn(p.screen)) : String(p.add.n);
      const now = { screen: p.screen, add: Object.assign({}, p.add, { n }) };
      taken.push([p.screen, n]);
      renamed.set(placeId(p), now);
    }
    const open = kept && kept.place && typeof kept.place === "object" ? renamed.get(placeId(kept.place)) : null;
    for (const now of renamed.values()) if (now !== open) unsent.set(placeId(now), now);
    for (const pair of kept && Array.isArray(kept.typed) ? kept.typed : []) {
      if (!Array.isArray(pair) || typeof pair[0] !== "string" || typeof pair[1] !== "string" || !pair[1].trim()) continue;
      const [id, text] = pair;
      const screen = id.slice(0, id.indexOf("\n"));
      const add = /\n\+(\d+)$/.exec(id);
      typed.set(renamed.has(id) ? placeId(renamed.get(id)) : add && hasPart(screen, add[1]) ? `${screen}\n${add[1]}` : id, text);
    }
    const s = current;
    if (!kept || !s || !s.root && !s.spec || !canNote(s.id)) return;
    if (kept.adding && s.adder) setAdding(true);
    let place = kept.place && typeof kept.place === "object" && kept.place.screen === s.id ? kept.place : null;
    if (!place) return;
    const n = place.part != null ? String(place.part) : place.add && place.add.n != null ? String(place.add.n) : null;
    if (!open && n != null && hasPart(s.id, n)) place = { screen: s.id, part: n };
    else if (place.part != null) return;
    else if (place.add && place.add.n != null) {
      const at = open || place;
      const el = s.root ? elementOn(s, at.add.path, at.add.tag) : null;
      place = el ? Object.assign({}, at, { el }) : { screen: s.id };
    } else place = { screen: s.id }; // what was asked to be added there is the screen's talk
    if (typeof kept.text === "string" && kept.text.trim()) {
      const before = typed.get(placeId(place));
      typed.set(placeId(place), before && before !== kept.text ? `${before}\n${kept.text}` : kept.text);
    }
    if (place.part != null) pick(s, place.part);
    openIsland(place, place.el ? chainOf(s, place.el) : null);
  }

  // ----- adding a number -----

  function setAdding(on) {
    hideTip();
    adding = on;
    const s = current;
    if (s && s.adder) showAdding(s);
    if (!on && island && island.place.add && !waitingAdd(island.place)) closeIsland();
  }

  function showAdding(s) {
    s.stage.classList.toggle("is-adding", adding);
    s.adder.setAttribute("aria-pressed", String(adding));
    if (!adding) showHover(s, null);
    else if (document.activeElement && s.root.contains(document.activeElement)) document.activeElement.blur();
  }

  // An add sent and not done yet, or copied: its dashed number stays.
  function waitingAdd(place) {
    const id = placeId(place);
    return newAdds(place.screen).some((p) => placeId(p) === id);
  }

  // An add being sent: its memo posted, the server's word not back yet.
  function postingAdd(place) {
    const id = placeId(place);
    return posting.some((p) => placeId(p) === id);
  }

  // A number to add neither sent, being sent, nor copied.
  const unsentAdd = (place) => Boolean(place.add) && place.add.n != null && !waitingAdd(place) && !postingAdd(place);

  // A list of places with each place once, the first of it staying.
  function onceEach(list) {
    const seen = new Set();
    return list.filter((p) => { const id = placeId(p); if (seen.has(id)) return false; seen.add(id); return true; });
  }

  // The numbers to add on a screen, and the places pressed, sent and not done yet, or copied:
  // each as a place.
  function newAdds(screen) {
    const waiting = waitingIds();
    const whole = (add) => Boolean(add) && typeof add === "object" && (add.n != null ? typeof add.path === "string" : Array.isArray(add.at));
    return onceEach(talk.filter((e) => e.screen === screen && whole(e.add) && waiting.has(String(e.id)))
      .map((e) => ({ screen, add: e.add }))
      .concat(copied.filter((c) => c.screen === screen)));
  }

  // Those, and those being sent, and the numbers to add written for in a box since closed and
  // not sent: all a screen shows dashed, besides the box's.
  const pendingAdds = (screen) => onceEach(newAdds(screen)
    .concat(posting.filter((p) => p.screen === screen), Array.from(unsent.values()).filter((p) => p.screen === screen)));

  // The next number on a screen: one more than its parts', its elements' (its html's, or the
  // screen shown's, setup's too), those to add, and any more given (restoreIsland's).
  function nextNumber(id, more) {
    let most = 0;
    const take = (n) => { if (/^\d+$/.test(String(n))) most = Math.max(most, Number(n)); };
    const def = liveScreens.get(id) || {};
    Object.keys(def.items || {}).forEach(take);
    const within = current && current.id === id && current.root ? current.root : htmlOf(def);
    for (const el of within.querySelectorAll("[data-n]")) take(el.getAttribute("data-n"));
    for (const p of pendingAdds(id)) if (p.add.n != null) take(p.add.n);
    for (const n of more || []) take(n);
    return String(most + 1);
  }

  // An element's place in the screen: its place among its parent's elements, from 0, each step
  // from the screen's top, ">" between.
  function pathOf(root, el) {
    const steps = [];
    for (let e = el; e && e !== root; e = e.parentElement) steps.unshift(Array.prototype.indexOf.call(e.parentElement.children, e));
    return steps.join(">");
  }

  // The element at a place in the screen now, if it has that tag; else null.
  function elementOn(s, path, tag) {
    if (typeof path !== "string" || !path) return null;
    let el = s.root;
    for (const step of path.split(">")) { el = el && el.children[Number(step)]; }
    return el && el !== s.root && (!tag || el.localName === tag) ? el : null;
  }

  // A screen's html as it is written, read once: no setup has changed it.
  const templates = new WeakMap();
  function htmlOf(def) {
    if (!templates.has(def)) {
      const t = document.createElement("template");
      t.innerHTML = typeof def.html === "string" ? def.html : "";
      templates.set(def, t.content);
    }
    return templates.get(def);
  }

  // Whether the screen's html has the element at its place, with its tag and classes: if not,
  // setup drew it (a row of a list, from data).
  function inHtml(def, path, el) {
    let node = htmlOf(def);
    for (const step of path.split(">")) { node = node && node.children[Number(step)]; }
    if (!node || node.localName !== el.localName) return false;
    const own = (node.getAttribute("class") || "").split(/\s+/).filter(Boolean);
    return own.every((c) => el.classList.contains(c));
  }

  // What an element says, on one line, at most 80 characters: a field's hint or value, a
  // dropdown's choice, an image's alt, else its text.
  function textOfElement(el) {
    const raw = el.matches("input, textarea") ? el.getAttribute("placeholder") || el.value || ""
      : el.localName === "select" ? (el.selectedOptions[0] ? el.selectedOptions[0].textContent : "")
        : el.localName === "img" ? el.getAttribute("alt") || "" : el.textContent;
    const text = Array.from(String(raw).replace(/\s+/g, " ").trim());
    return text.length > 80 ? `${text.slice(0, 79).join("")}…` : text.join("");
  }

  // Whether an element shows: a box with a width and a height, seen.
  function seen(el) {
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0)) return false;
    const style = getComputedStyle(el);
    return style.visibility === "visible" && Number(style.opacity) > 0;
  }

  // What a press at target would add a number to: the innermost element there (a text's, its
  // element; in an SVG, the SVG), or, when it doesn't show (seen), the one it is in that does.
  // { part } an element with a number of its own, which a press picks; { el } any other element
  // of the screen, in a numbered part or round one too; {} the screen's frame itself.
  function addTarget(s, target) {
    let el = target && target.nodeType === 3 ? target.parentElement : target;
    for (let e = el; e && e !== s.root; e = e.parentElement) if (e.localName === "svg") el = e;
    while (el && el !== s.root && !seen(el)) el = el.parentElement;
    if (!el || el === s.root || !s.root.contains(el)) return {};
    if (el.hasAttribute("data-n")) return { part: el.getAttribute("data-n") };
    return { el };
  }

  // The elements a number to add on el can move to, for the talk box's first line: el and those
  // it is in that show, from it outwards, up to the one in the screen's frame; the nearest
  // ADD_STEPS.
  const ADD_STEPS = 5;
  function chainOf(s, el) {
    const list = [];
    for (let e = el; e && e !== s.root && s.root.contains(e) && list.length < ADD_STEPS; e = e.parentElement) {
      if (e === el || seen(e)) list.push(e);
    }
    return list;
  }

  // An element on the talk box's first line, in a word or a few: its own text, short (a field's
  // hint or value, a picture's alt), else what it is, by its wireframe part or its tag.
  const STEP_CLASSES = {
    "wf-row": "row", "wf-list": "list", "wf-bar": "bar", "wf-text": "text", "wf-meta": "text", "wf-title": "title",
    "wf-button": "button", "wf-link": "link", "wf-input": "input", "wf-select": "select", "wf-toggle": "toggle",
    "wf-area": "area", "wf-rough": "area", "wf-empty": "message",
  };
  const STEP_TAGS = {
    button: "button", a: "link", input: "input", textarea: "input", select: "select", ul: "list", ol: "list", li: "item",
    table: "table", tr: "row", td: "cell", th: "cell", img: "image", svg: "image", canvas: "image", video: "image", picture: "image",
    h1: "title", h2: "title", h3: "title", h4: "title", h5: "title", h6: "title", p: "text", span: "text", strong: "text",
    em: "text", b: "text", i: "text", small: "text", label: "label", hr: "line", form: "form", nav: "menu",
  };
  const STEP_CHARS = 12;
  function stepText(el) {
    const own = el.matches("input, textarea, select, img") ? textOfElement(el)
      : Array.from(el.childNodes, (node) => (node.nodeType === 3 ? node.textContent : "")).join(" ");
    const text = Array.from(own.replace(/\s+/g, " ").trim());
    if (text.length) return text.length > STEP_CHARS ? `${text.slice(0, STEP_CHARS - 1).join("").trimEnd()}…` : text.join("");
    const cls = Array.from(el.classList).find((c) => STEP_CLASSES[c]);
    return T.step[cls ? STEP_CLASSES[cls] : STEP_TAGS[el.localName] || "area"];
  }

  // The talk box's place for an element: its number, where it is, what it is, and the number of
  // the part it is in, if any (inside).
  function addPlace(s, el, n) {
    const local = inLayer(s, s.layer.getBoundingClientRect());
    const root = local(s.root.getBoundingClientRect());
    const r = local(el.getBoundingClientRect());
    const path = pathOf(s.root, el);
    const cls = Array.from((el.getAttribute("class") || "").replace(/\s+/g, " ").trim()).slice(0, 200).join("");
    const text = textOfElement(el);
    const state = addressState(s.def, s.state);
    const part = el.parentElement ? el.parentElement.closest("[data-n]") : null;
    const inside = part && part !== s.root && s.root.contains(part) ? part.getAttribute("data-n") : null;
    const add = Object.assign({ n, path, tag: el.localName }, cls ? { class: cls } : {}, text ? { text } : {},
      inside != null ? { inside } : {},
      { rect: [r.left - root.left, r.top - root.top, r.width, r.height].map(Math.round) },
      inHtml(s.def, path, el) ? {} : { setup: true }, state ? { state } : {});
    return { screen: s.id, add, el };
  }

  // While adding a number: every event in the screen stops here. The pointer over an element
  // tints it; a press opens the talk box for it, or for what to add where it was pressed.
  function onAddEvent(s, event) {
    if (!adding || s !== current) return;
    const target = event.target instanceof Node ? event.target : null;
    if (!target || !s.root.contains(target)) return; // the badges answer as ever
    event.stopPropagation();
    if (ADD_KEEP.has(event.type) && event.cancelable) event.preventDefault();
    if (event.type === "mouseover") showHover(s, target);
    else if (event.type === "mouseout" && !(event.relatedTarget instanceof Node && s.root.contains(event.relatedTarget))) showHover(s, null);
    else if (event.type === "click") pressToAdd(s, target, event);
  }

  function pressToAdd(s, target, event) {
    const found = addTarget(s, target);
    if (found.part != null) {
      pressPart(s, found.part);
      showHover(s, target);
      return;
    }
    if (s.pick != null) pick(s, null);
    if (found.el) {
      // An element with a number to add already, open in the box, written for in one closed,
      // being sent, sent or copied: that one, with what was written for it.
      const open = island && island.place.screen === s.id && island.place.add && island.place.add.n != null ? [island.place] : [];
      const same = open.concat(pendingAdds(s.id)).find((p) => p.add.n != null && (p.el === found.el || elementOn(s, p.add.path, p.add.tag) === found.el));
      if (same) toggleIsland(s, Object.assign({}, same, { el: found.el }), chainOf(s, found.el));
      else {
        // The box open closes first: a number to add written for keeps its element and its
        // number, and the next is this one's; an empty box's number goes, to be this one's.
        closeIsland(true);
        openIsland(addPlace(s, found.el, nextNumber(s.id)), chainOf(s, found.el));
      }
    } else {
      // Where it was pressed on the wireframe at its own size, as look.mjs's places are.
      const root = s.root.getBoundingClientRect();
      const state = addressState(s.def, s.state);
      const k = zoomOf(s);
      openIsland({ screen: s.id, add: Object.assign({ at: [(event.clientX - root.left) / k, (event.clientY - root.top) / k].map(Math.round) }, state ? { state } : {}) });
    }
    showHover(s, target);
  }

  // A chip on the talk box's first line pressed: the number to add moves to its element, with its
  // dashed box and the tint; what was written stays.
  function moveAdd(i) {
    const s = current;
    const el = island && island.steps ? island.steps[i] : null;
    if (!s || !s.root || !el || !el.isConnected || island.place.screen !== s.id || el === island.place.el) return;
    island.place = addPlace(s, el, island.place.add.n);
    drawHead();
    s.schedule();
    showHover(s, null);
    island.field.focus({ preventScroll: true });
  }

  // The element a number is being added to in the talk box, on screen s, or null.
  const addingEl = (s) => (island && island.place.screen === s.id && island.place.add && island.place.add.n != null
    && island.place.el && island.place.el.isConnected ? island.place.el : null);

  // The tint over the element a press would number (none over a part with a number, or the
  // screen's frame), else over the one the talk box adds a number to. el: a chip's element, under
  // the pointer.
  function showHover(s, target, el) {
    const found = target && adding ? addTarget(s, target) : {};
    tint(s, adding ? el || found.el || addingEl(s) : null);
  }

  function tint(s, el) {
    s.tinted = el;
    if (!el) { if (s.hover) s.hover.hidden = true; return; }
    if (!s.hover) { s.hover = h("span", { class: "fm-hover" }); s.layer.prepend(s.hover); }
    const r = inLayer(s, s.layer.getBoundingClientRect())(el.getBoundingClientRect());
    Object.assign(s.hover.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    s.hover.hidden = false;
  }

  // The numbers to add, as the badges are placed: the box's, those written for in a box since
  // closed and not sent, those being sent, and those sent and not done yet, or copied. Each a
  // dashed box round its element and its number on its top right corner, dashed too, in the
  // page's color; a place pressed, a "+" there. Pressing one opens its talk box. None on a screen
  // that takes no notes: they are on the spec as it is now.
  function drawNews(s, base) {
    if (!canNote(s.id)) return;
    const list = pendingAdds(s.id);
    if (island && island.place.add && island.place.screen === s.id && !list.some((p) => placeId(p) === placeId(island.place))) list.push(island.place);
    if (!s.news && !list.length) return;
    if (!s.news) { s.news = h("div", { class: "fm-news" }); s.layer.append(s.news); }
    s.newPlaces = new Map();
    const kids = [];
    const local = inLayer(s, base);
    const root = local(s.root.getBoundingClientRect());
    const k = zoomOf(s);
    const size = badgeSize(k);
    const mark = (place, x, y, text) => {
      const badge = h("span", { class: "fm-badge is-new", text });
      badge.style.left = `${Math.min(Math.max(x, size / 2), base.width / k - size / 2)}px`;
      badge.style.top = `${y}px`;
      s.newPlaces.set(badge, place);
      kids.push(badge);
    };
    for (const place of list) {
      if (place.add.n == null) {
        mark(place, root.left + place.add.at[0], root.top + place.add.at[1], "+");
        continue;
      }
      const el = place.el && place.el.isConnected ? place.el : elementOn(s, place.add.path, place.add.tag);
      if (!el || !el.getClientRects().length) continue;
      const r = local(el.getBoundingClientRect());
      const box = h("span", { class: "fm-new-box" });
      Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
      kids.unshift(box);
      mark(Object.assign({}, place, { el }), r.right, r.top, place.add.n);
    }
    s.news.replaceChildren(...kids);
  }

  // ---------- walk: presses replayed in look mode, for look.mjs --walk ----------

  // `?look&press=4,1=text,@512,830`, each press encoded on its own so typed text and places may
  // hold commas; read raw, since URLSearchParams would decode those commas too. null without
  // `press`. A walk shows no badges (fermata.css), since the person using the app sees none.
  const PRESS = LOOK ? readPress(location.search) : null;
  if (PRESS) document.documentElement.classList.add("fm-walk");
  // `&max=5000`: the most of the page's height look.mjs shoots, so a place is read on that image.
  const MAX_HEIGHT = Number(PARAMS.get("max")) || Infinity;
  let toasted = null; // the toast of the press under way, as one line

  function readPress(search) {
    for (const part of search.slice(1).split("&")) {
      if (part === "press" || part.startsWith("press=")) return part.slice(6).split(",").filter(Boolean).map(decode);
    }
    return null;
  }

  // A press by number: "4" the first visible element numbered 4 (where its badge sits), "4.2"
  // the second; "1=text" types into 1, "1.2=text" into the second.
  const STEP = /^(\d+)(?:\.(\d+))?(?:=([\s\S]*))?$/;
  // A press by place on the image of the walk so far: "@512,830" is 512/1000 of its width from
  // the left and 830/1000 of its height from the top; "@512,830=text" types there.
  const POINT = /^@(\d+),(\d+)(?:=([\s\S]*))?$/;
  const UNTYPED = /^(checkbox|radio|button|submit|reset|file|image)$/;
  // What a press by place can press: a control, or a numbered part the screen's setup listens on.
  const CONTROL = 'a, button, input, select, textarea, label, summary, [role="button"]';
  // How far (CSS px) from the box of something pressable a place with nothing pressable under it
  // still presses it: the place an AI picks on an image can be a little off.
  const NEAR = 22;

  // Time for setup timers, outcomes and badges to finish; cheap under virtual time.
  const settle = () => new Promise((done) => setTimeout(done, 100));

  // What a press can change on the page (besides a toast): the screen and its state, its markup,
  // the controls' values. A unit with no screen has only itself.
  const snapshot = (s) => (s.root ? [
    s, s.state, s.root.innerHTML,
    Array.from(s.root.querySelectorAll("input, select, textarea"), (el) => `${el.value} ${el.checked}`).join("\n"),
  ] : [s]);
  const same = (a, b) => a.every((value, i) => value === b[i]);
  const shown = (el) => el.getClientRects().length > 0;

  const optionFor = (select, text) =>
    Array.from(select.options).find((o) => o.label.trim() === text.trim() || o.value.trim() === text.trim());
  const typeable = (el) => el.matches("select, textarea") || (el.matches("input") && !UNTYPED.test(el.type));

  // Why text can't go into el, or null.
  function cantType(el, text, handle) {
    if (el.matches("select")) return optionFor(el, text) ? null : `${current.id}'s ${handle} has no option "${text}"`;
    return typeable(el) ? null : `${current.id}'s ${handle} can't be typed into`;
  }

  // The whole text at once, then input and change, as when a person finishes typing.
  function type(el, text) {
    el.focus();
    if (el.matches("select")) el.selectedIndex = optionFor(el, text).index;
    else el.value = text;
    for (const name of ["input", "change"]) el.dispatchEvent(new Event(name, { bubbles: true }));
  }

  // A place on the image of the walk so far, x and y from 0 to 1, as a point on the page. look.mjs
  // shot that image after the same presses as now, from the page's top, the window's width wide
  // and the page's height high (cut at `max`), so the place is on the page as it is now.
  function placeOf(x, y) {
    const width = window.innerWidth;
    const height = Math.min(pageHeight(current), MAX_HEIGHT);
    return { left: Math.min(x * width, width - 0.5), top: Math.min(y * height, height - 0.5) };
  }

  // The element at a point on the page. A window shorter than the page (look.mjs's height pass)
  // scrolls to the point to find it, then back.
  function elementAt({ left, top }) {
    const scrolled = window.scrollY;
    if (top < scrolled || top >= scrolled + window.innerHeight) {
      window.scrollTo({ left: window.scrollX, top: top - window.innerHeight / 2, behavior: "instant" });
    }
    const el = document.elementFromPoint(left - window.scrollX, top - window.scrollY);
    if (window.scrollY !== scrolled) window.scrollTo({ left: window.scrollX, top: scrolled, behavior: "instant" });
    return el;
  }

  // What pressing el presses, or null: a control (a label stands for its field) or a numbered
  // part the screen's setup listens on; for typing, only a field or a dropdown.
  function pressable(el, typing) {
    const target = el.matches("label") && el.control ? el.control : el;
    if (!current.root.contains(target)) return null;
    if (typing) return typeable(target) ? target : null;
    return target.matches(CONTROL) || (target.matches("[data-n]") && current.handled.has(target.getAttribute("data-n")))
      ? target : null;
  }

  // What a press at a point presses: what is under it, else the nearest thing within NEAR px of
  // it, by its box ({ el, near: true }); on a tie the one inside the other, then the first in the
  // page. null when there is neither.
  function targetAt(point, typing) {
    for (let node = elementAt(point); node && node !== current.root && current.root.contains(node); node = node.parentElement) {
      const el = pressable(node, typing);
      if (el) return { el };
    }
    let best = null;
    for (const node of current.root.querySelectorAll(`${CONTROL}, [data-n]`)) {
      const el = pressable(node, typing);
      if (!el) continue;
      for (const r of node.getClientRects()) {
        const dx = Math.max(r.left + window.scrollX - point.left, 0, point.left - r.right - window.scrollX);
        const dy = Math.max(r.top + window.scrollY - point.top, 0, point.top - r.bottom - window.scrollY);
        const distance = Math.hypot(dx, dy);
        if (distance > NEAR || (best && (distance > best.distance || (distance === best.distance && !best.node.contains(node))))) continue;
        best = { el, near: true, distance, node };
      }
    }
    return best && { el: best.el, near: true };
  }

  // The numbered part el is in, as a press by number names it: "4", or "4.2" for the second
  // of more than one 4 showing. null outside any.
  function partOf(el) {
    const part = el.closest("[data-n]");
    if (!part || !current.root.contains(part)) return null;
    const n = part.getAttribute("data-n");
    const all = current.api.els(n).filter(shown);
    const k = all.indexOf(part) + 1;
    return all.length > 1 && k > 0 ? `${n}.${k}` : n;
  }

  // One press on the current screen: { miss } when it can't be done (the walk stops there),
  // { note } when it did nothing, { toast } when it showed one, { choices } on a dropdown, else {};
  // a press by place also gives the part it hit, { hit }, when there is one, and { near: true }
  // when it pressed what was near the place rather than under it.
  async function press(step) {
    if (!current.root) return { miss: `${current.id} has no screen to press` };
    const at = step.match(POINT);
    if (at) return pressAt(step, at);
    const m = step.match(STEP);
    if (!m) return { miss: `can't read "${step}"` };
    const [, n, k, text] = m;
    const handle = step.split("=", 1)[0];
    const el = current.api.els(n).filter(shown)[(k ? Number(k) : 1) - 1];
    if (!el) return { miss: `${current.id} has no ${handle}` };
    const problem = text !== undefined && cantType(el, text, handle);
    if (problem) return { miss: problem };
    return pressOn(el, text);
  }

  // A press by place. Pressing or typing where there is nothing for it is a slip, not the walk's
  // end: it notes so and goes on.
  async function pressAt(step, [, x, y, text]) {
    if (Number(x) > 1000 || Number(y) > 1000) return { miss: `can't read "${step}"` };
    const typing = text !== undefined;
    const target = targetAt(placeOf(Number(x) / 1000, Number(y) / 1000), typing);
    if (!target) return { note: typing ? "nothing to type into there" : "nothing to press there" };
    const hit = partOf(target.el);
    const found = { ...(hit ? { hit } : {}), ...(target.near ? { near: true } : {}) };
    const problem = typing && cantType(target.el, text, hit || "dropdown there");
    if (problem) return { ...found, miss: problem };
    return { ...found, ...(await pressOn(target.el, text)) };
  }

  // Presses el as a person would: types the text in, or else clicks it, once the focus has left
  // where it was; a dropdown lists its choices instead.
  async function pressOn(el, text) {
    if (el.closest(":disabled")) return { note: "disabled" };
    // A dropdown opens to its choices, which a screenshot can't show: report them instead.
    if (text === undefined && el.matches("select")) return { choices: Array.from(el.options, (o) => o.label.trim()) };
    const before = snapshot(current);
    toasted = null;
    if (text !== undefined) {
      type(el, text);
    } else {
      // A tap elsewhere takes the focus away, so "on leaving the field" handlers run.
      if (document.activeElement && document.activeElement !== el) document.activeElement.blur();
      el.click();
    }
    await settle();
    if (toasted) return { toast: toasted };
    return text === undefined && same(before, snapshot(current)) ? { note: "nothing changed" } : {};
  }

  // Presses each step in turn from the opening screen, then reports on <html data-fm-walk>:
  // { at: the screen it ended on, steps: [{ press, from, to, hit, near, note | miss | toast | choices }] }.
  async function walk(steps) {
    // A button in a form would submit it and reload the page.
    document.addEventListener("submit", (event) => event.preventDefault(), true);
    // A blinking caret in a typed field would make the same walk shoot different images.
    document.documentElement.style.caretColor = "transparent";
    const done = [];
    await settle();
    for (const step of steps) {
      const from = current.id;
      const result = await press(step);
      done.push({ press: step, from, to: current.id, ...result });
      if (result.miss) break;
    }
    document.documentElement.setAttribute("data-fm-walk", JSON.stringify({ at: current.id, steps: done }));
    current.schedule(); // badges and data-fm-height once more, after the walk's last change
  }

  // ---------- start ----------

  function start() {
    ready = true;
    const lang = document.documentElement.lang;
    T = /^ko\b/i.test(lang) ? LABELS.ko : /^zh\b/i.test(lang) ? LABELS.zh : LABELS.en;
    if (versionsData) useVersion(versionsData.current.version);
    if (BEFORE) useBefore();
    // Only serve.mjs adds these meta tags; look mode doesn't use them.
    const appMeta = metaContent("fermata-app");
    if (!LOOK && /^https?:\/\/[^/\s]/i.test(appMeta)) app = appMeta.replace(/\/+$/, "");
    const events = metaContent("fermata-events");
    if (!LOOK && /^\/(?!\/)/.test(events) && /^https?:$/.test(location.protocol) && typeof EventSource === "function") {
      startWatch();
      follow(events);
    }
    if (NOTES_ON) startNotes(events);
    if (!LOOK) {
      listenForPicks();
      listenForTips();
      listenForReading();
      listenForScroll();
      listenForOverview();
      listenForMore();
      listenForVersions();
      listenForFlow();
    }
    syncNav();
    if (firstId() == null && watchState) showBlank();
    if ((firstId() == null && !LOOK) || current) return;
    openAddress();
    if (NOTES_ON) restoreIsland();
    if (PRESS && current) walk(PRESS);
    if (watchPending) showWatched(false);
  }

  // What the address names: the overview, the flow page, or a screen in a state of it; else the first screen. Look
  // mode shows no other screen in place of one it doesn't have: it says a height of 0, for look.mjs.
  function openAddress() {
    const first = firstId();
    const wanted = readHash();
    if (atOverview()) {
      showOverview();
    } else if (atFlow()) {
      showFlow();
    } else if (LOOK && !defOf(wanted.id || first)) {
      document.documentElement.setAttribute("data-fm-height", "0");
    } else if (defOf(wanted.id)) {
      render(wanted.id, wanted.state);
      tidyAddress(wanted.id, wanted.state);
    } else {
      render(first);
      // An unknown #id would make Back land on nothing: point the address at the first screen.
      if (wanted.id) setAddress(hashFor(first), false);
    }
  }

  // Tabs, Back/Forward and hand-typed addresses. No #id means the first screen; #/ the overview; #/flow the flow page.
  // Where the page isn't already, the user goes on their own, and Watch is off: the page sets the
  // address and shows what it names at once.
  window.addEventListener("hashchange", () => {
    if (!ready) return;
    closeVerMenu();
    if (replay) leaveReplay(followAddress, true);
    else followAddress();
  });
  function followAddress() {
    if (atOverview()) { if (!overview && screens.size) { pauseWatch(); showOverview(); } return; }
    if (atFlow()) { if (!flowPage && screens.size) { pauseWatch(); showFlow(); } return; }
    const wanted = readHash();
    const id = wanted.id || firstId();
    if (!defOf(id)) return;
    if (!current || current.id !== id) pauseWatch();
    const state = stateOf(defOf(id), wanted.state);
    if (!current || current.id !== id || current.state !== state) render(id, state);
    tidyAddress(id, wanted.state);
  }

  window.addEventListener("resize", () => { hideTip(); if (current) current.schedule(); });
  // Printed, a desktop's wireframe is at its own size (fermata.css shows it smaller on screen
  // only): as printing starts its badges are placed for that size, at once, and after it for the
  // screen again.
  window.addEventListener("beforeprint", () => {
    printing = true;
    if (current) finishActing(current);
    if (!current || !current.root) return;
    cancelFrame(current.raf);
    placeBadges(current);
  });
  window.addEventListener("afterprint", () => {
    printing = false;
    if (current) current.schedule();
  });
  if (document.fonts) document.fonts.ready.then(() => { if (current) current.schedule(); });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else setTimeout(start);

  // What the spec's files call. Those loaded while the page is open (loadWatched) call it too, and what
  // each gives is put aside by its script.
  const staged = () => (document.currentScript && stagingByScript.get(document.currentScript)) || null;
  window.fermata = {
    screen(id, def) {
      const box = staged();
      if (box) { box.screens.set(fileOf(id), def || {}); return; }
      liveScreens.set(String(id), def || {});
      openCache = null;
      if (!ready) return;
      if (versionsData) useVersion(atVersion);
      syncNav();
      if (overview) showOverview();
      else if (flowPage) showFlow();
      else if (!current) render(String(id));
    },
    // Loaded from flows.js, before the screens. A later call replaces the earlier one.
    flows(list) {
      const box = staged();
      if (box) {
        const read = readFlows(list);
        box.flows = read || (Array.isArray(list) && !list.length) ? { list: read } : null;
        return;
      }
      liveEntries = readFlows(list);
      if (!atLatest()) return;
      entries = liveEntries;
      entryIndex = 0;
      featureIndex = 0;
      if (entries && current) pickFlow(current.id, true);
      if (ready) syncNav();
    },
    // Loaded from versions.js, which version.mjs writes, after flows.js and before the screens: the
    // versions of the spec, and, for each kept, what its flows.js and screens' files call in place of
    // this (`{ const fermata = v; … }`). Look mode shows the spec as it is now, and keeps none of them
    // but with `&marks`.
    versions(meta) {
      const box = staged();
      if (box) box.versions = readVersions(meta);
      else if (!LOOK || MARKS) versionsData = readVersions(meta);
    },
    _snapshot(version) {
      const kept = { list: null, screens: new Map() };
      const all = (staged() || { snapshots }).snapshots;
      if (!LOOK || MARKS) all.set(version, kept);
      return {
        screen(id, def) { kept.screens.set(String(id), def || {}); },
        flows(list) { kept.list = list; },
        // Screens as an earlier version kept has them.
        reuse(from, ids) {
          const { screens: earlier } = all.get(from) || { screens: new Map() };
          for (const id of ids) if (earlier.has(id)) kept.screens.set(id, earlier.get(id));
        },
      };
    },
  };
})();
