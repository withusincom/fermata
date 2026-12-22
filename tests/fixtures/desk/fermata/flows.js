fermata.flows([
  {
    name: "Sign in",
    features: [
      { name: "Sign in", goal: "Open the desk for the day", status: "flow", screens: ["S-01", "S-02"] },
    ],
  },
  {
    name: "Desk",
    features: [
      { name: "Loans", goal: "Find a loan and renew, return or write it off", status: "flow", screens: ["S-02", "S-03", "S-04", "S-11", "S-14"] },
      { name: "Members", goal: "Sign up members and see what they owe", status: "flow", screens: ["S-02", "S-07", "S-05", "S-15", "S-10"] },
      { name: "Catalog", goal: "See a book's copies and who waits for them", status: "flow", screens: ["S-02", "S-06", "S-09"] },
      { name: "Notices", goal: "See what members were told today", status: "flow", screens: ["S-02", "S-08"] },
    ],
  },
  {
    name: "Back office",
    features: [
      { name: "Reports", goal: "Count loans and see who did what", status: "flow", screens: ["S-12", "S-13"] },
    ],
  },
]);
