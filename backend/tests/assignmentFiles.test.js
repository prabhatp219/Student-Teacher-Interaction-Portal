const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Course = require("../models/Course");
const Submission = require("../models/Submission");
require("../models/User");

const id = () => String(new mongoose.Types.ObjectId());
const faculty = id(), student = id(), peer = id(), course = id();
let server;
before(async () => {
  process.env.JWT_SECRET = "test";
  const app = express();
  app.use(express.json());
  app.use("/assignments", require("../routes/assignment.routes"));
  app.use("/submissions", require("../routes/submission.routes"));
  await new Promise(resolve => { server = app.listen(0, "127.0.0.1", resolve); });
});
after(() => server.close());

function request(path, user, body) {
  const role = user === student || user === peer ? "student" : "faculty";
  const token = jwt.sign({ id: user, role }, "test");
  return fetch("http://127.0.0.1:" + server.address().port + path, {
    method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + token }, body,
  });
}

function form(fields, files = []) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.append(key, value);
  for (const [name, bytes] of files) body.append("files", new Blob([bytes]), name);
  return body;
}

test("publish, read, submit, review and enforce file permissions", async t => {
  // Exercise Express, multipart parsing and Mongoose schemas without touching a live database.
  const courseDoc = { _id: new mongoose.Types.ObjectId(course), title: "Algorithms", code: "CS" };
  t.mock.method(Course.collection, "findOne", async q => String(q.faculty) === faculty ? courseDoc : null);
  t.mock.method(Course.collection, "find", () => ({ toArray: async () => [courseDoc] }));
  t.mock.method(Course.collection, "distinct", async (_, q) =>
    [faculty, student, peer].includes(String(q.students || q.faculty)) ? [courseDoc._id] : []);
  let assignment, submission;
  t.mock.method(Assignment.collection, "insertOne", async doc => { assignment = doc; return {}; });
  t.mock.method(Assignment.collection, "findOne", async q =>
    q.course.$in.length && String(q._id) === String(assignment._id) ? assignment : null);
  t.mock.method(Submission.collection, "insertOne", async doc => { submission = doc; return {}; });
  t.mock.method(Submission.collection, "findOne", async q =>
    (!q.student || String(q.student) === student) ? submission : null);

  const fields = { title: "Stacks", dueAt: "2030-02-01", responseType: "both" };
  const brief = [["brief.pdf", "%PDF-1.4 sample"], ["data.csv", "a,b"]];
  const create = "/assignments/course/" + course;
  assert.equal((await request(create, id(), form(fields, brief))).status, 404);
  const published = await request(create, faculty, form(fields, brief));
  assert.equal(published.status, 201);
  const a = await published.json();
  assert.equal(a.attachments.length, 2);
  assert.equal(a.attachments[0].data, undefined);
  const path = "/assignments/" + a._id + "/files/" + a.attachments[0]._id;
  const pdf = await request(path, student);
  assert.equal(pdf.headers.get("content-type"), "application/pdf");
  assert.equal(await pdf.text(), brief[0][1]);
  assert.equal((await request(path, id())).status, 404);
  const submit = "/submissions/assignment/" + a._id;
  assert.equal((await request(submit, student, form({ answer: "only text" }))).status, 400);
  const result = await request(submit, student, form({ answer: "LIFO" }, [["answer.txt", "my answer"]]));
  assert.equal(result.status, 201);
  const s = await result.json();
  assert.equal(s.content, "LIFO");
  assert.equal(s.files[0].data, undefined);
  const file = "/submissions/" + s._id + "/files/" + s.files[0]._id;
  assert.equal(await (await request(file, student)).text(), "my answer");
  assert.equal(await (await request(file, faculty)).text(), "my answer");
  assert.equal((await request(file, peer)).status, 404);
  assert.equal((await request(file, id())).status, 404);
  assert.equal((await request(submit, student, form({answer: "changed", keepFiles: ""}))).status, 400);
});

test("rejects invalid formats, disguised files, empty files and too many uploads", async () => {
  for (const files of [[["run.exe", "data"]], [["test.pdf", "invalid"]], [["empty.txt", ""]],
    Array(6).fill(["test.txt", "text"])]) {
    const res = await request("/assignments/course/" + course, faculty, form({}, files));
    assert.equal(res.status, 400);
  }
});
