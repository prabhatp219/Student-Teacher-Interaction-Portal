import { useState } from "react";
import PropTypes from "prop-types";
import { Link, useLocation } from "react-router-dom";
import { FileList } from "./AssignmentFiles";
import { responseTypes } from "../utils/assignment";
import "../styles/AssignmentList.css";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const courseName = a => a.course?.title || a.courseName || "Other";
const labels = { todo: "To do", submitted: "Submitted", graded: "Graded", published: "Published",
  draft: "Draft", archived: "Archived", "not published": "Unpublished" };

function statusOf(a, student) {
  if (!student) return a.status;
  if (!a.submission) return "todo";
  return a.submission.grade != null || a.submission.status === "graded" ? "graded" : "submitted";
}

export default function AssignmentList({ assignments, singleCourse = false, renderWork }) {
  const [filter, setFilter] = useState("all");
  const { state } = useLocation();
  const [course, setCourse] = useState(state?.courseId || "");
  const [expanded, setExpanded] = useState(state?.assignmentId || null);
  const [order, setOrder] = useState("newest");
  const student = Boolean(renderWork);
  const courses = new Map(assignments.map(a => [a.course?._id || courseName(a), courseName(a)]));
  if (state?.courseId) courses.set(state.courseId, state.courseName);
  const rows = assignments.map(a => ({
    a, status: statusOf(a, student), due: new Date(a.dueAt), matches: !course || (a.course?._id || courseName(a)) === course,
  }));
  const counts = { all: 0 };
  if (student) {
    rows.sort((left, right) => {
      if (order === "due") return left.due - right.due;
      if (order === "latestDue") return right.due - left.due;
      return (Date.parse(right.a.createdAt) || 0) - (Date.parse(left.a.createdAt) || 0);
    });
  }
  for (const row of rows) {
    if (!row.matches) continue;
    counts.all++;
    counts[row.status] = (counts[row.status] || 0) + 1;
  }
  const filters = student ? ["todo", "submitted", "graded"] : Object.keys(labels).filter(key => counts[key]);
  const visible = row => row.matches && (filter === "all" || row.status === filter);

  return <section className={"al-list" + (student ? "" : " al-faculty")} aria-label="Assignments">
    {!singleCourse && <div className="al-heading">
      <h1>Assignments</h1>
      <div className="al-controls">
      {(courses.size > 1 || state?.courseId) && <select aria-label="Filter by course" value={course}
        onChange={e => { setCourse(e.target.value); setFilter("all"); }}>
        <option value="">All courses</option>
        {[...courses].sort((a, b) => a[1].localeCompare(b[1])).map(([id, name]) =>
          <option key={id} value={id}>{name}</option>)}
      </select>}
      {student && <select aria-label="Sort assignments" value={order} onChange={e => setOrder(e.target.value)}>
        <option value="newest">Newest posted</option>
        <option value="due">Earliest due date</option>
        <option value="latestDue">Latest due date</option>
      </select>}
      </div>
    </div>}
    {!singleCourse && assignments.length > 0 && (student || filters.length > 1) &&
      <div className="al-tabs" aria-label="Filter by status" role="group">
        {["all", ...filters].map(key => <button key={key} aria-pressed={filter === key}
          onClick={() => setFilter(key)}>{labels[key] || "All"} <span>{counts[key] || 0}</span></button>)}
      </div>}
    <div className="al-box">
      {rows.some(visible) ? <div className="al-columns" aria-hidden="true">
        <span>Assignment</span><span>Due date</span><span>Status</span>
      </div> : <p className="al-empty">{assignments.length ? "No assignments match this filter." : "No assignments yet."}</p>}
      {rows.map(row => {
        const { a, status, due } = row;
        const open = expanded === a._id;
        const count = a.attachments?.length || 0;
        const mode = responseTypes[a.responseType || "either"];
        return <div className="al-item" hidden={!visible(row)} key={a._id}>
          <div className="al-line">
            <button type="button" className="al-toggle" aria-expanded={open} aria-controls={"work-" + a._id}
              onClick={() => setExpanded(open ? null : a._id)}>
              <span className="al-name">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                  <path d="M14 3H5v18h14V8l-5-5Zm0 0v5h5M9 12h6M9 16h4" />
                </svg>
                <span><strong title={a.title}>{a.title}</strong>
                  <small>{singleCourse ? mode : courseName(a)}{student && a.createdAt && " · Posted " + date.format(new Date(a.createdAt))}{count > 0 && " · " + count + (count === 1 ? " file" : " files")}</small>
                </span>
              </span>
              <span className="al-date"><span>{date.format(due)}</span><small>{time.format(due)}</small></span>
              <span className={"al-status al-" + status}>{labels[status] || status}</span>
              <svg className="al-arrow" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
            </button>
            {!student && <Link className="al-review" to={"/faculty/assignment/" + a._id + "/submissions"}>View submissions</Link>}
          </div>
          <div className="al-detail" id={"work-" + a._id} hidden={!open}>
            <h3>{a.title}</h3>
            {a.description && <p className="al-description">{a.description}</p>}
            <FileList path={"/assignments/" + a._id} files={a.attachments} />
            <p className="al-format"><strong>Submission format</strong> · {mode}</p>
            {student && renderWork(a, () => setFilter("all"))}
          </div>
        </div>;
      })}
    </div>
  </section>;
}

AssignmentList.propTypes = {
  assignments: PropTypes.array.isRequired,
  singleCourse: PropTypes.bool,
  renderWork: PropTypes.func,
};
