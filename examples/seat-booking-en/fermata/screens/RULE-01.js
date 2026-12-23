fermata.screen("RULE-01", {
  name: "Shared rules",
  purpose: "Rules several screens follow alike. A screen's parts say only how they differ from them.",
  device: "none",
  version: 1,
  updated: "2026-12-10",
  source: ["src/format.js", "src/toast.js", "src/router.js", "src/session.js"],
  items: {
    1: {
      name: "Dates and times",
      desc: "Dates and times read the same on every screen",
      rules: ["Times are on the 24-hour clock, the hours and the minutes in two digits each (09:05)", "Dates are written as the month and the day (Dec 9)"],
      from: ["src/format.js:4", "src/format.js:8"],
    },
    2: {
      name: "Notices",
      desc: "See a result for a moment, in a notice at the bottom of the screen",
      rules: ["A notice shows for 2.5 seconds, then goes", "A new notice while one shows takes its place, and shows for 2.5 seconds again"],
      from: ["src/toast.js:5", "src/toast.js:6", "src/toast.js:7", "src/toast.js:8", "src/toast.js:10"],
    },
    3: {
      name: "Changing screens",
      desc: "Another screen is seen from its start",
      rules: "Going to another screen shows it from the top",
      from: "src/router.js:28",
    },
    4: {
      name: "An address the app doesn't have",
      desc: "With no address, or a wrong one, the app starts at the login screen",
      rules: ["Opened with no address, the login screen opens", "Opened at an address the app doesn't have, it goes to the login screen"],
      from: ["src/router.js:3", "src/router.js:19", "src/router.js:32"],
    },
    5: {
      name: "Being logged in",
      desc: "Once logged in, stay logged in in this browser",
      rules: "Being logged in is kept in this browser, until logging out clears it",
      from: ["src/session.js:9", "src/session.js:13"],
    },
  },
});
