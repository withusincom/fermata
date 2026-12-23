fermata.screen("AUTH-01", {
  name: "로그인",
  purpose: "예약하려는 사람이 이메일과 비밀번호로 로그인하는 화면. 같은 이메일로 비밀번호를 5번 틀리면 10분 동안 로그인할 수 없다.",
  version: 3,
  updated: "2026-12-12",
  source: "src/screens/login.js",
  route: "#/login",
  states: { ok: "정상", locked: "잠김 (5번 틀린 뒤 10분)" },
  want: "비밀번호를 5번 틀리면 10분 동안 로그인을 막는다. 지금은 몇 번 틀려도 잠기지 않는다.",
  html: `<h1 class="wf-title">로그인</h1>
<input data-n="1" class="wf-input" type="email" placeholder="name@example.com">
<input data-n="2" class="wf-input" type="password" placeholder="비밀번호">
<p data-n="3" class="wf-empty" hidden></p>
<button type="button" data-n="4" class="wf-button is-primary">로그인</button>
<div class="wf-rough">비밀번호 찾기 링크</div>`,
  items: {
    1: {
      name: "이메일", kind: "input", default: "빈 칸. 안내 문구 'name@example.com'",
      rules: "이메일 형식이어야 한다",
      from: "src/screens/login.js:6",
      want: "새로 추가: 틀린 횟수와 잠금은 이 이메일마다 따로 센다",
    },
    2: {
      name: "비밀번호", kind: "input", default: "빈 칸",
      rules: "8자 이상이어야 한다",
      from: "src/screens/login.js:7",
    },
    3: { name: "안내 문구", kind: "message" },
    4: {
      name: "로그인 버튼", kind: "button",
      rules: "잠겨 있는 동안은 누를 수 없다",
      want: "새로 추가: 잠금 중에는 눌리지 않는다. 지금은 잠금이 없다",
      outcomes: [
        { id: "bad-email", type: "failure", when: "이메일 형식이 아니면", message: "이메일 형식을 확인해 주세요.", show: 3, from: ["src/screens/login.js:42", "src/messages.js:4"], how: "이메일에 'abc' 입력 뒤 로그인" },
        { id: "short", type: "failure", when: "비밀번호가 8자보다 짧으면", message: "비밀번호는 8자 이상이에요.", show: 3, from: ["src/screens/login.js:43", "src/messages.js:5"], how: "이메일 'test@example.com', 비밀번호 '123' 입력 뒤 로그인" },
        {
          id: "wrong", type: "failure", when: "이메일이나 비밀번호가 맞지 않으면", message: "이메일 또는 비밀번호가 맞지 않아요.", show: 3,
          from: ["src/screens/login.js:49", "src/messages.js:6"],
          how: "이메일 'test@example.com', 비밀번호 'wrong1234'(8자 이상) 입력 뒤 로그인",
          want: "새로 추가: 이때만 그 이메일의 틀린 횟수를 1 올린다. 이메일·8자 형식 오류는 세지 않는다. 지금은 세지 않는다",
        },
        {
          id: "locked", type: "failure", when: "같은 이메일로 5번째 틀리면, 또는 잠긴 이메일로 다시 들어오면", message: "비밀번호를 5번 틀렸어요. {minutes}분 뒤에 다시 로그인해 주세요.", show: 3,
          how: "위 '맞지 않으면'을 같은 이메일로 5번 반복하거나, 상태 '잠김' 고르기",
          want: "새로 추가. 잠금은 처음 잠긴 때부터 10분이고 남은 시간(분)을 보인다. 잠긴 이메일은 올바른 비밀번호여도 로그인되지 않는다. 틀린 횟수는 localStorage에 둔다(키는 jarijapgi.로 시작)",
        },
        {
          id: "ok", type: "success", when: "이메일과 비밀번호가 맞으면(잠겨 있지 않을 때)", message: "{name}님, 반가워요", from: ["src/screens/login.js:51", "src/screens/login.js:52", "src/messages.js:8"], go: "SEAT-01",
          how: "이메일 'test@example.com', 비밀번호 'test1234!' 입력 뒤 로그인",
          want: "새로 추가: 성공하면 그 이메일의 틀린 횟수를 0으로 돌린다. 잠금이 10분 지나 풀려도 0부터 다시 센다",
        },
      ],
    },
  },
  setup(screen) {
    const OK_EMAIL = "test@example.com";
    const OK_PASSWORD = "test1234!";
    const wrongCount = {}; // 이메일별 틀린 횟수 (시안용)
    const lockedEmail = {};

    function lock() {
      screen.el(4).disabled = true;
      screen.outcome("locked", { minutes: 10 });
    }

    // 잠김 상태는 이 이메일로 5번 틀린 뒤처럼 연다. 다른 이메일로는 여전히 로그인할 수 있다.
    if (screen.state === "locked") {
      screen.el(1).value = OK_EMAIL;
      lockedEmail[OK_EMAIL] = true;
      lock();
    }

    screen.on(4, "click", () => {
      const email = screen.el(1).value.trim();
      const password = screen.el(2).value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return screen.outcome("bad-email");
      if (password.length < 8) return screen.outcome("short");
      if (lockedEmail[email]) return lock();
      if (email === OK_EMAIL && password === OK_PASSWORD) {
        wrongCount[email] = 0;
        return screen.outcome("ok", { name: "테스트" });
      }
      wrongCount[email] = (wrongCount[email] || 0) + 1;
      if (wrongCount[email] >= 5) {
        lockedEmail[email] = true;
        return lock();
      }
      screen.outcome("wrong");
    });
    // 입력을 바꾸면 다른 이메일일 수 있어 잠금 표시와 버튼 상태를 다시 맞춘다.
    screen.on(1, "input", () => {
      const locked = !!lockedEmail[screen.el(1).value.trim()];
      screen.el(4).disabled = locked;
      if (locked) screen.outcome("locked", { minutes: 10 });
      else screen.el(3).hidden = true;
    });
  },
});
