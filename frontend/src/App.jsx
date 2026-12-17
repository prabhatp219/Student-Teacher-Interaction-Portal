import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";

// student
import StudentLayout from "./pages/StudentLayout";
import StudentDashboard from "./pages/StudentDashboard";
import StudentCourses from "./pages/StudentCourses";
import StudentAssignments from "./pages/StudentAssignments";
import StudyBuddy from "./pages/StudyBuddy";
import MessagesPage from "./pages/MessagesPage";

// faculty
import FacultyDashboard from "./pages/faculty/FacultyDashboard";
import FacultyLayout from "./pages/faculty/FacultyLayout";
import FacultyAssignment from "./pages/faculty/FacultyAssignment";
import MyCourses from "./pages/faculty/MyCourses";
import CourseDetails from "./pages/faculty/CourseDetails";
import FacultySubmissions from "./pages/faculty/FacultySubmissions";

// admin
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminUsers from "./pages/admin_subpages/AdminUsers";
import AdminCourses from "./pages/admin_subpages/AdminCourses";
import AdminLogs from "./pages/admin_subpages/AdminLogs";
import Dashboard from "./pages/admin_subpages/Dashboard";
import AdminLayout from "./pages/AdminLayout";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />

      {/* Student */}
      <Route
        path="/student"
        element={
          <ProtectedRoute role="student">
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<StudentDashboard />} />
        <Route path="courses" element={<StudentCourses />} />
        <Route path="assignments" element={<StudentAssignments />} />
        <Route path="study-buddy" element={<StudyBuddy />} />
        <Route path="messages" element={<MessagesPage />} />
      </Route>

      {/* Faculty */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute role="faculty">
            <FacultyLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<FacultyDashboard />} />

        {/* assignments list */}
        <Route path="assignments" element={<FacultyAssignment />} />

        {/* ✅ FIXED: relative path */}
        <Route
          path="assignment/:id/submissions"
          element={<FacultySubmissions />}
        />

        {/* courses */}
        <Route path="courses" element={<MyCourses />} />

        {/* ✅ FIXED: removed /faculty prefix */}
        <Route path="courses/:id" element={<CourseDetails />} />
        <Route path="messages" element={<MessagesPage />} />
      </Route>

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute role="admin">
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="logs" element={<AdminLogs />} />
      </Route>

      {/* fallback */}
      <Route path="*" element={<div>404 — Page not found</div>} />
    </Routes>
  );
}
