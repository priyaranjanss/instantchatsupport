import test from "node:test";
import assert from "node:assert/strict";
import { crossedThresholds, isGreetingOnly, usagePeriod } from "../lib/billing-rules";

test("plain greetings, thanks and sign-offs are free", () => {
  for (const text of [
    "hi",
    "Hello!",
    "hey there",
    "Namaste ji",
    "good morning sir",
    "thanks",
    "Thank you so much 🙏",
    "ok thanks",
    "theek hai, dhanyavaad",
    "bye",
    "hii bhai",
  ]) {
    assert.equal(isGreetingOnly(text), true, text);
  }
});

test("a greeting with a real question is not free", () => {
  for (const text of [
    "hi, where is my order?",
    "hello I want to return my shoes",
    "thanks, and what is the refund time",
    "namaste mera order kab aayega",
  ]) {
    assert.equal(isGreetingOnly(text), false, text);
  }
  assert.equal(isGreetingOnly(""), false);
  assert.equal(isGreetingOnly(42), false);
  assert.equal(isGreetingOnly("hi?"), false);
});

test("thresholds fire once, on the message that crosses them", () => {
  assert.deepEqual(crossedThresholds(799, 800, 1000), [80]);
  assert.deepEqual(crossedThresholds(800, 801, 1000), []);
  assert.deepEqual(crossedThresholds(999, 1000, 1000), [100]);
  assert.deepEqual(crossedThresholds(0, 1, 1), [80, 100]);
  assert.deepEqual(crossedThresholds(10, 11, -1), []);
  assert.deepEqual(crossedThresholds(10, 11, 0), []);
  assert.deepEqual(crossedThresholds(39, 40, 50), [80]);
});

test("usage period is the calendar month", () => {
  assert.equal(usagePeriod(new Date(2026, 11, 11)), "2026-12");
  assert.equal(usagePeriod(new Date(2027, 0, 1)), "2027-01");
});
