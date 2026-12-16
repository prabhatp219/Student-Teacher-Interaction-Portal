import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import "../../styles/CourseDetails.css";
import { api } from "../../utils/api";
import AssignmentList from "../../components/AssignmentList";
import { FilePicker } from "../../components/AssignmentFiles";
import { assignmentForm, responseTypes } from "../../utils/assignment";

export default function CourseDetails() {
  const { id } = useParams();
  const [course, setCourse] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [creating, setCreating] = useState(false);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([api.get("/courses/" + id, config), api.get("/assignments/course/" + id, config)])
      .then(([info, list]) => {
        setCourse(info.data.course || info.data);
        setAssignments(list.data);
      }).catch(() => {
        if (!controller.signal.aborted) setError("Couldn't load this course. Please try again.");
      });
    return () => controller.abort();
  }, [id]);

  function closeForm() {
    setCreating(false);
    setFiles([]);
    setError("");
  }

  async function publish(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (!fields.title.trim() || (!fields.description.trim() && !files.length)) {
      return setError("Add a title and either instructions or an attachment.");
    }
    fields.dueAt = new Date(fields.dueAt).toISOString();
    setBusy(true);
    setError("");
    try {
      const { data } = await api.post("/assignments/course/" + id, assignmentForm(fields, files));
      setAssignments(prev => [data, ...prev]);
      closeForm();
    } catch (err) {
      setError(err.response?.data?.msg || "Couldn't publish. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!course) return <p>{error || "Loading course…"}</p>;
  return <main className="course-work">
    <Link to="/faculty/courses">← My courses</Link>
    <header>
      <p>{[course.code, course.department, course.semester && "Semester " + course.semester].filter(Boolean).join(" · ")}</p>
      <h1>{course.title}</h1>
      {course.description && <p>{course.description}</p>}
    </header>
    <div className="cw-heading">
      <h2>Assignments <span>{assignments.length}</span></h2>
      {!creating && <button className="cw-primary" onClick={() => setCreating(true)}>＋ Create assignment</button>}
    </div>
    {creating && <form onSubmit={publish}>
      <fieldset disabled={busy}>
        <legend>New assignment</legend>
        <label>Title<input name="title" placeholder="e.g. Binary search practice" required maxLength={200} autoFocus /></label>
        <label>Instructions<textarea name="description" rows={3} maxLength={10000}
          placeholder="Describe the task or attach a brief below." /></label>
        <FilePicker files={files} onChange={setFiles} />
        <div className="cw-options">
          <label>Due date and time<input type="datetime-local" name="dueAt" required /></label>
          <label>Students submit<select name="responseType">
            {Object.entries(responseTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="cw-actions">
          <button className="cw-primary">{busy ? "Publishing…" : "Publish assignment"}</button>
          <button type="button" onClick={closeForm}>Cancel</button>
        </div>
      </fieldset>
    </form>}
    {!assignments.length && !creating && <article>No assignments yet. Create one to share it with enrolled students.</article>}
    {assignments.length > 0 && <AssignmentList assignments={assignments} singleCourse />}
    <details className="cw-roster">
      <summary>Enrolled students ({course.students?.length || 0})</summary>
      {course.students?.map(student => <p key={student._id}>{student.name} · {student.email}</p>)}
    </details>
  </main>;
}
