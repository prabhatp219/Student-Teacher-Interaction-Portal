const router = require("express").Router();
const { upload, download } = require("../middleware/assignmentFiles");
const { assignmentAccess, submissionAccess } = require("../services/assignmentAccess");

const submissionCtrl = require("../controllers/submission.controller");
const auth = require("../middleware/auth");
const { requireRole } = require("../middleware/rbac");


// ✅ STUDENT: submit assignment
router.post(
  "/assignment/:assignmentId",
  auth,
  requireRole(["student"]),
  assignmentAccess,
  upload,
  submissionCtrl.submit
);


// ✅ FACULTY: get all submissions for an assignment
router.get(
  "/assignment/:assignmentId",
  auth,
  requireRole(["faculty", "admin"]),
  assignmentAccess,
  submissionCtrl.listForAssignment
);


// ✅ VIEW single submission
router.get("/:id/files/:fileId", auth, submissionAccess, (req, res) =>
  download(res, req.submission.files, req.params.fileId));
router.get("/:id", auth, submissionAccess, submissionCtrl.getSubmission);


// ✅ FACULTY: grade submission
router.put(
  "/:id/grade",
  auth,
  requireRole(["faculty", "admin"]),
  submissionAccess,
  submissionCtrl.gradeSubmission
);

module.exports = router;
