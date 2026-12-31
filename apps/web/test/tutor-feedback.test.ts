import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { giveFeedback, isFeedbackEnabled } from "../src/lib/tutor-feedback.ts";

const config = { apiKey: "test-key", passcode: "open" };
const payload = { questionId: "typescript/async/a", turns: [{ text: "async always gives a promise" }] };

function fakeGroq(...replies: (Response | Error)[]) {
  const bodies: { messages: { content: string; role: string }[]; model: string }[] = [];
  const send = (async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(init.body as string));
    const reply = replies.shift()!;
    if (reply instanceof Error) {
      throw reply;
    }
    return reply;
  }) as unknown as typeof fetch;
  return { bodies, send };
}

const answer = (content: string) => Response.json({ choices: [{ message: { content } }] });
const good = () => answer(JSON.stringify({ solid: false, text: "What if it throws?" }));

describe("tutor feedback", () => {
  it("is off unless both settings are present", () => {
    assert.equal(isFeedbackEnabled(config), true);
    assert.equal(isFeedbackEnabled({ apiKey: "test-key" }), false);
  });

  it("never calls Groq for a wrong passcode or a bad request", async () => {
    const groq = fakeGroq();
    assert.equal((await giveFeedback(payload, "nope", config, groq.send)).status, 401);
    assert.equal((await giveFeedback({ ...payload, questionId: "x" }, "open", config, groq.send)).status, 400);
    assert.equal((await giveFeedback(null, "open", config, groq.send)).status, 400);
    const long = { ...payload, turns: [{ text: "a".repeat(1201) }] };
    assert.equal((await giveFeedback(long, "open", config, groq.send)).status, 400);
    assert.equal(groq.bodies.length, 0);
  });

  it("sends the reference as system text and the learner's words only as a user turn", async () => {
    const groq = fakeGroq(good());
    const result = await giveFeedback(payload, "open", config, groq.send);
    assert.deepEqual(result, { body: { solid: false, text: "What if it throws?" }, status: 200 });
    const [system, user] = groq.bodies[0]!.messages;
    assert.match(system!.content, /Promise<number>/);
    assert.ok(!system!.content.includes(payload.turns[0]!.text));
    assert.deepEqual(user, { content: payload.turns[0]!.text, role: "user" });
  });

  it("falls back to the second model, then says the allowance is used up", async () => {
    const limited = () => new Response("", { status: 429 });
    const rescued = fakeGroq(limited(), good());
    assert.equal((await giveFeedback(payload, "open", config, rescued.send)).status, 200);
    assert.notEqual(rescued.bodies[0]!.model, rescued.bodies[1]!.model);
    assert.equal((await giveFeedback(payload, "open", config, fakeGroq(limited(), limited()).send)).status, 429);
  });

  it("survives timeouts and malformed replies", async () => {
    const result = await giveFeedback(payload, "open", config, fakeGroq(new Error("timeout"), answer("hi")).send);
    assert.equal(result.status, 502);
  });
});
