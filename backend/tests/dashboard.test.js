const { test } = require("node:test");
const assert = require("node:assert/strict");
const Course = require("../models/Course");
const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Announcement = require("../models/Announcement");
const { getStudentDashboard } = require("../controllers/student.controller");
const { getFacultyDashboard } = require("../controllers/faculty.controller");

const assignments = [{ _id: "a" }, { _id: "b" }, { _id: "c" }];

function prepare(t) {
  t.mock.method(Assignment, "find", filter => {
    assert.deepEqual(filter, { course: { $in: ["course"] }, status: "published" });
    return { select: () => ({ sort: () => ({ lean: async () => assignments }) }) };
  });
}

test("student progress excludes submitted work and recognizes a zero grade", async t => {
  prepare(t);
  t.mock.method(Course, "find", () => ({ select: async () => [{ _id: "course" }] }));
  t.mock.method(User, "findById", () => ({ select: async () => ({ department: "CS" }) }));
  t.mock.method(Announcement, "countDocuments", async () => 2);
  t.mock.method(Submission, "find", filter => {
    assert.equal(filter.student, "student");
    return { select: () => ({ lean: async () => [{ assignment: "b" }, { assignment: "c", grade: 0 }] }) };
  });
  let data;
  await getStudentDashboard({ user: { id: "student" } }, { json: value => { data = value; } });
  assert.equal(data.pendingAssignments, 1);
  assert.equal(data.submitted, 2);
  assert.deepEqual(data.recent.map(a => a.progress), ["To do", "Submitted", "Graded"]);
});

test("faculty progress includes only reviews for published work in assigned courses", async t => {
  prepare(t);
  t.mock.method(Course, "find", async filter => {
    assert.deepEqual(filter, { faculty: "teacher", isActive: true });
    return [{ _id: "course", students: [] }];
  });
  t.mock.method(Submission, "aggregate", async pipeline => {
    assert.deepEqual(pipeline[0].$match.assignment.$in, ["a", "b", "c"]);
    return [{ _id: "a", total: 4, reviewed: 1 }, { _id: "c", total: 2, reviewed: 2 }];
  });
  let data;
  await getFacultyDashboard({ user: { id: "teacher" } }, { json: value => { data = value; } });
  assert.equal(data.toReview, 3);
  assert.equal(data.reviewed, 3);
  assert.deepEqual(data.recent.map(a => a.toReview), [3, 0, 0]);
});
