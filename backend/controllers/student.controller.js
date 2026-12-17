const Course = require("../models/Course");
const Assignment = require("../models/Assignment");
const Announcement = require("../models/Announcement");
const User = require("../models/User");
const Submission = require("../models/Submission");

/**
 * Student dashboard summary
 */
const getStudentDashboard = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Enrolled courses
    const courses = await Course.find({
      students: studentId,
      isActive: true,
    }).select("_id department");

    const enrolledCourses = courses.length;
    const courseIds = courses.map(c => c._id);

    const assignments = await Assignment.find({
      course: { $in: courseIds },
      status: "published",
    }).select("title courseName dueAt").sort({ createdAt: -1, _id: -1 }).lean();
    const submitted = await Submission.find({
      student: studentId, assignment: { $in: assignments.map(a => a._id) },
    }).select("assignment grade status").lean();
    const completed = new Map(submitted.map(s => [
      String(s.assignment), s.grade != null || s.status === "graded" ? "Graded" : "Submitted",
    ]));
    const pendingAssignments = assignments.length - completed.size;

    // Announcements
    const student = await User.findById(studentId).select("department role");

    const announcements = await Announcement.countDocuments({
      $or: [
        { audience: "all" },
        { audience: "department", department: student.department },
        { audience: "role", role: "student" },
        { audience: "course", course: { $in: courseIds } },
      ],
    });

    res.json({
      enrolledCourses,
      pendingAssignments,
      submitted: completed.size,
      recent: assignments.slice(0, 5).map(a => ({
        ...a, progress: completed.get(String(a._id)) || "To do",
      })),
      announcements,
    });
  } catch (err) {
    console.error("Student dashboard error:", err);
    res.status(500).json({
      message: "Failed to load dashboard",
      error: err.message,
    });
  }
};

/**
 * Get logged-in student's courses
 */
const getMyCourses = async (req, res) => {
  try {
    const studentId = req.user.id;

    const courses = await Course.find({
      students: studentId,
      isActive: true,
    })
      .select("code title description department semester faculty")
      .populate("faculty", "name email");

    res.json(courses);
  } catch (err) {
    console.error("student.getMyCourses", err);
    res.status(500).json({ msg: "Server error" });
  }
};

module.exports = {
  getStudentDashboard,
  getMyCourses,
};
