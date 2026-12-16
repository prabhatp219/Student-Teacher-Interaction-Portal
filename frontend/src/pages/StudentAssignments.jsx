import { useEffect, useState } from "react";
import "../styles/StudentAssignments.css";
import { api } from "../utils/api";
import AssignmentList from "../components/AssignmentList";
import PropTypes from "prop-types";
import { FilePicker, FileList } from "../components/AssignmentFiles";
import { assignmentForm, responseTypes } from "../utils/assignment";

export default function StudentAssignments() {
  const [assignments, setAssignments] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/assignments/student", { signal: controller.signal })
      .then(res => setAssignments(res.data))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);
  if (failed) return <p role="alert">Couldn’t load assignments. Please try again.</p>;
  if (!assignments) return <p>Loading assignments…</p>;

  return <main className="student-work">
    <AssignmentList assignments={assignments} renderWork={(a, showAll) =>
      <StudentWork assignment={a} onSave={submission => {
        setAssignments(prev => prev.map(item => item._id === a._id ? { ...item, submission } : item));
        if (!a.submission) showAll();
      }} />
    } />
  </main>;
}

function StudentWork({ assignment: a, onSave }) {
  const submission = a.submission;
  const [editing, setEditing] = useState(false);
  const [answer, setAnswer] = useState("");
  const [files, setFiles] = useState([]);
  const [kept, setKept] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const mode = a.responseType || "either";
  const graded = submission?.grade != null || submission?.status === "graded";
  const path = "/submissions/" + submission?._id;

  function edit() {
    setAnswer(submission?.content || "");
    setKept(submission?.files || []);
    setFiles([]);
    setError("");
    setEditing(true);
  }

  async function submit(event) {
    event.preventDefault();
    const count = files.length + kept.length;
    if ((!count && !answer.trim()) || (mode === "both" && (!count || !answer.trim()))) {
      return setError("Please provide " + responseTypes[mode].toLowerCase() + ".");
    }
    setBusy(true);
    setError("");
    try {
      const body = assignmentForm({ answer, keepFiles: kept.map(f => f._id).join(",") }, files);
      const { data } = await api.post("/submissions/assignment/" + a._id, body);
      onSave(data);
      setFiles([]);
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.msg || "Couldn't submit your work. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    {editing ? <form onSubmit={submit} className="st-asgn-expanded-input">
      <fieldset disabled={busy}>
        {mode !== "file" && <textarea aria-label="Your answer" maxLength={5000} placeholder="Write your answer…"
          value={answer} onChange={e => setAnswer(e.target.value)} />}
        {mode !== "text" && <>
          <FileList files={kept} path={path} remove={id => setKept(old => old.filter(f => f._id !== id))} />
          <FilePicker files={files} kept={kept} onChange={setFiles} />
        </>}
        {error && <p role="alert">{error}</p>}
        <div className="st-asgn-action-group">
          <button className="st-asgn-save-btn">{busy ? "Submitting…" : submission ? "Save changes" : "Submit work"}</button>
          <button type="button" className="st-asgn-cancel-btn" onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </fieldset>
    </form> : <>
      {submission && <section className="st-asgn-receipt">
        <strong>Your submission</strong>
        <small role="status">Submitted {new Date(submission.submittedAt).toLocaleString()}</small>
        {submission.content && <p>{submission.content}</p>}
        <FileList files={submission.files} path={path} />
        {submission.grade != null && <strong>Grade {submission.grade} / {a.maxMarks}</strong>}
        {submission.feedback && <p>{submission.feedback}</p>}
      </section>}
      {!graded && <button className="st-asgn-interaction-btn" onClick={edit}>
        {submission ? "Edit submission" : "Add your work"}
      </button>}
    </>}
  </>;
}

StudentWork.propTypes = {
  onSave: PropTypes.func.isRequired,
  assignment: PropTypes.shape({
    _id: PropTypes.string.isRequired, title: PropTypes.string.isRequired,
    description: PropTypes.string, attachments: PropTypes.array, submission: PropTypes.object,
    dueAt: PropTypes.string, maxMarks: PropTypes.number, responseType: PropTypes.string,
    course: PropTypes.shape({ title: PropTypes.string }), courseName: PropTypes.string,
  }).isRequired,
};
