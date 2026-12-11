fermata.flows([
  {
    name: "홈",
    features: [
      { name: "찾기", status: "flow", screens: ["S-01", "S-04"] },
      { name: "테마", status: "listed", screens: ["S-01", "S-02"] },
    ],
  },
  {
    name: "설정",
    features: [
      { name: "설정", status: "listed", screens: ["S-03"] },
    ],
  },
]);
