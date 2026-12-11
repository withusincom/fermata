import { show, t } from "../ui.js";

// 로그인: 이메일과 비밀번호로 들어간다.
export function login(email, password) {
  if (!email.includes("@")) {
    show("이메일 형식이 아니에요");
    return;
  }
  if (password.length < 8) {
    show(t("login.short"));
    return;
  }
  show(`${email.split("@")[0]}님, 환영해요`);
  location.hash = "#/seats";
}

// 비밀번호를 잊었을 때: 메일로 링크를 보낸다.
export async function forgot(email) {
  if (!email) {
    show("이메일을 먼저 적어 주세요");
    return;
  }
  await fetch("/api/reset", { method: "POST", body: email });
  show(t("login.sent"));
}

// 로그인을 기억할지.
export function remember(on) {
  localStorage.setItem("remember", on ? "1" : "");
  return on;
}

// 처음 온 사람에게 보이는 안내.
export function hint() {
  const seen = localStorage.getItem("hint");
  localStorage.setItem("hint", "1");
  return seen ? "" : "처음이라면 아무 이메일로나 들어와 보세요";
}
