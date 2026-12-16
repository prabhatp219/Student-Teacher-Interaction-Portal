const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");
const Course = require("../models/Course");
const { scope } = require("../services/assignmentAccess");

exports.listByCourse = async (req, res) => {
  const assignments = await Assignment.find(await scope(req.user))
    .and([{ course: req.params.courseId }]).populate("course", "title code").sort({ dueAt: 1 });
  res.json(assignments);
};

function fields(body) {
  const allowed = ["title", "description", "dueAt", "maxMarks", "allowLate", "latePenaltyPercent", "responseType", "status"];
  return Object.fromEntries(allowed.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]]));
}

exports.createForCourse = async (req, res) => {
  const { courseId } = req.params;
  const course = await Course.findOne({
    _id: courseId, ...(req.user.role === "faculty" && { faculty: req.user.id }),
  });
  if (!course) return res.status(404).json({ msg: "Course unavailable" });
  const assignment = new Assignment({
    maxMarks: 100, ...fields(req.body || {}), attachments: req.attachments,
    course: courseId, courseName: course.title, createdBy: req.user.id, status: "published",
  });
  if (!assignment.description && !assignment.attachments.length) {
    return res.status(400).json({ msg: "Add instructions or attach a file." });
  }
  if (assignment.validateSync()) return res.status(400).json({ msg: "Check the assignment details." });
  await assignment.save();
  await assignment.populate("course", "title code");
  res.status(201).json(assignment);
};

exports.getAssignment = async (req, res) => {
  await req.assignment.populate("course", "title code");
  res.json(req.assignment);
};

exports.getAllAssignments = async (req, res) => {
  res.json(await Assignment.find(await scope(req.user)).populate("course", "title code").sort({ createdAt: -1 }));
};

exports.updateAssignment = async (req, res) => {
  req.assignment.set(fields(req.body || {}));
  if (req.assignment.validateSync()) return res.status(400).json({ msg: "Check the assignment details." });
  await req.assignment.save();
  res.json(req.assignment);
};

exports.deleteAssignment = async (req, res) => {
  await req.assignment.deleteOne();
  res.json({ msg: "Deleted" });
};

exports.getStudentAssignments = async (req, res) => {
  const assignments = await Assignment.find(await scope(req.user))
    .populate("course", "title code").sort({ createdAt: -1, _id: -1 });
  const submissions = await Submission.find({
    assignment: { $in: assignments.map(a => a._id) }, student: req.user.id,
  });
  const byAssignment = new Map(submissions.map(s => [String(s.assignment), s]));
  res.json(assignments.map(a => ({ ...a.toJSON(), submission: byAssignment.get(a.id) || null })));
};
