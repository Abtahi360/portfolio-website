/**
 * Opening intro: the weekly timetable follows Bangladesh time (UTC+6).
 */
const S = require("../controller/intro-schedule.js");
const at = (iso) => Date.parse(iso);
const open = (o) => S.decide(Object.assign({ now: at("2026-12-27T06:00:00Z"), seen: false, reduced: false, search: "", hash: "" }, o));

test.each([
  ["2026-12-27", "Sunday", "code"], ["2026-12-28", "Monday", "particles"], ["2026-12-29", "Tuesday", "code"],
  ["2026-12-30", "Wednesday", "particles"], ["2026-12-31", "Thursday", "code"], ["2027-01-01", "Friday", "ghost"], ["2027-01-02", "Saturday", "particles"]
])("%s (%s) in Dhaka plays %s from midnight to midnight", (date, day, name) => {
  expect(new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })).toBe(day);
  ["00:00:00", "05:59:59", "06:00:00", "12:00:00", "23:59:59"].forEach((time) => expect(S.introFor(at(`${date}T${time}+06:00`))).toBe(name));
});

test("the day changes at midnight in Dhaka, not at midnight UTC or on the visitor's clock", () => {
  expect(S.introFor(at("2026-12-24T17:59:59Z"))).toBe("code");       /* Thursday 23:59:59 in Dhaka */
  expect(S.introFor(at("2026-12-24T18:00:00Z"))).toBe("ghost");      /* Friday 00:00:00 */
  expect(S.introFor(at("2026-12-25T18:00:00Z"))).toBe("particles");  /* Saturday 00:00:00 */
  expect(S.introFor(at("2026-12-24T23:00:00-08:00"))).toBe("ghost"); /* Thursday night in California */
});

test("agrees with the time zone database over two years", () => {
  const f = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Asia/Dhaka" }), days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  for (let h = 0; h < 24 * 730; h += 5) { const ms = at("2026-12-24T00:30:00Z") + h * 36e5; expect(days[S.dhakaDay(ms)]).toBe(f.format(ms)); }
});

test("plays once per visit, and not on links to a section or under reduced motion", () => {
  expect(open({})).toBe("code");
  expect(open({ hash: "#home" })).toBe("code");
  expect(open({ seen: true })).toBeNull();
  expect(open({ hash: "#research" })).toBeNull();
  expect(open({ reduced: true })).toBeNull();
});

test("?intro= previews any intro on any day; unknown names are ignored", () => {
  S.NAMES.forEach((n) => expect(open({ search: "?intro=" + n, seen: true })).toBe(n));
  expect(open({ search: "?intro=nope" })).toBe("code");
  expect(open({ search: "?intro=ghost", reduced: true })).toBeNull();
});
