import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import type { WooClient, WooOrder } from "../lib/woocommerce";
import { WOO_ASK_DETAILS, WOO_LOCKED, WOO_NO_MATCH, signWooVisitorToken } from "../lib/woo-verify";
import type { WooLockout } from "../lib/woo-chat";

const SECRET_STATUS = "hidden-status";
const SECRET_ITEM = "Unreleased brass lamp";

const hiddenOrder: WooOrder = {
  id: 1001,
  number: "1001",
  status: SECRET_STATUS,
  currency: "INR",
  total: "499.00",
  date_created: "2026-12-01T10:00:00",
  payment_method_title: "Razorpay",
  billing: { email: "buyer@example.com", phone: "9876543210", postcode: "560001" },
  line_items: [{ name: SECRET_ITEM, quantity: 1, total: "499", price: "499" }],
};

function client(calls: string[]): WooClient {
  return {
    async getOrder(orderNumber: string) {
      calls.push(`order:${orderNumber}`);
      return orderNumber === "1001" ? { ok: true, data: hiddenOrder } : { ok: true, data: null };
    },
    async ordersByEmail(email: string) {
      calls.push(`email:${email}`);
      return email === "buyer@example.com" ? { ok: true, data: [hiddenOrder] } : { ok: true, data: [] };
    },
    async searchProducts() {
      calls.push("products");
      return { ok: true, data: [] };
    },
    async checkConnection() {
      return { ok: true, canReadOrders: true, canReadProducts: true, currency: "INR", error: null };
    },
  };
}

function memoryLockout(): WooLockout {
  const rows = new Map<string, { count: number; reset: number }>();
  return {
    async isLocked(key, now) {
      const row = rows.get(key);
      return !!row && row.reset > now && row.count >= 5;
    },
    async recordFailure(key, now) {
      const row = rows.get(key);
      if (!row || row.reset <= now) {
        rows.set(key, { count: 1, reset: now + 30 * 60 * 1000 });
        return false;
      }
      row.count += 1;
      return row.count >= 5;
    },
    async clear(key) {
      rows.delete(key);
    },
  };
}

const chatbot = {
  id: "bot-1",
  woocommerceEnabled: true,
  woocommerceDomain: "https://shop.example.com",
  woocommerceUsername: "ck_test",
  woocommerceAppPassword: "cs_test",
};

test("the chat flow withholds order data until the buyer check passes", async () => {
  const { resolveStoreTurn } = await import("../lib/woo-chat");
  const calls: string[] = [];
  const lockout = memoryLockout();
  const deps = { client: client(calls), lockout };

  const asking = await resolveStoreTurn({
    chatbot,
    message: "where is my order?",
    clientKey: "203.0.113.5",
    conversationId: "conv-1",
  }, deps);
  assert.equal(asking.orders.length, 0);
  assert.equal(asking.orderNote, "");
  assert.equal(asking.visitorMessage, WOO_ASK_DETAILS);
  assert.equal(calls.length, 0);
  assert.equal(JSON.stringify(asking).includes(SECRET_ITEM), false);
  assert.equal(JSON.stringify(asking).includes(SECRET_STATUS), false);

  const wrong = await resolveStoreTurn({
    chatbot,
    message: "order 1001 pin 111111",
    clientKey: "203.0.113.5",
    conversationId: "conv-1",
  }, deps);
  assert.equal(wrong.orders.length, 0);
  assert.equal(wrong.visitorMessage, WOO_NO_MATCH);
  assert.equal(wrong.orderNote, "");
  assert.equal(JSON.stringify(wrong).includes(SECRET_ITEM), false);
  assert.equal(calls.at(-1), "order:1001");

  for (let i = 0; i < 4; i += 1) {
    await resolveStoreTurn({
      chatbot,
      message: "order 1001 last 4 0000",
      clientKey: "203.0.113.5",
      conversationId: "conv-1",
    }, deps);
  }
  const locked = await resolveStoreTurn({
    chatbot,
    message: "order 1001 last 4 3210",
    clientKey: "203.0.113.5",
    conversationId: "conv-1",
  }, deps);
  assert.equal(locked.visitorMessage, WOO_LOCKED);
  assert.equal(locked.orders.length, 0);
  const callsAtLock = calls.length;
  const stillLocked = await resolveStoreTurn({
    chatbot,
    message: "order 1001 last 4 3210",
    clientKey: "203.0.113.5",
    conversationId: "conv-1",
  }, deps);
  assert.equal(stillLocked.visitorMessage, WOO_LOCKED);
  assert.equal(calls.length, callsAtLock);

  const verified = await resolveStoreTurn({
    chatbot,
    message: "order 1001 last 4 3210",
    clientKey: "203.0.113.5",
    conversationId: "conv-2",
  }, deps);
  assert.equal(verified.orders.length, 1);
  assert.match(verified.orders[0].total, /₹/);
  assert.match(verified.orders[0].total, /499/);
  assert.equal(verified.orders[0].delivery, null);
  assert.equal(JSON.stringify(verified.orders).includes("buyer@example.com"), false);
  assert.equal(JSON.stringify(verified.orders).includes("9876543210"), false);
  assert.equal(JSON.stringify(verified.orders).includes("560001"), false);
  assert.match(verified.orderNote, /ORDER INFORMATION/);
  assert.match(verified.orderNote, /499/);

  const now = Date.now();
  const token = signWooVisitorToken({
    chatbotId: "bot-1",
    email: "buyer@example.com",
    exp: Math.floor(now / 1000) + 600,
  }, "cs_test");
  const trusted = await resolveStoreTurn({
    chatbot,
    message: "where is my order?",
    visitorToken: token,
    clientKey: "203.0.113.5",
    conversationId: "conv-3",
    now,
  }, deps);
  assert.equal(trusted.orders.length, 1);
  assert.equal(trusted.orders[0].number, "1001");
});

let server: MongoMemoryReplSet | null = null;
let databaseUrl = "";

function databaseName(uri: string): string {
  const path = uri.split("?")[0].split("/").filter(Boolean).pop() || "";
  return decodeURIComponent(path);
}

before(async () => {
  server = await MongoMemoryReplSet.create({ replSet: { count: 1, dbName: "ics_dev" } });
  databaseUrl = server.getUri("ics_dev");
  const name = databaseName(databaseUrl);
  if (name !== "ics_dev") {
    throw new Error(`Refusing to run the chat-flow test against "${name || "unknown"}". Only ics_dev is allowed.`);
  }
  process.env.DATABASE_URL = databaseUrl;
  process.env.JWT_SECRET = "ics-dev-test-secret-ics-dev-test-secret";
}, { timeout: 120_000 });

after(async () => {
  if (server) await server.stop();
});

test("failed checks are stored in ics_dev and the next lookup stays locked", { timeout: 60_000 }, async () => {
  assert.equal(databaseName(process.env.DATABASE_URL || ""), "ics_dev");
  const { prisma } = await import("../lib/prisma");
  const { resolveStoreTurn } = await import("../lib/woo-chat");
  const { wooLockKey } = await import("../lib/woo-lockout");
  const { sealSecret } = await import("../lib/secret-box");

  const user = await prisma.user.create({
    data: { email: `woo-verify-${Date.now()}@example.com`, password: "not-a-real-password", name: "Woo test" },
  });
  const bot = await prisma.chatbot.create({
    data: {
      userId: user.id,
      name: "Woo test bot",
      woocommerceEnabled: true,
      woocommerceDomain: "https://shop.example.com",
      woocommerceUsername: "ck_test",
      woocommerceAppPassword: sealSecret("cs_test"),
    },
  });
  const conversation = await prisma.conversation.create({ data: { chatbotId: bot.id } });
  const calls: string[] = [];
  const stored = {
    id: bot.id,
    woocommerceEnabled: true,
    woocommerceDomain: bot.woocommerceDomain,
    woocommerceUsername: bot.woocommerceUsername,
    woocommerceAppPassword: bot.woocommerceAppPassword,
  };

  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const turn = await resolveStoreTurn({
        chatbot: stored,
        message: "order 1001 pin 111111",
        conversationId: conversation.id,
        clientKey: "203.0.113.9",
      }, { client: client(calls) });
      assert.equal(turn.orders.length, 0);
      assert.equal(JSON.stringify(turn).includes(SECRET_ITEM), false);
      if (attempt < 4) assert.equal(turn.visitorMessage, WOO_NO_MATCH);
      else assert.equal(turn.visitorMessage, WOO_LOCKED);
    }

    const key = wooLockKey(bot.id, `conversation:${conversation.id}`);
    const bucket = await prisma.rateLimitBucket.findUnique({ where: { key } });
    assert.ok(bucket);
    assert.equal(bucket.count >= 5, true);

    const callsBefore = calls.length;
    const blocked = await resolveStoreTurn({
      chatbot: stored,
      message: "order 1001 last 4 3210",
      conversationId: conversation.id,
      clientKey: "203.0.113.9",
    }, { client: client(calls) });
    assert.equal(blocked.visitorMessage, WOO_LOCKED);
    assert.equal(blocked.orders.length, 0);
    assert.equal(calls.length, callsBefore);

    const open = await prisma.conversation.create({ data: { chatbotId: bot.id } });
    const verified = await resolveStoreTurn({
      chatbot: stored,
      message: "buyer@example.com delivery pin 560001",
      conversationId: open.id,
      clientKey: "203.0.113.9",
    }, { client: client(calls) });
    assert.equal(verified.orders.length, 1);
    assert.match(verified.orders[0].total, /₹/);
    assert.equal(verified.orderNote.includes("buyer@example.com"), false);
  } finally {
    await prisma.rateLimitBucket.deleteMany({ where: { key: { startsWith: `woo-verify:${bot.id}:` } } });
    await prisma.conversation.deleteMany({ where: { chatbotId: bot.id } });
    await prisma.chatbot.delete({ where: { id: bot.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
});
