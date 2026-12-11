fermata.flows([
  {
    name: "Start",
    features: [
      { name: "Save a plan", status: "flow", screens: ["S-01", "S-02"] },
      { name: "Compare plans", status: "flow", screens: ["S-01", "S-03", "S-05"] },
    ],
  },
  {
    name: "Desk",
    features: [
      { name: "Watch the plans", status: "flow", screens: ["S-04"] },
    ],
  },
]);
