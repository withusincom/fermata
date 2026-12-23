fermata.screen("RULE-01", {
  name: "Shared rules",
  purpose: "Rules the parts of several screens follow alike. A part says only how it differs from them.",
  device: "none",
  version: 1,
  updated: "2026-12-10",
  items: {
    1: {
      name: "What was typed, after a failure",
      desc: "Nothing has to be typed again after a failure",
      rules: "When a request fails or can't reach the server, what was typed and picked stays",
    },
    2: {
      name: "A second press",
      desc: "The same request isn't sent twice",
      rules: "A button that sends to the server can't be pressed until the answer comes",
      outcomes: [{ id: "twice", type: "exception", when: "Pressed again before the answer comes", text: "Nothing happens" }],
    },
    3: {
      name: "Dates",
      desc: "Dates read the same on every screen",
      rules: "Written as the weekday, the month and the day, like 'Wed, Nov 4'",
    },
  },
});
