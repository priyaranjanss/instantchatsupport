import test from "node:test";
import assert from "node:assert/strict";
import { formatDays, formatTime, isWithinWindow, publishedPromise, validateSupportPromise } from "../lib/support-promise";

const promise = {
  enabled: true,
  days: [1, 2, 3, 4, 5, 6],
  start: "10:00",
  end: "19:00",
  firstReplyHours: 2,
  outsideHours: "by noon on the next working day",
  extra: "",
};

test("nothing is published until it is filled in and switched on", () => {
  assert.equal(publishedPromise(null), null);
  assert.equal(publishedPromise({ ...promise, enabled: false }), null);
  assert.equal(publishedPromise({ ...promise, days: [] }), null);
  assert.deepEqual(publishedPromise(promise), promise);
});

test("bad windows are refused", () => {
  assert.equal(validateSupportPromise({ ...promise, end: "09:00" }).ok, false);
  assert.equal(validateSupportPromise({ ...promise, start: "25:00" }).ok, false);
  assert.equal(validateSupportPromise({ ...promise, firstReplyHours: 0 }).ok, false);
  assert.equal(validateSupportPromise({ ...promise, outsideHours: " " }).ok, false);
});

test("days and times read naturally", () => {
  assert.equal(formatDays([1, 2, 3, 4, 5, 6]), "Monday to Saturday");
  assert.equal(formatDays([1, 3, 5]), "Monday, Wednesday and Friday");
  assert.equal(formatDays([0, 1, 2, 3, 4, 5, 6]), "Every day");
  assert.equal(formatTime("10:00"), "10:00 am");
  assert.equal(formatTime("19:30"), "7:30 pm");
  assert.equal(formatTime("00:15"), "12:15 am");
});

test("the window is judged in IST", () => {
  // Monday 11 Jan 2027 05:00 UTC = 10:30 IST, inside.
  assert.equal(isWithinWindow(promise, new Date("2027-01-11T05:00:00Z")), true);
  // Monday 11 Jan 2027 14:00 UTC = 19:30 IST, outside.
  assert.equal(isWithinWindow(promise, new Date("2027-01-11T14:00:00Z")), false);
  // Sunday 10 Jan 2027 06:00 UTC = 11:30 IST Sunday, outside.
  assert.equal(isWithinWindow(promise, new Date("2027-01-10T06:00:00Z")), false);
});
