import test from "node:test";
import assert from "node:assert/strict";
import { asksForPerson } from "../lib/escape-words";

test("English requests for a person", () => {
  for (const text of ["Can I talk to a human?", "connect me with an agent", "customer care number?", "agent", "I want a real person"]) {
    assert.equal(asksForPerson(text), true, text);
  }
});

test("Hinglish and Hindi requests for a person", () => {
  for (const text of [
    "kisi insaan se baat karni hai",
    "agent se baat karao",
    "aadmi chahiye",
    "mujhe call karo",
    "bot nahi, banda bhejo",
    "मुझे किसी इंसान से बात करनी है",
    "एजेंट से बात कराओ",
  ]) {
    assert.equal(asksForPerson(text), true, text);
  }
});

test("ordinary questions do not trigger a handoff", () => {
  for (const text of ["Do you ship to Pune?", "What is the price of the blue kurta?", "COD available hai?", "order kab aayega", ""]) {
    assert.equal(asksForPerson(text), false, text);
  }
});
