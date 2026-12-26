fermata.screen("SEAT-01", {
  name: "좌석 목록",
  purpose: "빈자리 수를 보고 전체/빈자리로 좌석을 골라 보는 화면. 좌석을 누르면 상세로 가서 예약을 시작한다.",
  version: 4,
  updated: "2026-12-10",
  source: "src/screens/seats.js",
  route: "#/seats",
  url: "/#/seats",
  seen: "2026-12-09",
  states: { ok: "정상", nofree: "빈자리 없음", empty: "좌석 없음" },
  html: `<div class="wf-bar">
  <h1 class="wf-title">좌석</h1>
  <button type="button" class="wf-link" data-n="1">내 예약</button>
</div>
<p data-n="2">빈자리 <span class="wf-sample">5</span>석 남았어요</p>
<div class="wf-bar" data-n="3">
  <button type="button" class="wf-button is-primary" data-view="all">전체</button>
  <button type="button" class="wf-button" data-view="free">빈자리</button>
</div>
<ul data-n="4" class="wf-list"></ul>
<p data-n="6" class="wf-empty" hidden></p>`,
  items: {
    1: {
      name: "내 예약 링크", kind: "link",
      desc: "내 예약 화면으로 간다",
      outcomes: [{ id: "to-me", type: "success", when: "누르면", go: "MY-01", from: "src/screens/seats.js:24" }],
    },
    2: {
      name: "빈자리 수", kind: "display",
      desc: "지금 비어 있는 좌석 수를 본다",
      data: "상태가 '빈자리'인 좌석 수. 문구는 '빈자리 N석 남았어요'",
      from: "src/screens/seats.js:18",
    },
    3: {
      name: "보기 전환", kind: "toggle",
      desc: "모든 좌석과 빈자리만 보기를 오간다",
      default: "전체",
      rules: "전체는 모든 좌석, 빈자리는 상태가 '빈자리'인 좌석만 보인다",
      from: "src/screens/seats.js:40",
      outcomes: [
        {
          id: "view", type: "success", when: "'전체'나 '빈자리'를 누르면",
          text: "누른 쪽이 눌린 모양이 된다. 전체 → 빈자리면 빈자리인 좌석만 남고, 빈자리 → 전체면 모든 좌석이 다시 보인다",
          from: ["src/screens/seats.js:55", "src/screens/seats.js:57", "src/screens/seats.js:59"], how: "'빈자리' 누르기",
        },
        { id: "view-free", type: "empty", when: "'빈자리'로 보는데 빈자리가 하나도 없으면", message: "지금은 빈자리가 없어요.", show: 6, from: ["src/screens/seats.js:32", "src/screens/seats.js:50"], how: "'빈자리 없음' 상태를 고른 뒤 '빈자리' 누르기" },
      ],
      na: {
        failure: "고를 수 있는 값은 전체와 빈자리뿐이다",
        back: "누르면 바로 바뀌어 그만둘 단계가 없다",
        error: "이미 불러온 좌석 안에서 고르고 서버에 묻지 않는다",
        exception: "로그인하지 않아도 쓸 수 있고 막는 조건이 없다",
      },
    },
    4: {
      name: "좌석 목록", kind: "list",
      desc: "좌석마다 이름과 구역, 상태를 본다",
      rules: ["좌석 데이터에 적힌 순서대로 늘어놓는다", "모든 좌석을 한 번에 보인다"],
      data: "좌석마다 이름, 구역, 상태(빈자리·사용 중·점검 중)",
      from: ["src/screens/seats.js:3", "src/screens/seats.js:41"],
      outcomes: [
        {
          id: "no-seats", type: "empty", when: "보일 좌석이 하나도 없으면(좌석을 불러오지 못한 경우도 같다)", text: "안내 없이 빈 목록이 된다. 빈자리는 0석으로 보인다",
          from: ["src/screens/seats.js:15", "src/screens/seats.js:41"], how: "'좌석 없음' 상태 고르기",
        },
      ],
      unsure: { text: "지금은 좌석을 불러오지 못하면 안내 없이 빈 목록이 되고 빈자리는 0석으로 보인다. 불러오지 못했다는 안내를 넣을까요?", choices: ["불러오지 못했다는 안내를 넣는다 (추천)", "지금처럼 안내 없이 둔다"] },
    },
    5: {
      name: "좌석 한 줄", kind: "item",
      desc: "좌석을 눌러 그 좌석의 상세를 본다",
      rules: "사용 중·점검 중인 좌석도 눌러서 상세를 볼 수 있다",
      from: "src/screens/seats.js:43",
      outcomes: [{ id: "open", type: "success", when: "좌석을 누르면", go: "SEAT-02", from: "src/screens/seats.js:43", how: "좌석 한 줄 누르기" }],
    },
    6: {
      name: "빈자리 없음 안내", kind: "message",
      desc: "빈자리가 없음을 알린다",
      pre: "'빈자리'로 보는데 빈자리가 하나도 없을 때",
      from: "src/screens/seats.js:50",
    },
  },
  setup(screen) {
    const LABEL = { free: "빈자리", taken: "사용 중", closed: "점검 중" };
    let seats = [
      { name: "A1", zone: "조용한 방", status: "free" },
      { name: "A2", zone: "조용한 방", status: "taken" },
      { name: "A3", zone: "조용한 방", status: "free" },
      { name: "A4", zone: "조용한 방", status: "closed" },
      { name: "B1", zone: "창가", status: "free" },
      { name: "B2", zone: "창가", status: "taken" },
      { name: "B3", zone: "창가", status: "taken" },
      { name: "C1", zone: "스탠딩", status: "free" },
      { name: "C2", zone: "스탠딩", status: "taken" },
    ];
    if (screen.state === "nofree") seats = seats.map((s) => (s.status === "free" ? { ...s, status: "taken" } : s));
    if (screen.state === "empty") seats = [];
    const freeCount = seats.filter((s) => s.status === "free").length;
    screen.el(2).querySelector(".wf-sample").textContent = freeCount;

    let view = "all";
    const draw = (pressed) => {
      const shown = view === "free" ? seats.filter((s) => s.status === "free") : seats;
      screen.el(4).innerHTML = shown.map((s) => `
        <li class="wf-row" data-n="5">
          <div class="wf-text"><strong class="wf-sample">${s.name}</strong><span class="wf-meta wf-sample">${s.zone}</span></div>
          <span class="wf-meta">${LABEL[s.status]}</span>
        </li>`).join("");
      if (view === "free" && shown.length === 0) screen.outcome("view-free");
      else if (pressed) screen.outcome("view");
      else screen.el(6).hidden = true;
    };

    screen.el(3).querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        view = button.dataset.view;
        screen.el(3).querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("is-primary", b === button));
        draw(true);
      });
    });
    screen.on(1, "click", () => screen.outcome("to-me"));
    screen.on(5, "click", () => screen.outcome("open"));
    draw();
    if (screen.state === "empty") screen.outcome("no-seats");
  },
});
