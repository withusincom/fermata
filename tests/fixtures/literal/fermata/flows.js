fermata.flows([
  {
    name: "로그인",
    features: [
      { name: "로그인하기", status: "flow", screens: ["S-01", "S-02"] },
      { name: "좌석 보기", status: "flow", screens: ["S-01", "S-02", "S-03"] },
    ],
  },
]);
