import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../utils/api";
import { FileList } from "../../components/AssignmentFiles";
import "../../styles/AssignmentList.css";
import "../../styles/FacultySubmissions.css";

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const nameOf = s => s.student?.name || "Unknown student";

export default function FacultySubmissions() {
  const { id } = useParams();
  const [subs, setSubs] = useState(null);
  const [assignment, setAssignment] = useState(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("newest");

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    setSubs(null);
    setFailed(false);
    setAssignment(null);
    setSearch("");
    api.get("/submissions/assignment/" + id, config)
      .then(({ data }) => setSubs(data.submissions || data))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    api.get("/assignments/" + id, config)
      .then(({ data }) => setAssignment(data))
      .catch(() => { /* The submission list still works without the assignment title. */ });
    return () => controller.abort();
  }, [id]);

  if (failed) return <p role="alert">Couldn’t load submissions. Please try again.</p>;
  if (!subs) return <p>Loading submissions…</p>;

  const query = search.trim().toLowerCase();
  const rows = subs.filter(s => [nameOf(s), s.student?.email].some(value => value?.toLowerCase().includes(query)));
  rows.sort((a, b) => {
    if (order === "name") return nameOf(a).localeCompare(nameOf(b));
    const difference = Date.parse(b.submittedAt) - Date.parse(a.submittedAt);
    return order === "oldest" ? -difference : difference;
  });

  return <main className="al-list review-list">
    <Link to="/faculty/assignments">← Assignments</Link>
    <div className="al-heading">
      <div>
        <h1>Submissions <span>{subs.length}</span></h1>
        {assignment && <p>{[assignment.course?.title || assignment.courseName, assignment.title].filter(Boolean).join(" · ")}</p>}
      </div>
      {subs.length > 0 && <div className="al-controls">
        <input type="search" aria-label="Search by name or email" placeholder="Name or email"
          value={search} onChange={e => setSearch(e.target.value)} />
        <select aria-label="Sort submissions" value={order} onChange={e => setOrder(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>}
    </div>
    <div className="al-box">
      {rows.length ? <div className="al-columns" aria-hidden="true">
        <span>Student</span><span>Submitted</span><span>Work</span><span>Grade</span>
      </div> : <p className="al-empty">{subs.length ? "No matching students." : "No submissions yet."}</p>}
      {rows.map(s => {
        const open = s._id === expanded;
        const name = nameOf(s);
        const submitted = new Date(s.submittedAt);
        const count = s.files?.length || 0;
        const work = [s.content && "Text", count > 0 && count + (count === 1 ? " file" : " files")].filter(Boolean).join(" + ");
        const graded = s.grade != null;
        return <div className="al-item" key={s._id}>
          <button type="button" className="al-toggle" aria-expanded={open} aria-controls={"review-" + s._id}
            onClick={() => setExpanded(open ? null : s._id)}>
            <span className="al-name">
              <span className="review-avatar" aria-hidden="true">{name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}</span>
              <span><strong>{name}</strong><small>{s.student?.email}</small></span>
            </span>
            <span className="al-date">{date.format(submitted)}<small>{time.format(submitted)}</small></span>
            <span className="review-work">{work || "—"}</span>
            <span className={"al-status " + (graded ? "al-graded" : "al-todo")}>
              {graded ? s.grade + (assignment?.maxMarks ? " / " + assignment.maxMarks : "") : "Ungraded"}
            </span>
            <svg className="al-arrow" aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div className="al-detail" hidden={!open} id={"review-" + s._id}>
            <h3>{name}</h3>
            <small>{s.student?.email}</small>
            {s.content && <section><h4>Answer</h4><p>{s.content}</p></section>}
            {count > 0 && <section><h4>Attachments</h4>
              <FileList files={s.files} path={"/submissions/" + s._id} />
            </section>}
            {s.feedback && <section><h4>Feedback</h4><p>{s.feedback}</p></section>}
          </div>
        </div>;
      })}
    </div>
  </main>;
}
