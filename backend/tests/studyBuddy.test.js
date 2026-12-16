const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const Course = require("../models/Course");
const routes = require("../routes/student.routes");

const send = global.fetch;
const courseId = "0123456789abcdef01234567";
let server;
before(async () => {
  process.env.JWT_SECRET = "study-test";
  process.env.STUDY_BUDDY_API_KEY = "test-key";
  delete process.env.STUDY_BUDDY_URL;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_MODEL;
  const app = express();
  app.use(express.json(), routes);
  await new Promise(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
});
after(() => server.close());

function post(body, role = "student") {
  const headers = { "Content-Type": "application/json" };
  if (role) headers.Authorization = "Bearer " + jwt.sign({ id: "learner", role }, process.env.JWT_SECRET);
  return send("http://127.0.0.1:" + server.address().port + "/study-buddy", {
    method: "POST", headers, body: JSON.stringify(body),
  });
}

test("requires a signed student token", async () => {
  assert.equal((await post({}, null)).status, 401);
  assert.equal((await post({}, "faculty")).status, 403);
  assert.equal((await post({}, "admin")).status, 403);
});

test("rejects malformed input and excessive history", async () => {
  for (const body of [{ question: " " }, { question: "x".repeat(2001) },
    { question: "help", courseId: {} }, { question: "help", history: [null] },
    { question: "help", history: Array(5).fill({ question: "Q", answer: "A" }) }]) {
    assert.equal((await post(body)).status, 400);
  }
});

test("checks active enrollment and sends only selected course context and recent turns", async t => {
  let course = null;
  const lookup = t.mock.method(Course, "findOne", () => ({
    select: () => ({ lean: async () => course }),
  }));
  const provider = t.mock.method(global, "fetch", async () =>
    Response.json({ choices: [{ message: { content: "Try a stack." } }] }));
  const body = { courseId, question: "Hint?", history: [{ question: "Quiz me", answer: "Which structure uses LIFO?" }] };
  assert.equal((await post(body)).status, 403);
  assert.deepEqual(lookup.mock.calls[0].arguments[0], { _id: courseId, students: "learner", isActive: true });
  assert.equal(provider.mock.callCount(), 0);
  course = { title: "Data structures", description: "Stacks", students: ["private-id"] };
  assert.deepEqual(await (await post(body)).json(), { answer: "Try a stack." });
  const { messages } = JSON.parse(provider.mock.calls[0].arguments[1].body);
  assert.match(messages[1].content, /Data structures/);
  assert.doesNotMatch(JSON.stringify(messages), /private-id|learner/);
  assert.deepEqual(messages.slice(2).map(m => m.content), ["Quiz me", "Which structure uses LIFO?", "Hint?"]);
});

test("handles missing configuration and provider errors without exposing details", async t => {
  const provider = t.mock.method(global, "fetch", async () => new Response("private error", { status: 500 }));
  delete process.env.STUDY_BUDDY_API_KEY;
  assert.equal((await post({ question: "Help" })).status, 503);
  assert.equal(provider.mock.callCount(), 0);
  process.env.STUDY_BUDDY_API_KEY = "test-key";
  const res = await post({ question: "Help" });
  assert.equal(res.status, 502);
  assert.doesNotMatch(await res.text(), /private error/);
});

test("Gemini key alone enables tutoring and stays private on a custom endpoint", async t => {
  delete process.env.STUDY_BUDDY_API_KEY;
  process.env.GEMINI_API_KEY = "gemini-test";
  const provider = t.mock.method(global, "fetch", async () =>
    Response.json({ choices: [{ message: { content: "A stack uses LIFO." } }] }));
  const body = { question: "How does a stack work?" };
  assert.deepEqual(await (await post(body)).json(), { answer: "A stack uses LIFO." });
  const [url, options] = provider.mock.calls[0].arguments;
  assert.equal(url, "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
  assert.equal(options.headers.Authorization, "Bearer gemini-test");
  assert.equal(JSON.parse(options.body).model, "gemini-3.1-flash-lite");

  process.env.STUDY_BUDDY_URL = "http://localhost:11434/v1/chat/completions";
  provider.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  assert.equal((await post(body)).status, 429);
  assert.equal(provider.mock.calls[1].arguments[1].headers.Authorization, undefined);
});
