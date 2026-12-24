/**
 * Every visit starts in the light theme; dark lasts only while staying on the site.
 */
const { startTheme } = require("../controller/theme.js");
const origin = "https://abtahiislam.netlify.app";
const open = (o) => startTheme(Object.assign({ nav: "navigate", from: "", origin, saved: "dark" }, o));

test("arriving at the address starts light, even if the last visit ended dark", () => {
  expect(open({})).toBe("light");
  expect(open({ saved: null })).toBe("light");
  expect(open({ from: "https://www.google.com/" })).toBe("light");
  expect(open({ from: "https://abtahiislam.netlify.app.example.com/" })).toBe("light");
});

test("dark is kept through reloads, Back and links inside the site", () => {
  expect(open({ nav: "reload" })).toBe("dark");
  expect(open({ nav: "back_forward" })).toBe("dark");
  expect(open({ from: origin + "/view/pages/project-detail.html?id=agribot" })).toBe("dark");
  expect(open({ from: origin })).toBe("dark");
});

test("light is never turned dark", () => {
  ["reload", "back_forward", "navigate"].forEach((nav) => [null, "light", "x"].forEach((saved) => expect(open({ nav, saved, from: origin + "/" })).toBe("light")));
});
