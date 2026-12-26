fermata.screen("CLUB-02", {
  name: "모임 상세",
  purpose: "가입한 모임의 다음 모임 일정을 보고 감상을 남기러 간다.",
  pre: "그 모임에 가입한 회원",
  outcomes: [
    {
      id: "not-member", type: "exception", when: "그 모임에 가입하지 않은 사람이 열면", text: "모임 상세 대신 책 목록이 열린다", go: "CLUB-01",
      unsure: { text: "가입하지 않은 사람이 모임 상세를 열면 어떻게 할까요?", choices: ["책 목록으로 보낸다 (추천)", "모임 정보와 가입 버튼을 보인다"], risky: true },
    },
  ],
  device: "phone",
  version: 5,
  updated: "2026-12-12",
  html: `
    <div class="wf-bar">
      <button type="button" class="wf-link" data-n="1">← 책 목록</button>
    </div>
    <h1 class="wf-title"><span class="wf-sample">(책 제목)</span> 읽기 모임</h1>
    <div class="wf-area" data-n="2">다음 모임 날짜, 장소, 읽을 범위</div>
    <button type="button" class="wf-button is-primary" data-n="3" style="margin-top:auto">감상 쓰기</button>
  `,
  items: {
    1: { name: "뒤로", kind: "link", desc: "책 목록으로 돌아간다", outcomes: [{ id: "back", type: "back", when: "누르면", go: "CLUB-01" }] },
    2: { name: "모임 정보", kind: "area", desc: "다음 모임의 날짜, 장소, 읽을 범위를 본다" },
    3: { name: "감상 쓰기 버튼", kind: "button", desc: "이 책의 감상을 쓰러 간다", outcomes: [{ id: "write", type: "success", when: "누르면", go: "CLUB-03" }] },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("back"));
    screen.on(3, "click", () => screen.outcome("write"));
  },
});
