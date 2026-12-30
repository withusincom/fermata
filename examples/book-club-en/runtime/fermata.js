/* fermata 0.8.0 */
/*
 * fermata runtime: one screen spec page.
 * Top: from flows.js, the entry pages as tabs; under the selected one, its features, the selected
 *      feature's `goal` in a faint line, and the
 *      current screen between the screens of the selected feature that lead to it and those it
 *      leads to, each a card with a small preview (and the units with no screen right beside it
 *      in the list, each a card without one),
 *      or else a tab per screen (when there are two or more). `#S-01` in the address opens that screen.
 *      It all stays at the window's top, on the line of entry pages, or of tabs, the spec's title
 *      first, which opens the overview (below), after it the spec's versions (with versions.js,
 *      below) and what the colors on the page now stand for (markKey), and at its right end the
 *      current screen's id and name once the screen's head has scrolled out of view.
 * Left: the screen's wireframe in a device frame, with numbered badges, and a toolbar above it:
 *       Spec | Live (below), then its `states`, and last the button that adds a number (below);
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
 * own, and a dot beside the id of a screen that has a `want` or is new. Look mode shows none of it.
 * A change confirmed and still to be built (`unbuilt`) shows the same way in a color of its own: a
 * tag alone when it is `true`, a tagged box when it says what is left.
 * With versions.js (version.mjs writes it), the line at the top has the versions of the spec. One
 * kept before opens to read only: no text to change, question to answer, talk box, number to add
 * or Live (canNote), and what the user wrote on the spec as it is now stays as it was. What a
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
 * its question (unsureBar). None of it in look mode.
 * A unit with no screen (`device: "none"`) shows only the right side, centred: no device, badges,
 * states or Spec | Live, and its setup never runs.
 * The overview (`#/`, an address no screen can have): in place of a screen, the spec's title and a
 * line of counts, what the version changed, what is confirmed and not built, what is planned and
 * what is to confirm, by screen, and a table of every screen.
 * Look mode (`index.html?look#S-01`): only the device, for look.mjs's screenshots. With
 * `&press=…` it first presses parts in order, by number (`4`, `1=text`) or by place on the image
 * (`@512,830`, `@512,830=text`), and shows no badges (look.mjs --walk).
 * Served by serve.mjs: with --app (<meta name="fermata-app">), a screen the app has today with an
 * address in it gets Spec | Live in the toolbar, and Live shows the app there in the device;
 * serve.mjs --show (<meta name="fermata-events">) moves the page to a screen. Opened as a file,
 * neither shows.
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
  // A route's parameters (:id, [id], [...slug], {id}, *), as look.mjs reads them.
  const ROUTE_PARAM = /:[\p{L}\p{N}_]+|\[[^\]]*\]|\{[^}]*\}|\*/u;
  const HOT_MS = 5000; // how long a part named by serve.mjs --show --n stands out
  // A part of one name that moves to a screen from this many other screens or more is a menu they
  // share (a sidebar, a tab bar): its ways in show once, not a line per screen.
  const MENU_SCREENS = 4;

  // Look mode: fermata.css hides all but the device, and each badge placement writes
  // the page's height to <html data-fm-height>, so look.mjs can size its screenshot.
  const LOOK = new URLSearchParams(location.search).has("look");
  if (LOOK) document.documentElement.classList.add("fm-look");
  // Badges are placed before the next frame; in look mode on a timer instead, because a
  // headless browser may read the page without drawing a frame (look.mjs's height pass).
  const nextFrame = LOOK ? (fn) => setTimeout(fn) : (fn) => requestAnimationFrame(fn);
  const cancelFrame = LOOK ? (id) => clearTimeout(id) : (id) => cancelAnimationFrame(id);
  // The page's height from its top, as look mode writes it.
  const pageHeight = (s) => Math.ceil(s.page.getBoundingClientRect().bottom + window.scrollY);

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
      spec: "설계서", live: "라이브", newTab: "새 탭에서 열기",
      // The button that shows a desktop's wireframe at its own size, or fitted beside the spec again.
      full: "실제 크기로 보기", fit: "설명 옆에 맞춰 보기",
      fold: "설명 접고 펴기", // the grip of the spec under the device
      sample: "예시 문구", // the tooltip of a sample value in the wireframe (wf-sample)
      // The overview: its line of counts, the title over its table and the table's heads.
      count: {
        screens: (n) => `화면 ${n}`, want: (n) => `변경 예정 ${n}`, unsure: (n) => `확인 필요 ${n}`,
        unbuilt: (n) => `미구현 ${n}`, changes: (n) => `변경 ${n}`,
      },
      screenList: "화면", screen: "화면", parts: "항목", version: "버전", updated: "수정일",
      send: "보내기", copy: "복사", copied: "복사했어요", sendFailed: "보내지 못했어요", sent: "보냄", undo: "되돌리기",
      reply: "직접 입력", close: "닫기", addNumber: "번호 추가",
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
      spec: "Spec", live: "Live", newTab: "Open in a new tab",
      full: "Show at actual size", fit: "Fit beside the spec",
      fold: "Fold or unfold the spec",
      sample: "Sample text",
      count: {
        screens: (n) => `${n} screen${n === 1 ? "" : "s"}`, want: (n) => `${n} planned`, unsure: (n) => `${n} to confirm`,
        unbuilt: (n) => `${n} unbuilt`, changes: (n) => `${n} changed`,
      },
      screenList: "Screens", screen: "Screen", parts: "Parts", version: "Version", updated: "Updated",
      send: "Send", copy: "Copy", copied: "Copied", sendFailed: "Couldn't send", sent: "Sent", undo: "Undo",
      reply: "Your answer", close: "Close", addNumber: "Add a number",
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
      spec: "设计稿", live: "实时", newTab: "在新标签页打开",
      full: "按实际尺寸显示", fit: "适应说明栏并排显示",
      fold: "折叠或展开说明栏",
      sample: "示例文本",
      count: {
        screens: (n) => `页面 ${n}`, want: (n) => `计划变更 ${n}`, unsure: (n) => `待确认 ${n}`,
        unbuilt: (n) => `未实现 ${n}`, changes: (n) => `变更 ${n}`,
      },
      screenList: "页面", screen: "页面", parts: "项目", version: "版本", updated: "更新日期",
      send: "发送", copy: "复制", copied: "已复制", sendFailed: "发送失败", sent: "已发送", undo: "撤销",
      reply: "直接输入", close: "关闭", addNumber: "添加编号",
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
  let live = false;     // Live picked over Spec; kept from screen to screen
  let fullSize = false; // a desktop's wireframe at its own size, above the spec; kept from screen to screen
  let folded = false;   // the spec under the device folded to its first line; kept from screen to screen
  let overview = null;  // the overview, while it shows in place of a screen
  let entryBar = null;  // flows.js's entry pages, on the line that stays at the window's top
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
  // it (ver, as verOf gives it) first, then a `want` on it, then an `unbuilt`. None in look mode:
  // its images show the screen, which has no color.
  const colorOf = (item, ver) => (LOOK ? null : ver ? `is-ver-${ver.ver}` : wantOn(item) ? "is-want" : unbuiltOn(item) ? "is-unbuilt" : null);

  // The colors of a screen's parts by number: { num, box }, its number's (colorOf) and, as the
  // class of the boxes round its elements, that of what the version did to it, or of a `want` or
  // an `unbuilt` of its own; null for none. A screen the version added or took out whole has no
  // boxes: they would be round every part.
  function partColors(id, def) {
    const colors = new Map();
    const diff = diffOf(id);
    for (const [n, item] of LOOK ? [] : Object.entries(def.items || {})) {
      const ver = verOf(diff, n);
      const box = ver ? !ver.whole && `fm-outline is-ver-${ver.ver}` : hasWant(item) ? "fm-outline" : hasUnbuilt(item) && "fm-outline is-unbuilt";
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

  let versionsData = null;        // { current: { version, updated, note, unbuilt }, history: [{ version, updated, note, order }] }; null without versions.js, and in look mode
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
  // numbers to add; and Live. Only the spec as it is now does: a version kept before, and a screen
  // taken out, are to read.
  const canNote = (id) => NOTES_ON && atLatest() && !isDeletedScreen(id);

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

  // Puts a version on the page, the spec as it is now or one kept, with the one kept before it, and,
  // while what it changed shows, the screens it took out. What is selected in the navigation stays
  // so where this version has it, by name. The caller draws the page.
  function useVersion(version) {
    const entry = entries && entries[entryIndex];
    const feature = entry && entry.features[featureIndex];
    const mine = version === versionsData.current.version ? null : keptVersions().find((v) => v.version === version);
    const kept = mine ? keptVersion(mine) : { version: versionsData.current.version, screens: liveScreens, entries: liveEntries };
    ({ version: atVersion, screens, entries } = kept);
    entryIndex = entries && entry ? Math.max(0, entries.findIndex((e) => e.name === entry.name)) : 0;
    featureIndex = entries && feature ? Math.max(0, entries[entryIndex].features.findIndex((f) => f.name === feature.name)) : 0;
    const before = keptVersions().filter((v) => v.version < atVersion).pop();
    prior = before ? keptVersion(before) : null;
    deletedScreens = new Map(diffOn && prior ? Array.from(prior.screens).filter(([id]) => !screens.has(id)) : []);
    goneFrom = goneFeatures();
    diffs.clear();
    openCache = null;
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
  // screens alone, export.mjs, may have none of them then).
  function versionList() {
    const { current: now } = versionsData;
    const updated = latestOf([now.updated].concat(Array.from(liveScreens.values(), (def) => def.updated)));
    return [Object.assign({}, now, { updated })].concat(keptVersions().filter((v) => snapshots.get(v.version).screens.size).reverse());
  }

  // After the spec's title on the line at the top: the version on the page, to pick another, each
  // with the date it was last changed and its note in the tooltip; and, for one with a version kept
  // before it, whether what it changed shows.
  function versionBar() {
    if (!versionsData) return null;
    const list = versionList();
    const pick = h("select", { class: "fm-ver-pick", "aria-label": T.version, title: list.find((v) => v.version === atVersion).note },
      list.map((v) => h("option", { value: v.version, selected: v.version === atVersion, title: v.note, text: [`v${v.version}`, v.updated].filter(Boolean).join(" · ") })));
    pick.addEventListener("change", () => showVersion(Number(pick.value), diffOn));
    const toggle = prior && h("button", { type: "button", class: "fm-diff-btn", "aria-pressed": String(diffOn), text: T.verDiff });
    if (toggle) toggle.addEventListener("click", () => showVersion(atVersion, !diffOn));
    return h("div", { class: "fm-ver-bar" }, pick, toggle);
  }

  // Another version on the page, or this one with what it changed shown or not: the overview, or
  // the screen that was on it, or the version's first where it doesn't have that one. What was
  // being written stays a note, and the control that was pressed keeps the focus.
  function showVersion(version, on) {
    if (editing) finishEdit(false);
    hideTip();
    const at = document.activeElement;
    const control = at && at.closest(".fm-ver-bar") ? `.${at.className}` : null;
    diffOn = on;
    useVersion(version);
    syncNav();
    if (overview) {
      showOverview();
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

  // Replace the address (no history entry) or push it (a new entry, so Back returns).
  function setAddress(hash, push) {
    if (location.hash === hash) return;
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
    if (entries) {
      if (tabBar) tabBar.remove();
      tabBar = null;
      buildFlows();
    } else {
      if (flowBox) { flowBox.remove(); entryBar.remove(); }
      flowBox = null;
      entryBar = null;
      syncTabs();
    }
  }

  function markNav() {
    if (flowBox) markFlows();
    else markTab();
  }

  // The line that stays at the window's top: the screens' tabs, or flows.js's entry pages.
  const topLine = () => tabBar || entryBar;

  // First on that line, the spec's title, which opens the overview, its versions (versionBar), and a
  // rule after them, before which markKey puts what the colors stand for; none for a page with
  // neither. Last, the current screen's id and name, shown
  // once its head has scrolled out of view (markHere): for the eye only, as the screen's head says
  // them.
  function titleLink() {
    const title = document.title.trim();
    const versions = versionBar();
    return (title || versions) && [title && h("a", { class: "fm-doc", href: OVERVIEW, text: title }), versions, h("span", { class: "fm-doc-rule", "aria-hidden": "true" })];
  }
  const hereBox = () => h("span", { class: "fm-here", "aria-hidden": "true" }, h("span", { class: "fm-here-id" }), h("span", { class: "fm-here-name" }));

  // The title marked while the overview shows.
  function markTitle() {
    const link = topLine() && topLine().querySelector(".fm-doc");
    if (link) setCurrent(link, Boolean(overview), "page");
  }

  // Before the rule on that line, what each color on the page now stands for, in the words its tag
  // has: those in the spec, or the overview, and on the tabs or the selected feature's cards, but
  // not on what the state picked doesn't have (markStates); none of them, no key. For the eye only,
  // as every place with a color says it in words too.
  function markKey() {
    const line = topLine();
    if (LOOK || !line) return;
    const old = line.querySelector(".fm-key");
    if (old) old.remove(); // first: on the line of tabs, its own colors would count
    const drawn = [overview || (current && current.spec), tabBar || flowBox.querySelector(".fm-path")].filter(Boolean);
    const items = [["is-ver-add", T.ver.add], ["is-ver-mod", T.ver.mod], ["is-ver-del", T.ver.del], ["is-unbuilt", T.unbuilt], ["is-want", T.want]]
      .filter(([color]) => drawn.some((el) => Array.from(el.querySelectorAll(`.${color}`)).some((node) => !node.closest(`.${STATE_OFF}`))));
    if (!items.length) return;
    const key = h("span", { class: "fm-key", "aria-hidden": "true" }, items.map(([color, text]) => h("span", { class: `fm-key-item ${color}`, text })));
    const rule = line.querySelector(".fm-doc-rule");
    if (rule) rule.before(key);
    else line.prepend(key);
  }

  // The screen's id and name at the line's right end while the screen's head is above what shows of
  // the spec; none on the overview.
  function markHere(s) {
    const line = topLine();
    const here = line && line.querySelector(".fm-here");
    if (!here) return;
    const head = s && s.spec ? s.spec.querySelector(".fm-head") : null;
    const on = Boolean(head) && head.getBoundingClientRect().bottom <= shownIn(paneOf(s, s.spec)).top;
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

  // With versions.js the line stays, for the versions on it, over a spec of one screen too.
  function syncTabs() {
    const ids = listedScreens();
    if (ids.length < 2 && !versionsData) {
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
    tabBar.replaceChildren(...[titleLink(), tabs, hereBox()].flat().filter(Boolean));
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

  // The entry pages on a line of their own, at the window's top, and under it the selected one's
  // panel.
  function buildFlows() {
    if (!flowBox) {
      entryBar = h("nav", { class: "fm-entries" });
      flowBox = h("header", { class: "fm-flows" });
      for (const el of [entryBar, flowBox]) el.addEventListener("click", onFlowClick);
      document.body.prepend(entryBar, flowBox);
    }
    const entry = entries[entryIndex];
    entryBar.replaceChildren(...[titleLink(), entries.map((item, i) =>
      h("button", { type: "button", class: "fm-entry", "data-entry": i, text: item.name })), hereBox()].flat().filter(Boolean));
    flowBox.replaceChildren(
      h("div", { class: "fm-panel" },
        h("div", { class: "fm-features" }, entry.features.map((item, i) =>
          h("button", { type: "button", class: "fm-feature", "data-feature": i, text: item.name }))),
        h("p", { class: "fm-goal", hidden: true }),
        h("div", { class: "fm-path" })));
    markFlows();
  }

  // Mark the selected entry page and feature, each kept in view in its row, and say the feature's
  // goal under them (none without one); then lay out the current screen with its neighbours,
  // again only when the feature or the screen changed. On the overview, none is marked.
  function markFlows() {
    if (!flowBox) return;
    const rows = [
      [entryBar, ".fm-entry", (el) => Number(el.getAttribute("data-entry")) === entryIndex],
      [flowBox, ".fm-feature", (el) => Number(el.getAttribute("data-feature")) === featureIndex],
    ];
    for (const [box, selector, isCurrent] of rows) {
      let on = null;
      for (const el of box.querySelectorAll(selector)) {
        const yes = !overview && isCurrent(el);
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
    const key = current ? [entryIndex, featureIndex, ...(versionsData ? [atVersion, diffOn] : []), current.id].join(" ") : "";
    if (path.getAttribute("data-for") !== key) path.replaceWith(pathFor(key));
    markKey();
    const entry = entryBar.querySelector(".fm-entry.is-current");
    if (entry) keepInView(entryBar, entry); // the key before it may be longer now
  }

  // A screen's moves to other screens, back moves left out: { go, n, when } by item number,
  // then outcome order. `when` says which way: the item's name when it has one move, else the
  // outcome's `when` (or the name, without one). A unit with no screen moves nowhere.
  function movesOf(def) {
    const items = (def && deviceOf(def) !== "none" && def.items) || {};
    const moves = [];
    for (const n of sortedKeys(items)) {
      const item = items[n] || {};
      const own = (item.outcomes || []).filter((o) => o && o.go && o.type !== "back");
      for (const o of own) {
        const when = own.length === 1 ? item.name || o.when : o.when || item.name;
        moves.push({ go: String(o.go), n, when: when || "" });
      }
    }
    return moves;
  }

  // A screen's neighbours in a feature's screens: the later ones it goes to (after) and the
  // earlier ones that go to it (before), each once, with the first way there. The units with no
  // screen right after it and right before it in the list are neighbours too, with no way, since
  // no move leads to them: first among those after, last among those before. With none of these,
  // the screen right after or before it, with no way. None for a screen outside the feature.
  // among: the screens, by id, whose moves are read.
  function around(id, list, among) {
    const at = list.indexOf(id);
    const before = [];
    const after = [];
    if (at < 0) return { before, after };
    const later = list.slice(at + 1);
    const has = (side, sid) => side.some((way) => way.sid === sid);
    const noScreen = (sid) => among.has(sid) && deviceOf(among.get(sid)) === "none";
    for (let i = at + 1; i < list.length && noScreen(list[i]); i++) {
      if (list[i] !== id && !has(after, list[i])) after.push({ sid: list[i] });
    }
    for (const move of movesOf(among.get(id))) {
      if (move.go !== id && later.includes(move.go) && !has(after, move.go)) {
        after.push({ sid: move.go, n: move.n, when: move.when });
      }
    }
    for (const sid of list.slice(0, at)) {
      const move = !has(before, sid) && movesOf(among.get(sid)).find((m) => m.go === id);
      if (move) before.push({ sid, n: move.n, when: move.when });
    }
    let first = at;
    while (first > 0 && noScreen(list[first - 1])) first -= 1;
    for (const sid of list.slice(first, at)) {
      if (sid !== id && !has(before, sid)) before.push({ sid });
    }
    if (!after.length && later.length) after.push({ sid: later[0] });
    if (!before.length && at > 0) before.push({ sid: list[at - 1] });
    return { before, after };
  }

  // A screen's neighbours in a feature, and with them every screen the version took out of it, before
  // or after it as they were; one of those, between the neighbours it had.
  function waysRound(id, feature) {
    const had = goneFrom.get(feature);
    if (had && isDeletedScreen(id)) return around(id, had, prior.screens);
    const ways = around(id, feature.screens, screens);
    for (const sid of had || []) {
      if (!isDeletedScreen(sid) || [...ways.before, ...ways.after].some((way) => way.sid === sid)) continue;
      (had.indexOf(sid) < had.indexOf(id) ? ways.before : ways.after).push({ sid });
    }
    return ways;
  }

  // The current screen, in bold, between the cards before and after it in the selected feature;
  // an empty side goes, with its arrow.
  function pathFor(key) {
    const feature = entries[entryIndex].features[featureIndex];
    const def = current && defOf(current.id); // none while a version without it is put on the page
    const { before, after } = def && feature ? waysRound(current.id, feature) : { before: [], after: [] };
    const arrow = () => h("span", { class: "fm-path-arrow", "aria-hidden": "true", text: "→" });
    const mark = def && markOf(current.id, def);
    const nowClass = def && ["fm-now", mark && mark.color, isSkeleton(def) && "is-rough"].filter(Boolean).join(" ");
    return h("div", { class: "fm-path", "data-for": key },
      before.length > 0 && [h("div", { class: "fm-col", role: "group", "aria-label": T.before }, before.map(card)), arrow()],
      def && h("div", { class: nowClass, "data-screen": current.id, title: mark && mark.says },
        h("span", { class: "fm-card-head" }, cardId(current.id), nameAfter(current.id, def)),
        def.purpose && h("span", { class: "fm-now-purpose", text: def.purpose })),
      after.length > 0 && [arrow(), h("div", { class: "fm-col", role: "group", "aria-label": T.after }, after.map(card))]);
  }

  // A screen before or after the current one: a link with a preview, its id and name, and the
  // part and `when` that go there. A unit with no screen: the same, without a preview. A screen
  // with no file yet: a dashed card with its id only; a skeleton: dashed, with all the rest. A new
  // or changed screen has a dot beside its id, and its words in the tooltip (markOf); its preview
  // stays gray. One the version took out: in red, struck through.
  function card(way) {
    const def = defOf(way.sid);
    const href = hashFor(way.sid);
    if (!def) {
      return h("a", { class: "fm-card is-missing", href, "data-screen": way.sid, "aria-label": `${way.sid} · ${T.missing}` },
        h("span", { class: "fm-card-id", text: way.sid }));
    }
    const none = deviceOf(def) === "none";
    const mark = markOf(way.sid, def);
    return h("a", { class: ["fm-card", none && "is-none", mark && mark.color, isSkeleton(def) && "is-rough"].filter(Boolean).join(" "), href, "data-screen": way.sid, title: mark && mark.says },
      !LOOK && !none && preview(def),
      h("span", { class: "fm-card-text" },
        h("span", { class: "fm-card-head" }, cardId(way.sid), nameAfter(way.sid, def)),
        way.n != null && h("span", { class: "fm-cue" }, h("span", { class: "fm-cue-n", text: way.n }), way.when ? ` ${way.when}` : "")));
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

  // Cards are plain links (#S-NN); buttons and not-yet-written screens need a hand.
  function onFlowClick(event) {
    const entryButton = event.target.closest(".fm-entry");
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
    // MutationObserver place the badges again, and the layer hides with the badges (a walk, Live).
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
    // A desktop's wireframe shown smaller beside the spec: how much of its size it shows, before
    // the button that adds a number; pressed, at its own size above the spec, and back (layOut).
    // None in look mode, which shows it at its own size.
    const zoomer = !LOOK && device === "desktop" && h("button", { type: "button", class: "fm-zoom", hidden: true });
    // The toolbar: Spec | Live, then the states, then the button that adds a number; in look mode
    // none without states, else as high with none of them, so the device stays where it is from a
    // version to another. Live shows the app's address to open where the states were.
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
      liveFrame: null, // the app, once Live is picked on this screen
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
      mo.disconnect();
      ro.disconnect();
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
    const s = { id, def, state: null, version: atVersion, root: null, toastBox, page, spec, colors: partColors(id, def), going: new Map(), off: new Set(), raf: 0, toastTimer: 0, hot: null, hotTimer: 0 };
    s.schedule = () => { if (!s.raf) s.raf = nextFrame(() => placeBadges(s)); };
    s.stop = () => {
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
        h("h1", { text: document.title.trim() || T.screenList }),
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
    const old = current ? current.page : overview;
    if (current) current.stop();
    if (old) old.replaceWith(page);
    else document.body.append(page);
    const fresh = !overview;
    current = null;
    overview = page;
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
  // table, its screen. A link pressed with a key held
  // (a new tab, a new window) is the browser's.
  function listenForOverview() {
    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || !overview || !overview.contains(target) || event.defaultPrevented) return;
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
      const about = oid != null && Array.from(block.querySelectorAll(".fm-oc")).find((el) => drawn.get(el).o.id === oid);
      if (about) inStateOf(current, n, about);
      if (n != null) spotlight(current, n);
    });
  }

  // Puts a page in place of the current one, or of the overview, makes it current, marks it in the
  // navigation, and lays it out. Another state of the same screen keeps the spec where it was read,
  // and shows its device from the top; so does a screen opened again by Back or a reload, its device
  // going along (keepReading).
  function mount(s, opening, sameScreen) {
    hideTip();
    const old = current ? current.page : overview;
    s.readAt = sameScreen ? current.readAt : (history.state || {}).read || null;
    if (old) {
      old.replaceWith(s.page);
      if (!sameScreen) window.scrollTo(0, 0);
    } else {
      document.body.append(s.page);
    }
    if (overview) leaveOverview();
    current = s;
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
      // How much of its size the wireframe shows, as a number, and what pressing it does; none when
      // it fits whole, or can't fit beside the spec at all.
      s.zoomer.hidden = !(fits >= ZOOM_MIN && fits < 1);
      const says = `${Math.round(zoom * 100)}%`;
      const does = layout === "beside" ? T.full : T.fit;
      if (s.zoomer.textContent !== says) s.zoomer.textContent = says;
      s.zoomer.setAttribute("aria-label", `${says}, ${does}`);
      s.zoomer.title = does;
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
  // was (readOn): another state shows its device from the top.
  function trackPart(s) {
    if (!s.stage || s.folded || s.spec.scrollTop === s.readTo) return;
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
    const els = n == null ? [] : Array.from(s.root.querySelectorAll(numSelector(n))).filter((el) => el.getClientRects().length > 0);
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
    if (s.folded || pane === document.documentElement) return;
    const to = goingTo(s, pane).top;
    const top = shownIn(pane).top + to - pane.scrollTop;
    const at = Array.from(s.spec.querySelectorAll(".fm-own, .fm-table > .fm-row[data-row]"), (el) => ({ el, r: el.getBoundingClientRect() })).find(({ r }) => r.bottom > top);
    s.readAt = to >= 1 && at ? { n: at.el.getAttribute("data-row"), above: (top - at.r.top) / at.r.height } : null;
    clearTimeout(keeping);
    keeping = setTimeout(() => {
      try { if (s === current) history.replaceState({ read: s.readAt }, ""); } catch (err) { /* it opens at its top */ }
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
      if (LOOK) document.documentElement.setAttribute("data-fm-height", String(pageHeight(s)));
      return;
    }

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
    const spots = [];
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
    for (const n of Array.from(numbers).sort(byNumber)) {
      const el = first.get(n);
      if (!el) { spots.push({ n }); continue; }
      const r = local(el.getBoundingClientRect());
      let x = null;
      let y = null;
      // Narrow elements (links, small buttons, short labels): just outside the right edge,
      // level with the middle, so the badge sits beside the text instead of on it; if the
      // element ends at the screen's right edge, just outside its left edge instead.
      if (r.width <= narrow) {
        y = r.top + r.height / 2;
        const right = r.right + BADGE / 2 + 3;
        const left = r.left - BADGE / 2 - 3;
        if (right + BADGE / 2 <= roomRight && clear(right, y) && free(right, y, el)) x = right;
        else if (left - BADGE / 2 >= roomLeft && clear(left, y) && free(left, y, el)) x = left;
      }
      // Then the top-right corner, the top-left corner, along the top edge leftwards from
      // the right corner, and just above the element at its right end, then its left end:
      // the first spot clear of other badges that covers nothing.
      if (x == null) {
        const above = r.top - 2 - BADGE / 2;
        const tries = [[r.right, r.top], [r.left, r.top]];
        for (let along = r.right - BADGE - 2; along - BADGE / 2 >= r.left; along -= BADGE + 2) tries.push([along, r.top]);
        tries.push([r.right - BADGE / 2, above], [r.left + BADGE / 2, above]);
        const spot = tries.find(([tx, ty]) => clear(tx, ty) && open(tx, ty, el));
        if (spot) [x, y] = spot;
      }
      // Nothing fits: the top-right corner anyway. A nested element can sit right under
      // its parent's badge: use its top-left corner, then slide further left.
      if (x == null) {
        y = r.top;
        x = r.right;
        if (!clear(x, y)) x = r.left;
        while (!clear(x, y)) x -= BADGE + 2;
      }
      x = Math.min(Math.max(x, BADGE / 2), base.width / k - BADGE / 2); // never outside the frame
      placed.push({ x, y });
      spots.push({ n, x, y });
    }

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
    if (LOOK) document.documentElement.setAttribute("data-fm-height", String(height));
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
    // A screen the version took out still moves to the others it did.
    const leaving = Boolean(o.go && (screens.has(o.go) || (isDeletedScreen(s.id) && deletedScreens.has(o.go))));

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
    // screen is drawn, and goes only if it is still the one showing.
    const move = () => {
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
    if (overview || (current && current.id !== id)) setAddress(hashFor(id), true);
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

  // Live puts the app in the device in place of the wireframe, its badges, states and toast;
  // the app loads the first time Live is picked on the screen, and stays while Spec shows.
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
  // A screen this page doesn't have is ignored. serve.mjs --done sends { reload: true }; a memo
  // sent, or an answer --reply gave one, { talk: entry }; --notes or --wait that printed notes,
  // how far the agent has read them, { read: id }. A memo this page knows nothing of, as one sent
  // from another tab, isn't among the notes it read: it reads them again, so the memo waits for
  // an answer here too.
  function follow(path) {
    const events = new EventSource(path);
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
      opened = true;
    };
    events.onmessage = (event) => {
      let ask = null;
      try { ask = JSON.parse(event.data); } catch (err) { return; }
      if (ask && ask.reload === true) { reloadForNotes(event.lastEventId); return; }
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
      const id = ask && typeof ask.screen === "string" ? ask.screen : "";
      if (!liveScreens.has(id)) return;
      if (!atLatest()) {
        useVersion(versionsData.current.version);
        syncNav();
        go(id);
      } else if (!current || current.id !== id) go(id);
      if (ask.n != null && ask.n !== "") spotlight(current, String(ask.n));
    };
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
  let editing = null;     // { el, before } while the user changes a text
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
    if (note) el.title = spec;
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
  // unless a text in it is being changed.
  function refreshSpec() {
    const s = current;
    if (!s || !s.spec || editing) return;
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
    showReading(s, true);
  }

  // The questions of the whole spec that take an answer on this page, each as its place and
  // whether it is to be answered before building (risky), in the spec's order: by screen, its own
  // and its own outcomes' first, then by part, a part's own before its outcomes'.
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
    for (const [id, def] of screens) {
      addOwn(def, (more) => notePlace(id, null, more));
      const items = def.items || {};
      for (const n of sortedKeys(items)) addOwn(items[n] || {}, (more) => notePlace(id, n, more));
    }
    return list;
  }

  // A question with no answer, sent or not.
  const unanswered = (p) => !marks.drafts.has(placeKey(p)) && !marks.sent.has(placeKey(p));

  // The questions with no answer yet, of those that take one on this page (questionPlaces): the
  // screens with one of their own (screens), and by screen the numbers of the parts with one on
  // themselves or an outcome (parts), each "risky" when one of them is to be answered before
  // building, else "open". Kept until the notes or the screens change; none in look mode, where no
  // question takes an answer.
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

  // Ends a change: Esc (cancel) puts back the text it had. A changed text becomes the note;
  // emptied, or the same as the spec's, it takes the note out. An answer
  // written takes the place of a choice picked; emptied, it takes the answer out.
  function finishEdit(cancel) {
    const { el, before } = editing;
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
      const spec = textAt(place);
      setDraft(place, text && text !== tidyText(spec) ? { from: spec, to: text } : null);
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
      if (el.firstElementChild) {
        el.textContent = el.textContent;
        if (caretAt && caretAt.el === el && caretAt.offset != null) putCaret(el, caretAt.offset);
      }
      editing = { el, before: el.textContent };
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
  const MAX_HEIGHT = Number(new URLSearchParams(location.search).get("max")) || Infinity;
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
    // Only serve.mjs adds these meta tags; look mode doesn't use them.
    const appMeta = metaContent("fermata-app");
    if (!LOOK && /^https?:\/\/[^/\s]/i.test(appMeta)) app = appMeta.replace(/\/+$/, "");
    const events = metaContent("fermata-events");
    if (!LOOK && /^\/(?!\/)/.test(events) && /^https?:$/.test(location.protocol) && typeof EventSource === "function") follow(events);
    if (NOTES_ON) startNotes(events);
    if (!LOOK) {
      listenForPicks();
      listenForTips();
      listenForReading();
      listenForScroll();
      listenForOverview();
    }
    syncNav();
    const first = firstId();
    if (first == null || current) return;
    const wanted = readHash();
    if (atOverview()) {
      showOverview();
    } else if (defOf(wanted.id)) {
      render(wanted.id, wanted.state);
      tidyAddress(wanted.id, wanted.state);
    } else {
      render(first);
      // An unknown #id would make Back land on nothing: point the address at the first screen.
      if (wanted.id) setAddress(hashFor(first), false);
    }
    if (NOTES_ON) restoreIsland();
    if (PRESS) walk(PRESS);
  }

  // Tabs, Back/Forward and hand-typed addresses. No #id means the first screen; #/ the overview.
  window.addEventListener("hashchange", () => {
    if (!ready) return;
    if (atOverview()) { if (!overview && screens.size) showOverview(); return; }
    const wanted = readHash();
    const id = wanted.id || firstId();
    if (!defOf(id)) return;
    const state = stateOf(defOf(id), wanted.state);
    if (!current || current.id !== id || current.state !== state) render(id, state);
    tidyAddress(id, wanted.state);
  });

  window.addEventListener("resize", () => { hideTip(); if (current) current.schedule(); });
  // Printed, a desktop's wireframe is at its own size (fermata.css shows it smaller on screen
  // only): as printing starts its badges are placed for that size, at once, and after it for the
  // screen again.
  window.addEventListener("beforeprint", () => {
    printing = true;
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

  window.fermata = {
    screen(id, def) {
      liveScreens.set(String(id), def || {});
      openCache = null;
      if (!ready) return;
      if (versionsData) useVersion(atVersion);
      syncNav();
      if (overview) showOverview();
      else if (!current) render(String(id));
    },
    // Loaded from flows.js, before the screens. A later call replaces the earlier one.
    flows(list) {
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
    // this (`{ const fermata = v; … }`). Look mode shows the spec as it is now.
    versions(meta) {
      if (!LOOK) versionsData = readVersions(meta);
    },
    _snapshot(version) {
      const kept = { list: null, screens: new Map() };
      if (!LOOK) snapshots.set(version, kept);
      return {
        screen(id, def) { kept.screens.set(String(id), def || {}); },
        flows(list) { kept.list = list; },
        // Screens as an earlier version kept has them.
        reuse(from, ids) {
          const { screens: earlier } = snapshots.get(from) || { screens: new Map() };
          for (const id of ids) if (earlier.has(id)) kept.screens.set(id, earlier.get(id));
        },
      };
    },
  };
})();
