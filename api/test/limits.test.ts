import { describe, expect, it, vi } from "vitest";

import app from "../src/index";
import { signAppToken } from "../src/lib/jwt";
import type { Sendwire } from "../src/types";

// Just enough D1 for the daily counter upsert and one signed-in user.
function fakeDb() {
  const counts = new Map<string, number>();
  const user = { id: "u1", provider: "google", auth_user: JSON.stringify({ email: "Me@Example.test" }), profile: "{}" };
  return {
    prepare: (sql: string) => ({
      bind: (key: string, day: string) => ({
        first: async () => {
          if (sql.includes("FROM users")) return key === user.id ? user : null;
          const n = (counts.get(`${key}|${day}`) ?? 0) + 1;
          counts.set(`${key}|${day}`, n);
          return { count: n };
        },
      }),
    }),
  };
}

function env() {
  let aiCalls = 0;
  const send = vi.fn<Sendwire["send"]>(async () => ({ ok: true, messageId: "m1" }));
  const reply = { candidates: [{ content: { parts: [{ text: "ok" }] } }] };
  return {
    get aiCalls() {
      return aiCalls;
    },
    send,
    bindings: {
      DB: fakeDb(),
      AI: { gateway: () => ({ run: async () => (aiCalls++, Response.json(reply)) }) },
      AI_DAILY_LIMIT: "1",
      SENDWIRE: { send },
      ADMIN_EMAIL: "admin@example.test",
      EMAIL_FROM: "from@example.test",
      EMAIL_REPLY_TO: "reply@example.test",
      APP_URL: "https://example.test",
    },
  };
}

const post = (path: string, body: unknown, bindings: object, headers: Record<string, string> = {}) =>
  app.request(path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) }, bindings);

describe("Gita AI quota", () => {
  it("stops concurrent requests from one key at the limit", async () => {
    const e = env();
    const res = await Promise.all([1, 2, 3].map(() => post("/ai/chat", { message: "hi" }, e.bindings, { "x-guest-id": "g1" })));
    const bodies = await Promise.all(res.map((r) => r.json() as Promise<{ limitReached: boolean }>));
    expect(bodies.filter((b) => !b.limitReached)).toHaveLength(1);
    expect(e.aiCalls).toBe(1);
  });

  it("caps guests per IP even when they rotate x-guest-id", async () => {
    const e = env();
    let allowed = 0;
    for (let i = 0; i < 15; i++) {
      const r = await post("/ai/chat", { message: "hi" }, e.bindings, { "x-guest-id": `g${i}`, "CF-Connecting-IP": "203.0.113.7" });
      if (!((await r.json()) as { limitReached: boolean }).limitReached) allowed++;
    }
    expect(allowed).toBe(10); // limit 1 × 10 devices per IP
  });
});

describe("mail routes", () => {
  it("reject CR/LF in correction fields that reach the subject", async () => {
    const r = await post("/mail/correction", { language: "en\r\nBcc: x@example.test", chapter: "1", verse: "1", message: "m" }, env().bindings);
    expect(r.status).toBe(400);
  });

  it("throttle mail to one recipient", async () => {
    const e = env();
    const statuses = [];
    for (let i = 0; i < 4; i++) statuses.push((await post("/mail/welcome", { email: "v@example.test" }, e.bindings)).status);
    expect(statuses).toEqual([200, 200, 200, 429]);
    expect(e.send).toHaveBeenCalledTimes(3);
    expect(e.send.mock.calls[0][0]).toMatchObject({
      from: { email: "from@example.test", name: "Gita Sadhana" },
      to: "v@example.test",
      replyTo: "reply@example.test",
    });
  });

  it.each([
    ["RECIPIENT_REJECTED", false, 400],
    ["E_RECIPIENT_SUPPRESSED", false, 400],
    ["RATE_LIMITED", true, 502],
    ["E_SENDER_DOMAIN_NOT_AVAILABLE", false, 502],
  ])("answer %s without retrying", async (code, retryable, status) => {
    const e = env();
    e.send.mockResolvedValue({ ok: false, error: { code, message: "internal detail", retryable } });
    const r = await post("/mail/welcome", { email: "v@example.test" }, e.bindings);
    expect(r.status).toBe(status);
    expect(await r.text()).not.toContain("internal detail");
    expect(e.send).toHaveBeenCalledTimes(1);
  });

  it("don't limit a signed-in user mailing their own address", async () => {
    const e = env();
    const token = await signAppToken("test-secret", { userId: "u1", provider: "google" });
    const bindings = { ...e.bindings, JWT_SECRET: "test-secret" };
    const statuses = [];
    for (let i = 0; i < 5; i++) {
      statuses.push((await post("/mail/newsletter", { email: "me@example.test", frequency: "weekly" }, bindings, { Authorization: `Bearer ${token}` })).status);
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200]);
    // Someone else's address is still limited for the same signed-in user.
    const other = [];
    for (let i = 0; i < 4; i++) {
      other.push((await post("/mail/newsletter", { email: "victim@example.test", frequency: "weekly" }, bindings, { Authorization: `Bearer ${token}` })).status);
    }
    expect(other).toEqual([200, 200, 200, 429]);
  });
});
