fermata.flows([
  {
    name: "Shared",
    features: [
      { name: "Shared rules", goal: "Every screen does the same thing the same way", status: "detailed", screens: ["S-07"] },
    ],
  },
  {
    name: "Log in",
    features: [
      { name: "Log in", status: "listed", screens: ["S-01", "S-03"] },
      { name: "Reset password", status: "listed", screens: ["S-01", "S-02"] },
    ],
  },
  {
    name: "Seats",
    features: [
      { name: "See seats", status: "listed", screens: ["S-03", "S-04"] },
      { name: "Book a seat", status: "detailed", screens: ["S-03", "S-04", "S-05", "S-06"] },
    ],
  },
  {
    name: "My bookings",
    features: [
      { name: "See my bookings", status: "listed", screens: ["S-06"] },
    ],
  },
]);
