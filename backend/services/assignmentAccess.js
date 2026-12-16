const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");

async function scope(user) {
  if (user.role === "admin") return {};
  if (!["student", "faculty"].includes(user.role)) return { course: { $in: [] } };
  const student = user.role === "student";
  const courses = await Course.distinct("_id", student
    ? { students: user.id, isActive: true }
    : { faculty: user.id });
  return { course: { $in: courses }, ...(student && { status: "published" }) };
}

async function assignmentAccess(req, res, next) {
  const id = req.params.assignmentId || req.params.id;
  const query = Assignment.findOne({ _id: id, ...await scope(req.user) });
  if (req.params.fileId && !req.submission) query.select("+attachments.data");
  req.assignment = await query;
  if (!req.assignment) return res.status(404).json({ msg: "Assignment unavailable" });
  next();
}

async function submissionAccess(req, res, next) {
  const filter = { _id: req.params.id };
  if (req.user.role === "student") filter.student = req.user.id;
  const query = Submission.findOne(filter);
  if (req.params.fileId) query.select("+files.data");
  req.submission = await query;
  if (!req.submission) return res.status(404).json({ msg: "Submission unavailable" });
  req.params.assignmentId = req.submission.assignment;
  return assignmentAccess(req, res, next);
}

module.exports = { scope, assignmentAccess, submissionAccess };
