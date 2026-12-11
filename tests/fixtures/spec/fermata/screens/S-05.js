// A unit with no screen, and new.
fermata.screen("S-05", {
  name: "Nightly cleanup",
  purpose: "Drops the plans no one saved.",
  device: "none",
  version: 1,
  updated: "2026-12-08",
  items: {
    1: { name: "When it runs", rules: "Every day at 00:00" },
  },
});
