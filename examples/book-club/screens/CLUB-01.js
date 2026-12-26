fermata.screen("CLUB-01", {
  name: "책 목록",
  purpose: "앱을 열면 바로 보는 화면. 모임에서 읽을 책을 고른다.",
  device: "phone",
  version: 4,
  updated: "2026-12-10",
  states: { ok: "정상", loading: "불러오는 중", failed: "불러오기 실패", "no-books": "책 없음", "join-error": "가입 실패" },
  html: `
    <input data-n="1" class="wf-input" placeholder="제목이나 저자로 찾기" maxlength="50">
    <ul data-n="2" class="wf-list"></ul>
    <p data-n="3" class="wf-empty" hidden></p>
  `,
  items: {
    1: {
      name: "검색", kind: "input",
      desc: "제목이나 저자로 책을 찾는다",
      pre: "책 목록을 불러왔고 책이 한 권 이상 있을 때 (불러오는 중이거나, 불러오지 못했거나, 책이 없으면 입력할 수 없다)",
      default: "빈 칸. 안내 문구 '제목이나 저자로 찾기'",
      rules: ["필수가 아니다", "형식은 가리지 않는다", "50자까지 받는다"],
      process: [
        "앞뒤 빈칸을 빼고, 대소문자를 가리지 않고 제목과 저자에서 검색어를 찾는다",
        "불러온 목록 안에서만 찾고, 서버에 묻지 않는다",
      ],
      outcomes: [
        { id: "found", type: "success", when: "글자를 입력할 때마다", text: "제목이나 저자에 검색어가 들어간 책만 남는다", how: "'헤세' 입력" },
        { id: "none", type: "empty", when: "맞는 책이 없을 때", message: "찾는 책이 없어요", show: 3, how: "'zzz' 입력" },
        { id: "cleared", type: "back", when: "검색어를 모두 지우면", text: "모든 책이 다시 보인다", how: "입력한 글자를 모두 지우기" },
        { id: "blank", type: "exception", when: "빈칸만 입력하면", text: "검색어가 없는 것으로 보고 모든 책을 보인다", how: "빈칸 하나 입력" },
      ],
      na: { failure: "어떤 글자든 받는다", error: "서버에 묻지 않는다" },
      example: "'헤세'를 입력하면 '데미안'만 남고, 글자를 모두 지우면 여섯 권이 다시 보인다",
    },
    2: {
      name: "책 목록", kind: "list",
      desc: "모임이 잡힌 책을 보고 가입할 책을 고른다",
      default: "검색어가 없으면 모임이 잡힌 책을 모두 보인다",
      rules: [
        "다음 모임 날짜가 가까운 책부터, 날짜가 같으면 제목 가나다순으로 늘어놓는다",
        "한 번에 20권까지 보이고, 끝까지 내리면 20권씩 더 보인다",
        "다음 모임 날짜가 지난 책은 보이지 않는다",
      ],
      data: "행마다 제목, 그 아래에 저자와 다음 모임 날짜",
      outcomes: [
        { id: "loading", type: "loading", when: "책 목록을 불러오는 동안", message: "책을 불러오고 있어요", show: 3, how: "'불러오는 중' 상태 고르기" },
        { id: "failed", type: "error", when: "책 목록을 불러오지 못하면", message: "책을 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요", show: 3, text: "목록은 비어 있고, 검색 칸에는 입력할 수 없다", how: "'불러오기 실패' 상태 고르기" },
        { id: "no-books", type: "empty", when: "모임이 잡힌 책이 한 권도 없으면", message: "아직 모임이 잡힌 책이 없어요", show: 3, how: "'책 없음' 상태 고르기" },
      ],
      unsure: { text: "한 번에 몇 권을 보일까요?", choices: ["20권씩, 끝까지 내리면 더 보인다 (추천)", "모두 한 번에 보인다"] },
    },
    3: {
      name: "안내 문구", kind: "message",
      desc: "목록 자리에서 목록의 지금 상태를 알린다",
      pre: "목록을 불러오는 중이거나, 불러오지 못했거나, 보일 책이 없을 때",
    },
    4: {
      name: "가입 버튼", kind: "button",
      desc: "고른 책의 모임에 가입한다",
      default: "목록의 행마다 '가입'",
      rules: "두 번 눌러도 한 번만 가입한다",
      process: ["이 책 모임의 가입을 서버에 요청한다", "답이 올 때까지 버튼을 누를 수 없게 한다"],
      outcomes: [
        { id: "joined", type: "success", when: "행의 가입을 누르면", message: "가입했어요", go: "CLUB-02", how: "'1984' 행의 가입 누르기" },
        { id: "join-error", type: "error", when: "서버에 닿지 못하거나 서버가 가입을 처리하지 못하면", message: "가입하지 못했어요. 잠시 뒤에 다시 눌러 주세요", text: "목록과 검색어는 그대로 남고, 가입을 다시 누를 수 있다", how: "'가입 실패' 상태 고르기" },
        { id: "already", type: "exception", when: "이미 가입한 모임이면", message: "이미 가입한 모임이에요", go: "CLUB-02", how: "'데미안' 행의 가입 누르기" },
      ],
      na: { failure: "입력을 받지 않는다", back: "확인 창 없이 바로 가입해서 취소할 것이 없다" },
      unsure: { text: "가입하기 전에 확인 창을 띄울까요?", choices: ["띄우지 않고 바로 가입한다 (추천)", "'이 모임에 가입할까요?' 창을 띄운다"] },
      example: "'데미안' 모임에 이미 가입한 사람이 가입을 다시 누르면 '이미 가입한 모임이에요'가 뜨고 모임 상세로 간다",
    },
  },
  setup(screen) {
    // 목록을 보일 수 없는 상태는 상태 키와 결과 id를 같게 두었다.
    if (["loading", "failed", "no-books"].includes(screen.state)) {
      screen.el(1).disabled = true;
      screen.outcome(screen.state);
      return;
    }

    // 가짜 데이터. 목록 행의 가입 버튼은 모두 data-n="4"를 쓴다. '데미안'은 이미 가입한 모임이다.
    const books = [
      { title: "1984", author: "조지 오웰", meets: "2026-11-18" },
      { title: "데미안", author: "헤르만 헤세", meets: "2026-11-04", joined: true },
      { title: "토지", author: "박경리", meets: "2026-11-27" },
      { title: "어린 왕자", author: "앙투안 드 생텍쥐페리", meets: "2026-11-07" },
      { title: "이방인", author: "알베르 카뮈", meets: "2026-11-21" },
      { title: "노인과 바다", author: "어니스트 헤밍웨이", meets: "2026-11-12" },
    ].sort((a, b) => a.meets.localeCompare(b.meets) || a.title.localeCompare(b.title, "ko"));

    const day = (iso) => {
      const [y, m, d] = iso.split("-").map(Number);
      return `${m}월 ${d}일 (${"일월화수목금토"[new Date(y, m - 1, d).getDay()]})`;
    };

    const row = (book) => `
      <li class="wf-row">
        <div class="wf-text">
          <strong class="wf-sample">${book.title}</strong>
          <span class="wf-meta wf-sample">${book.author} · ${day(book.meets)}</span>
        </div>
        <button type="button" class="wf-button" data-n="4" data-book="${books.indexOf(book)}">가입</button>
      </li>`;

    // 목록을 다시 그리고, 그 검색어에 맞는 결과 id를 돌려준다.
    const show = (query) => {
      const q = query.trim().toLowerCase();
      const hits = books.filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
      screen.el(2).innerHTML = hits.map(row).join("");
      if (query === "") return "cleared";
      if (q === "") return "blank";
      return hits.length ? "found" : "none";
    };

    screen.on(1, "input", (event) => screen.outcome(show(event.target.value)));
    screen.on(4, "click", (event, el) => {
      if (screen.state === "join-error") screen.outcome("join-error");
      else if (books[Number(el.dataset.book)].joined) screen.outcome("already");
      else screen.outcome("joined");
    });
    show("");
    if (screen.state === "join-error") screen.outcome("join-error");
  },
});
