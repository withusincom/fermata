fermata.flows([
  {
    name: "공통",
    features: [
      { name: "공통 규칙", goal: "어느 화면에서나 같은 일에 같은 동작을 한다", status: "detailed", screens: ["RULE-01"] },
    ],
  },
  {
    name: "로그인",
    features: [
      { name: "로그인하기", status: "listed", screens: ["AUTH-01", "SEAT-01"] },
      { name: "비밀번호 찾기", status: "listed", screens: ["AUTH-01", "AUTH-02"] },
    ],
  },
  {
    name: "좌석",
    features: [
      { name: "좌석 보기", status: "listed", screens: ["SEAT-01", "SEAT-02"] },
      { name: "좌석 예약하기", status: "detailed", screens: ["SEAT-01", "SEAT-02", "SEAT-03", "MY-01"] },
    ],
  },
  {
    name: "내 예약",
    features: [
      { name: "내 예약 확인", status: "listed", screens: ["MY-01"] },
    ],
  },
]);
