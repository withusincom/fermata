import { show, render, clearSession } from "../ui.js";

// 좌석 목록: 남은 좌석을 보여 주고, 누르면 그 좌석으로 간다.
export function seats(list) {
  if (!list.length) {
    show("남은 좌석이 없어요");
    return;
  }
  render(list.map((seat) => `<li><a href="#/seats/${seat.id}">${seat.name}</a></li>`).join(""));
}

// 로그아웃: 저장한 로그인을 지우고 로그인 화면으로 간다.
export function logout() {
  clearSession();
  location.hash = "#/login";
}
