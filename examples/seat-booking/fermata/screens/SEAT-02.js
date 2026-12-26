fermata.screen("SEAT-02", {
  name: "좌석 상세",
  purpose: "고른 좌석의 구역·콘센트·상태를 보고 예약을 시작하는 화면. 빈자리일 때만 예약하기를 누를 수 있다.",
  version: 3,
  updated: "2026-12-10",
  source: "src/screens/seat-detail.js",
  route: "#/seats/:id",
  url: "/#/seats/1",
  seen: "2026-12-09",
  states: {
    ok: "로그인함 · 빈자리",
    loggedout: "로그인 안 함 · 빈자리",
    taken: "사용 중인 좌석",
    closed: "점검 중인 좌석",
    none: "없는 좌석 번호",
  },
  html: `<p data-n="1" class="wf-empty" hidden></p>
<h1 data-n="2" class="wf-title wf-sample">A1</h1>
<div data-n="3" class="wf-text">
  <span>구역 <strong class="wf-sample">조용한 방</strong></span>
  <span>콘센트 <strong>있음</strong></span>
  <span>상태 <strong>빈자리</strong></span>
</div>
<p data-n="4" class="wf-empty" hidden></p>
<div class="wf-bar" style="margin-top:auto">
  <button type="button" class="wf-button" data-n="5">뒤로</button>
  <button type="button" class="wf-button is-primary" data-n="6">예약하기</button>
</div>`,
  items: {
    1: {
      name: "없는 좌석 안내", kind: "message",
      desc: "주소의 좌석이 없음을 알린다",
      pre: "주소의 좌석 번호가 없을 때",
      from: "src/screens/seat-detail.js:13",
    },
    2: { name: "좌석 이름", kind: "display", desc: "어느 좌석인지 본다", data: "좌석 이름(A1…)", from: "src/screens/seat-detail.js:26" },
    3: {
      name: "좌석 정보", kind: "display",
      desc: "좌석의 구역, 콘센트, 상태를 본다",
      data: ["구역(조용한 방·창가·스탠딩)", "콘센트 있음/없음", "상태(빈자리·사용 중·점검 중)"],
      from: ["src/screens/seat-detail.js:29", "src/screens/seat-detail.js:30", "src/screens/seat-detail.js:31"],
      outcomes: [
        {
          id: "no-seat", type: "failure", when: "주소의 좌석 번호가 없으면(좌석을 불러오지 못한 경우도 같다)", message: "없는 좌석이에요.", show: 1,
          from: ["src/screens/seat-detail.js:13", "src/screens/seat-detail.js:15"], how: "'없는 좌석 번호' 상태 고르기",
        },
      ],
    },
    4: {
      name: "예약 불가 안내", kind: "message",
      desc: "이 좌석을 지금 예약할 수 없음을 알린다",
      pre: "좌석이 사용 중이거나 점검 중일 때",
      from: "src/screens/seat-detail.js:33",
    },
    5: {
      name: "뒤로 버튼", kind: "button",
      desc: "앞 화면으로 돌아간다",
      outcomes: [{ id: "back", type: "back", when: "누르면", go: "SEAT-01", from: "src/screens/seat-detail.js:41", how: "뒤로 누르기" }],
    },
    6: {
      name: "예약하기 버튼", kind: "button",
      desc: "이 좌석의 예약 확인 창을 연다",
      pre: "좌석 상태가 '빈자리'일 때 (사용 중·점검 중이면 눌리지 않는다)",
      process: "로그인했는지 이 브라우저에 저장된 로그인 상태로 확인한다",
      from: ["src/screens/seat-detail.js:24", "src/screens/seat-detail.js:36", "src/screens/seat-detail.js:43"],
      outcomes: [
        {
          id: "not-free", type: "exception", when: "좌석이 사용 중이거나 점검 중이면(버튼은 눌리지 않는다)", message: "지금은 예약할 수 없는 자리예요.", show: 4,
          from: "src/screens/seat-detail.js:33", how: "'사용 중인 좌석' 또는 '점검 중인 좌석' 상태 고르기",
        },
        {
          id: "login", type: "exception", when: "로그인하지 않고 누르면", text: "안내 없이 로그인 화면으로 간다. 로그인하면 이 좌석이 아니라 좌석 목록으로 간다",
          go: "AUTH-01", from: ["src/screens/seat-detail.js:44", "src/screens/login.js:52"], how: "'로그인 안 함 · 빈자리' 상태 고르고 예약하기 누르기",
        },
        {
          id: "open", type: "success", when: "로그인한 채 누르면", text: "이 좌석의 예약 확인 창이 열린다",
          go: "SEAT-03", from: "src/screens/seat-detail.js:47", how: "예약하기 누르기",
        },
      ],
      na: {
        failure: "입력을 받지 않는다",
        back: "누르면 바로 창이 열려 그만둘 단계가 없다",
        error: "서버에 묻지 않고 이 브라우저의 로그인 상태만 본다",
      },
    },
  },
  setup(screen) {
    const seats = {
      ok: { name: "A1", zone: "조용한 방", outlet: "있음", status: "빈자리" },
      loggedout: { name: "A1", zone: "조용한 방", outlet: "있음", status: "빈자리" },
      taken: { name: "A2", zone: "조용한 방", outlet: "있음", status: "사용 중" },
      closed: { name: "A4", zone: "조용한 방", outlet: "없음", status: "점검 중" },
    };
    const state = screen.state || "ok";

    if (state === "none") {
      screen.el(2).hidden = true;
      screen.el(3).hidden = true;
      screen.el(6).hidden = true;
      screen.outcome("no-seat");
      screen.on(5, "click", () => screen.outcome("back"));
      return;
    }

    const seat = seats[state];
    screen.el(2).textContent = seat.name;
    screen.el(3).innerHTML = '<span>구역 <strong class="wf-sample">' + seat.zone + "</strong></span>"
      + "<span>콘센트 <strong>" + seat.outlet + "</strong></span>"
      + "<span>상태 <strong>" + seat.status + "</strong></span>";

    screen.on(5, "click", () => screen.outcome("back"));
    if (state === "taken" || state === "closed") {
      screen.el(6).disabled = true;
      screen.outcome("not-free");
      return;
    }
    screen.on(6, "click", () => screen.outcome(state === "loggedout" ? "login" : "open"));
  },
});
