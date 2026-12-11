fermata.flows([
  {
    name: "공통",
    features: [
      { name: "공통 규칙", goal: "어느 화면에서나 같은 일에 같은 동작을 한다", status: "detailed", screens: ["S-07"] },
    ],
  },
  {
    name: "로그인",
    features: [
      { name: "로그인하기", status: "listed", screens: ["S-01", "S-03"] },
      { name: "비밀번호 찾기", status: "listed", screens: ["S-01", "S-02"] },
    ],
  },
  {
    name: "좌석",
    features: [
      { name: "좌석 보기", status: "listed", screens: ["S-03", "S-04"] },
      { name: "좌석 예약하기", status: "detailed", screens: ["S-03", "S-04", "S-05", "S-06"] },
    ],
  },
  {
    name: "내 예약",
    features: [
      { name: "내 예약 확인", status: "listed", screens: ["S-06"] },
    ],
  },
]);
