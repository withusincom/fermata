fermata.screen("AUTH-02", {
  name: "비밀번호 찾기",
  purpose: "비밀번호를 잊은 사람이 이메일을 적어 재설정 링크를 요청하는 화면.",
  version: 1,
  updated: "2026-12-08",
  source: "src/screens/forgot.js",
  route: "#/forgot",
  html: `<h1 class="wf-title">비밀번호 찾기</h1>
<div class="wf-rough">안내 문구, 이메일 입력, 보내기 버튼</div>
<div class="wf-rough">결과 안내 문구</div>
<div class="wf-rough">로그인으로 돌아가기 링크</div>`,
});
