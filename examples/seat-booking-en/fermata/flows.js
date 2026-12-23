fermata.flows([
  {
    name: "Shared",
    features: [
      { name: "Shared rules", goal: "Every screen does the same thing the same way", status: "detailed", screens: ["RULE-01"] },
    ],
  },
  {
    name: "Log in",
    features: [
      { name: "Log in", status: "listed", screens: ["AUTH-01", "SEAT-01"] },
      { name: "Reset password", status: "listed", screens: ["AUTH-01", "AUTH-02"] },
    ],
  },
  {
    name: "Seats",
    features: [
      { name: "See seats", status: "listed", screens: ["SEAT-01", "SEAT-02"] },
      { name: "Book a seat", status: "detailed", screens: ["SEAT-01", "SEAT-02", "SEAT-03", "MY-01"] },
    ],
  },
  {
    name: "My bookings",
    features: [
      { name: "See my bookings", status: "listed", screens: ["MY-01"] },
    ],
  },
]);
