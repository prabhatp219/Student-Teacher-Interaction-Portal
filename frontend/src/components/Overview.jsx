import { useContext, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import { AuthContext } from "../context/AuthContext";
import { api } from "../utils/api";
import Icon from "./PortalIcon";
import "../styles/Overview.css";

const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function Overview({ role }) {
  const { user } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const admin = role === "admin";
  const student = role === "student";
  const home = "/" + role;

  useEffect(() => {
    const controller = new AbortController();
    const get = async path => (await api.get(path, { signal: controller.signal })).data;
    async function load() {
      try {
        if (admin) {
          const [counts, logs] = await Promise.all([get("/admin/reports"), get("/admin/logs?limit=5")]);
          setData({ ...counts, recent: logs.data });
        } else {
          setData(await get(home + "/dashboard"));
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    load();
    return () => controller.abort();
  }, [admin, home, attempt]);

  if (failed) return <div className="overview ov-notice" role="alert">Couldn’t load the dashboard.
    <button onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Try again</button></div>;
  if (!data) return <div className="overview" role="status">Loading dashboard…</div>;

  const metrics = admin ? [
    ["people", "Total users", data.users], ["courses", "Faculty", data.faculty], ["assignments", "Activity logs", data.logs],
  ] : student ? [
    ["courses", "Enrolled courses", data.enrolledCourses], ["assignments", "Pending assignments", data.pendingAssignments],
    ["bell", "Announcements", data.announcements],
  ] : [
    ["courses", "Active courses", data.activeCourses], ["people", "Students", data.totalStudents],
    ["assignments", "Awaiting review", data.toReview],
  ];
  const actions = admin ? [
    ["people", "Create user", "/admin"], ["courses", "Manage courses", "/admin/courses"], ["dashboard", "Manage users", "/admin/users"],
  ] : student ? [
    ["assignments", "View assignments", "/student/assignments"], ["buddy", "Open Study Buddy", "/student/study-buddy"], ["messages", "Messages", "/student/messages"],
  ] : [
    ["courses", "Manage courses", "/faculty/courses"], ["assignments", "Review assignments", "/faculty/assignments"], ["messages", "Messages", "/faculty/messages"],
  ];
  const done = admin ? data.students : student ? data.submitted : data.reviewed;
  const total = admin ? data.users : done + (student ? data.pendingAssignments : data.toReview);
  const percent = total ? Math.round(100 * done / total) : 0;
  const recent = data.recent || [];
  return <div className="overview">
    <div className="ov-heading">
      <div>
        <p>{admin ? "Administration" : "Welcome back, " + (user.name?.trim().split(/\s+/)[0] || role)}</p>
        <h1>{admin ? "Portal overview" : "Dashboard"}</h1>
      </div>
      <span><Icon name="calendar" size={17} />{day.format(new Date())}</span>
    </div>
    <div className="ov-metrics">
      {metrics.map(([icon, label, value]) => <div key={label}>
        <span><Icon name={icon} size={22} /></span>
        <div><p>{label}</p><strong>{value ?? "—"}</strong></div>
      </div>)}
    </div>
    <div className="ov-grid">
      <section className="ov-recent">
        <div className="ov-title">
          <h2>{admin ? "Recent activity" : "Recent assignments"}</h2>
          <Link to={home + (admin ? "/logs" : "/assignments")}>View all <Icon name="arrow" size={16} /></Link>
        </div>
        {!recent.length && <div className="ov-empty">
          <Icon name="assignments" size={32} />
          <strong>{admin ? "No activity yet" : "No published assignments"}</strong>
          {!admin && <Link to={home + "/courses"}>View my courses</Link>}
        </div>}
        {recent.map(item => {
          const status = student ? item.progress : item.toReview ? item.toReview + " to review" : "Up to date";
          const tone = student ? { "To do": "pending", Graded: "done" }[status] : item.toReview ? "pending" : "done";
          const url = admin ? "/admin/logs" : student ? "/student/assignments" : "/faculty/assignment/" + item._id + "/submissions";
          return <Link key={item._id} className="ov-row" to={url} state={student ? { assignmentId: item._id } : null}>
            <div>
              <strong>{admin ? item.action.replaceAll("_", " ").toLowerCase() : item.title}</strong>
              <small>{admin ? item.actor?.name || "System" : item.courseName}</small>
            </div>
            <time>{admin ? "" : "Due "}{shortDate.format(new Date(admin ? item.createdAt : item.dueAt))}</time>
            {!admin && <span className={"ov-tag " + (tone || "")}>{status}</span>}
            <Icon name="next" size={16} />
          </Link>;
        })}
      </section>
      <div className="ov-side">
        <section>
          <h2>{admin ? "User breakdown" : student ? "Assignment progress" : "Review progress"}</h2>
          <div className="ov-progress">
            <div className="ov-ring" style={{ "--portion": percent + "%" }}>{total ? percent + "%" : "—"}</div>
            <div><strong>{done ?? "—"} of {total || 0}</strong>
              <p>{admin ? "Student accounts" : student ? "Assignments submitted" : "Submissions reviewed"}</p>
            </div>
          </div>
        </section>
        <section>
          <h2>Quick actions</h2>
          {actions.map(([icon, label, url]) => <Link key={url} to={url}>
            <Icon name={icon} size={18} />{label}<Icon name="next" size={15} />
          </Link>)}
        </section>
      </div>
    </div>
  </div>;
}

Overview.propTypes = { role: PropTypes.oneOf(["student", "faculty", "admin"]).isRequired };
