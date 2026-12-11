import { show } from "../ui.js";

// 좌석 하나: 남은 자리 수를 보여 준다.
export function seat(s) {
  show(`남은 자리 ${s.left}개`);
}

// 뒤로: 좌석 목록으로 돌아간다.
export function back() {
  location.hash = "#/seats";
}
