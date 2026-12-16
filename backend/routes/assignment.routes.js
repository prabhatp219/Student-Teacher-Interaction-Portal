const router = require('express').Router({ mergeParams: true });
const assignmentCtrl = require('../controllers/assignment.controller');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const { upload, download } = require("../middleware/assignmentFiles");
const { assignmentAccess } = require("../services/assignmentAccess");

// list assignments for a course
router.get('/', auth, assignmentCtrl.getAllAssignments);
router.get('/course/:courseId', auth, assignmentCtrl.listByCourse);
router.get("/student", auth, requireRole(["student"]), assignmentCtrl.getStudentAssignments);

// create assignment (faculty)
router.post('/course/:courseId', auth, requireRole(['faculty','admin']), upload, assignmentCtrl.createForCourse);

// individual assignment routes
router.get('/:id/files/:fileId', auth, assignmentAccess, (req, res) =>
  download(res, req.assignment.attachments, req.params.fileId));
router.get('/:id', auth, assignmentAccess, assignmentCtrl.getAssignment);
router.put('/:id', auth, requireRole(['faculty','admin']), assignmentAccess, assignmentCtrl.updateAssignment);
router.delete('/:id', auth, requireRole(['faculty','admin']), assignmentAccess, assignmentCtrl.deleteAssignment);

module.exports = router;
