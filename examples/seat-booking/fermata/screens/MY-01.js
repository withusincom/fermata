fermata.screen("MY-01", {
  name: "내 예약",
  purpose: "로그인한 사람이 자신의 예약 내역을 보고 로그아웃하는 화면.",
  pre: "로그인한 상태",
  outcomes: [
    {
      id: "need-login", type: "exception", when: "로그인하지 않고 열면",
      text: "안내 없이 로그인 화면이 열린다. 로그인하면 이 화면이 아니라 좌석 목록으로 간다",
      go: "AUTH-01", from: ["src/main.js:14", "src/router.js:23", "src/router.js:24", "src/screens/login.js:52"],
    },
  ],
  version: 4,
  updated: "2026-12-10",
  source: "src/screens/my-reservations.js",
  route: "#/me",
  url: "/#/me",
  seen: "2026-12-09",
  states: { ok: "예약 있음", empty: "예약 없음" },
  html: `<div class="wf-bar">
  <h1 class="wf-title">내 예약</h1>
  <button type="button" class="wf-link" data-n="1">좌석 보기</button>
</div>
<ul data-n="2" class="wf-list"></ul>
<p data-n="3" class="wf-empty" hidden></p>
<button type="button" class="wf-button" data-n="4" style="margin-top:auto">로그아웃</button>`,
  items: {
    1: {
      name: "좌석 보기 링크", kind: "link",
      desc: "좌석 목록으로 간다",
      outcomes: [{ id: "to-seats", type: "success", when: "누르면", go: "SEAT-01", from: "src/screens/my-reservations.js:23", how: "좌석 보기 누르기" }],
    },
    2: {
      name: "예약 목록", kind: "list",
      desc: "내가 한 예약을 본다",
      rules: [
        "시작이 가장 최근인 예약부터 늘어놓는다",
        "모든 예약을 한 번에 보인다",
        "내 예약만 보인다(내 이메일로 저장된 예약)",
        "지난 예약도 지워지지 않고 그대로 남는다. 예약을 취소하거나 바꾸는 버튼은 없다",
      ],
      data: "예약마다 좌석 이름, '12월 9일 14:30 ~ 16:30'처럼 날짜와 시작~끝 시각",
      from: ["src/screens/my-reservations.js:8", "src/screens/my-reservations.js:12", "src/screens/my-reservations.js:15"],
      outcomes: [
        {
          id: "empty", type: "empty", when: "예약이 하나도 없으면", message: "아직 예약이 없어요.", show: 3,
          from: ["src/screens/my-reservations.js:11", "src/messages.js:17"], how: "'예약 없음' 상태 고르기",
        },
      ],
    },
    3: {
      name: "예약 없음 안내", kind: "message",
      desc: "예약이 없음을 알린다",
      pre: "예약이 하나도 없을 때",
      from: "src/screens/my-reservations.js:10",
    },
    4: {
      name: "로그아웃 버튼", kind: "button",
      desc: "로그아웃한다",
      process: "이 브라우저에 저장된 로그인 상태를 지운다",
      from: ["src/screens/my-reservations.js:31", "src/session.js:13"],
      outcomes: [{ id: "logout", type: "success", when: "누르면", text: "로그인 화면으로 간다", go: "AUTH-01", from: "src/screens/my-reservations.js:31", how: "로그아웃 누르기" }],
      na: {
        failure: "입력을 받지 않는다",
        back: "확인 창 없이 바로 로그아웃해 그만둘 단계가 없다",
        error: "서버에 묻지 않고 이 브라우저의 로그인 상태만 지운다",
        exception: "이 화면은 로그인해야 열려 막는 조건이 없다",
      },
    },
  },
  setup(screen) {
    const pad = (n) => String(n).padStart(2, "0");
    const t = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
    const day = (d) => (d.getMonth() + 1) + "월 " + d.getDate() + "일";
    const now = Date.now();
    const H = 60 * 60 * 1000;
    const rows = [
      { seat: "B1", start: new Date(now), hours: 2 },
      { seat: "A1", start: new Date(now - 26 * H), hours: 4 },
      { seat: "A3", start: new Date(now - 50 * H), hours: 1 },
    ];
    screen.on(1, "click", () => screen.outcome("to-seats"));
    screen.on(4, "click", () => screen.outcome("logout"));
    if (screen.state === "empty") {
      screen.outcome("empty");
      return;
    }
    screen.el(2).innerHTML = rows.map((r) => `
      <li class="wf-row">
        <div class="wf-text"><strong class="wf-sample">${r.seat}</strong><span class="wf-meta wf-sample">${day(r.start)} ${t(r.start)} ~ ${t(new Date(r.start.getTime() + r.hours * H))}</span></div>
      </li>`).join("");
  },
});
