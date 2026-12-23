fermata.flows([
  {
    name: "공통",
    features: [
      { name: "공통 규칙", goal: "어느 화면에서나 같은 일에 같은 동작을 한다", status: "detailed", screens: ["RULE-01"] },
    ],
  },
  {
    name: "메인",
    features: [
      { name: "책 찾기", goal: "모임에서 함께 읽을 책을 찾는다", status: "detailed", screens: ["CLUB-01"] },
      { name: "모임 가입", goal: "읽고 싶은 책의 모임에 들어가 다음 모임 일정을 받는다", status: "flow", screens: ["CLUB-01", "CLUB-02", "CLUB-03"] },
    ],
  },
]);
