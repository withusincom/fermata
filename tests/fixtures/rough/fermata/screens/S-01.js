// Written in part, as a draft writes a screen: the field and the button a request touches, and
// what shows their result, exactly; the menu and the theme table held as rough places. Part 1 has
// an open question of its own, part 2 a planned change and an open question.
fermata.screen("S-01", {
  name: "홈",
  purpose: "키워드로 찾고, 테마 표를 본다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "app/home.js",
  route: "#/home",
  html: `
    <div class="wf-rough">위쪽 메뉴: 홈, 테마, 설정</div>
    <input class="wf-input" data-n="1" placeholder="키워드">
    <button type="button" class="wf-button is-primary" data-n="2">찾기</button>
    <p class="wf-empty" data-n="3" hidden></p>
    <div class="wf-rough">테마 표: 수집처 켜고 끄기, 걸음마다 나온 수</div>
  `,
  items: {
    1: { name: "키워드", kind: "input", from: "app/home.js:3", unsure: "키워드는 몇 자까지 받나요?" },
    2: {
      name: "찾기 버튼", kind: "button", from: "app/home.js:4",
      want: "지금은 '검색'이다 (app/home.js:4)", unsure: "누르는 동안 버튼을 막을까요?",
      outcomes: [
        { id: "found", type: "success", when: "맞는 것이 있으면", go: "S-04", from: "app/home.js:11" },
        { id: "none", type: "empty", when: "맞는 것이 없으면", message: "찾는 것이 없어요", show: 3, from: "app/home.js:8", how: "빈 칸으로 찾기" },
      ],
    },
    3: { name: "안내 문구", kind: "message" },
  },
  setup(screen) {
    screen.on(2, "click", () => {
      if (screen.el(1).value.trim()) screen.outcome("found");
      else screen.outcome("none");
    });
  },
});
