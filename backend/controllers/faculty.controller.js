const Course = require("../models/Course");
const User = require("../models/User");
const Assignment = require("../models/Assignment");
const Submission = require("../models/Submission");

exports.getFacultyDashboard = async (req, res) => {
  try {
    const facultyId = req.user.id;

    const courses = await Course.find({
      faculty: facultyId,
      isActive: true,
    });

    // Collect unique student IDs across all active courses taught by this faculty member
    const studentIds = [
      ...new Set(courses.flatMap((course) => (course.students || []).map(String))),
    ];

    // Count only existing, active student accounts
    const totalStudents = studentIds.length
      ? await User.countDocuments({ _id: { $in: studentIds }, role: "student" })
      : 0;

    const assignments = await Assignment.find({
      course: { $in: courses.map(c => c._id) }, status: "published",
    }).select("title courseName dueAt").sort({ createdAt: -1, _id: -1 }).lean();
    const totals = await Submission.aggregate([
      { $match: { assignment: { $in: assignments.map(a => a._id) } } },
      { $group: {
        _id: "$assignment", total: { $sum: 1 },
        reviewed: { $sum: { $cond: [{ $or: [
          { $isNumber: "$grade" }, { $eq: ["$status", "graded"] },
        ] }, 1, 0] } },
      } },
    ]);
    const reviews = new Map(totals.map(t => [String(t._id), t.total - t.reviewed]));
    res.json({
      activeCourses: courses.length,
      totalStudents,
      toReview: totals.reduce((sum, t) => sum + t.total - t.reviewed, 0),
      reviewed: totals.reduce((sum, t) => sum + t.reviewed, 0),
      recent: assignments.slice(0, 5).map(a => ({
        ...a, toReview: reviews.get(String(a._id)) || 0,
      })),
    });
  } catch (err) {
    console.error("faculty.dashboard", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getMyFacultyCourses = async (req, res) => {
  try {
    const facultyId = req.user.id;

    const courses = await Course.find({
      faculty: facultyId,
      isActive: true,
    }).populate("faculty", "name email");

    res.json(courses);
  } catch (err) {
    console.error("faculty.getMyCourses", err);
    res.status(500).json({ message: "Server error" });
  }
};
