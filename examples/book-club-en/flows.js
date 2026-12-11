fermata.flows([
  {
    name: "Shared",
    features: [
      { name: "Shared rules", goal: "Every screen does the same thing the same way", status: "detailed", screens: ["S-04"] },
    ],
  },
  {
    name: "Main",
    features: [
      { name: "Find books", goal: "Find a book to read with a club", status: "detailed", screens: ["S-01"] },
      { name: "Join a club", goal: "Join the club reading a book you like, and know when it meets next", status: "flow", screens: ["S-01", "S-02", "S-03"] },
    ],
  },
]);
