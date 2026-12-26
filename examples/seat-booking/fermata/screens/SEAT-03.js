fermata.screen("SEAT-03", {
  name: "예약 확인 다이얼로그",
  purpose: "좌석 상세에서 예약하기를 누르면 뜨는 창. 이용 시간을 고르고 예약을 확정한다. 예약은 확정한 때부터 바로 시작한다.",
  version: 3,
  updated: "2026-12-10",
  source: "src/screens/reserve-dialog.js",
  route: "(좌석 상세 위 다이얼로그)",
  states: { ok: "정상", limit: "오늘 이미 3번 예약함" },
  html: `<h1 class="wf-title">예약 확인</h1>
<p data-n="1" class="wf-sample">A1 · 조용한 방</p>
<div data-n="2" class="wf-text">
  <span class="wf-meta">이용 시간</span>
  <div class="wf-bar" style="justify-content:flex-start;gap:16px">
    <label><input type="radio" name="hours" value="1"> 1시간</label>
    <label><input type="radio" name="hours" value="2" checked> 2시간</label>
    <label><input type="radio" name="hours" value="4"> 4시간</label>
  </div>
</div>
<p data-n="3" class="wf-empty" hidden></p>
<div class="wf-bar" style="margin-top:auto">
  <button type="button" class="wf-button" data-n="4">취소</button>
  <button type="button" class="wf-button is-primary" data-n="5">확정</button>
</div>`,
  items: {
    1: { name: "좌석 이름·구역", kind: "display", desc: "예약할 좌석이 맞는지 본다", data: "예약하려는 좌석의 이름과 구역", from: "src/screens/reserve-dialog.js:22" },
    2: {
      name: "이용 시간", kind: "select",
      desc: "이용할 시간을 고른다",
      default: "2시간",
      rules: "1시간, 2시간, 4시간 중 하나를 고른다. 시작은 확정한 때이고 끝은 시작에 고른 시간을 더한 때다",
      from: ["src/screens/reserve-dialog.js:7", "src/screens/reserve-dialog.js:8", "src/screens/reserve-dialog.js:49", "src/screens/reserve-dialog.js:50", "src/screens/reserve-dialog.js:51"],
    },
    3: {
      name: "오류 문구", kind: "message",
      desc: "더 예약할 수 없음을 알린다",
      pre: "오늘 이미 3번 예약하고 확정을 눌렀을 때",
      from: ["src/screens/reserve-dialog.js:29", "src/screens/reserve-dialog.js:45"],
    },
    4: {
      name: "취소 버튼", kind: "button",
      desc: "예약을 그만둔다",
      outcomes: [{ id: "cancel", type: "back", when: "누르면", text: "예약하지 않고 창을 닫는다. 좌석 상세가 그대로 보인다", go: "SEAT-02", from: "src/screens/reserve-dialog.js:41", how: "취소 누르기" }],
    },
    5: {
      name: "확정 버튼", kind: "button",
      desc: "고른 시간으로 예약한다",
      rules: [
        "예약은 한 사람이 하루 3번까지다. 오늘 시작하는 예약이 이미 3개면 더 할 수 없다",
        "예약한 뒤에는 취소하거나 시간을 바꿀 수 없다(내 예약에 그런 버튼이 없다)",
        "같은 좌석을 겹치는 시간에 또 예약해도 막지 않는다",
      ],
      process: ["오늘 시작하는 내 예약 수를 센다", "3개 미만이면 예약을 이 브라우저에 저장한다"],
      from: ["src/screens/reserve-dialog.js:9", "src/screens/reserve-dialog.js:11", "src/screens/reserve-dialog.js:12", "src/screens/reserve-dialog.js:13", "src/screens/reserve-dialog.js:44", "src/screens/reserve-dialog.js:52", "src/api.js:36"],
      outcomes: [
        {
          id: "limit", type: "exception", when: "오늘 이미 3번 예약했으면", message: "오늘은 더 예약할 수 없어요. 예약은 하루 3번까지예요.", show: 3,
          from: ["src/screens/reserve-dialog.js:44", "src/screens/reserve-dialog.js:45", "src/messages.js:11"], how: "'오늘 이미 3번 예약함' 상태 고르기",
        },
        {
          id: "ok", type: "success", when: "한도 안이면", message: "{time}까지 이용할 수 있어요", go: "MY-01",
          text: "창이 닫히고, 끝나는 시각을 알림으로 보인 뒤 내 예약으로 간다",
          from: ["src/screens/reserve-dialog.js:52", "src/screens/reserve-dialog.js:59", "src/screens/reserve-dialog.js:60", "src/screens/reserve-dialog.js:61"],
          how: "시간을 고르고 확정 누르기",
        },
      ],
      na: {
        failure: "고른 시간은 1·2·4시간 가운데 하나라 받지 않을 값이 없다",
        back: "그만두기는 취소 버튼(4)이 맡는다",
        error: "서버에 보내지 않고 이 브라우저에 저장한다",
      },
    },
  },
  setup(screen) {
    if (screen.state === "limit") {
      screen.outcome("limit");
      screen.on(4, "click", () => screen.outcome("cancel"));
      screen.on(5, "click", () => screen.outcome("limit"));
      return;
    }
    screen.on(4, "click", () => screen.outcome("cancel"));
    screen.on(5, "click", () => {
      const checked = document.querySelector('input[name="hours"]:checked');
      const hours = Number(checked ? checked.value : 2);
      const end = new Date(Date.now() + hours * 60 * 60 * 1000);
      const pad = (n) => String(n).padStart(2, "0");
      screen.outcome("ok", { time: pad(end.getHours()) + ":" + pad(end.getMinutes()) });
    });
  },
});
