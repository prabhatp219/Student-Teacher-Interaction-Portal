const Submission = require("../models/Submission");
const { checkSize } = require("../middleware/assignmentFiles");

exports.submit = async (req, res) => {
  const assignment = req.assignment;
  const { answer = "", keepFiles } = req.body || {};
  if (typeof answer !== "string" || answer.length > 5000 || (keepFiles != null && typeof keepFiles !== "string")) {
    return res.status(400).json({ msg: "Check your answer and attachments." });
  }
  const filter = { assignment: assignment._id, student: req.user.id };
  const existing = await Submission.findOne(filter).select("+files.data");
  if (existing?.grade != null || existing?.status === "graded") {
    return res.status(409).json({ msg: "Graded work cannot be changed." });
  }
  const kept = (existing?.files || []).filter(f => keepFiles == null || keepFiles.split(",").includes(f.id));
  const files = [...kept, ...req.attachments];
  if (!checkSize(files)) return res.status(400).json({ msg: "Use up to 5 files, 10 MB total." });
  const content = answer.trim();
  const mode = assignment.responseType;
  if ((!content && !files.length) || (mode === "both" && (!content || !files.length)) ||
      (mode === "file" && (!files.length || content)) || (mode === "text" && (!content || files.length))) {
    return res.status(400).json({ msg: "Please follow the required submission format." });
  }
  const submission = existing || new Submission(filter);
  submission.set({ content, files, submittedAt: new Date() });
  await submission.save();
  res.status(existing ? 200 : 201).json(submission);
};

exports.listForAssignment = async (req, res) => {
  const subs = await Submission.find({ assignment: req.assignment._id })
    .populate("student", "name email").sort({ submittedAt: -1, _id: -1 });
  res.json(subs);
};

exports.getSubmission = async (req, res) => {
  await req.submission.populate("student gradedBy", "name email");
  res.json(req.submission);
};

exports.gradeSubmission = async (req, res) => {
  const s = req.submission;
  s.grade = req.body.grade;
  s.feedback = req.body.feedback;
  s.gradedBy = req.user.id;
  await s.save();
  res.json(s);
};
