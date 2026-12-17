import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import AdminDialog from "../../components/AdminDialog";
import "../../styles/admin_course.css";

const memberId = person => person._id || person;
const fields = { code: "Course code", title: "Course title", department: "Department", semester: "Semester" };

export default function AdminCourses() {
  const [courses, setCourses] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState("");
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    async function load() {
      try {
        const records = [];
        let page = 1;
        // The course API returns only the first page by default.
        while (true) {
          const { data } = await api.get("/courses", { ...config, params: { page, limit: 100 } });
          records.push(...data.data);
          if (!data.data.length || records.length >= (data.total ?? records.length)) break;
          page++;
        }
        setCourses(records);
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load courses. Refresh to try again.");
      }
    }
    load();
    return () => controller.abort();
  }, [version]);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/admin/users", { signal: controller.signal })
      .then(({ data }) => setUsers(data.data || data))
      .catch(() => { if (!controller.signal.aborted) setError("Couldn’t load enrollment options."); });
    return () => controller.abort();
  }, []);

  async function run(request) {
    setBusy(true);
    setError("");
    try {
      await request();
      setDialog(null);
      setVersion(v => v + 1);
    } catch (err) {
      setError(err.response?.data?.msg || "Couldn’t save that change. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    values.semester = values.semester ? Number(values.semester) : null;
    run(() => dialog.course ? api.put("/courses/" + dialog.course._id, values) : api.post("/courses", values));
  }

  function updateMembers(event, course, role, action) {
    event.preventDefault();
    const id = new FormData(event.currentTarget).get("member");
    if (id) run(() => api.post("/courses/" + course._id + "/" + action + "-" + role, { [role + "Id"]: id }));
  }

  const filtered = courses?.filter(c => [c.code, c.title, c.department].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const selected = dialog?.course;
  const dismiss = () => { setDialog(null); setError(""); };

  return <main className="manage">
    <div className="manage-title">
      <div><h1>Courses</h1><p>Course details, teaching staff and enrollment</p></div>
      <button className="manage-primary" onClick={() => setDialog({ title: "Create course" })}>+ Create course</button>
    </div>
    {!dialog && error && <p role="alert">{error}</p>}
    <section className="manage-panel">
      <div className="manage-tools">
        <input type="search" aria-label="Find course" placeholder="Search by title, code or department" value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <div className="manage-row registry-row manage-labels">
        <span>Course</span><span>Faculty</span><span>Students</span><span>Status</span><span>Enrollment</span>
      </div>
      {filtered?.map(c => <div key={c._id}>
        <div className="manage-row registry-row">
          <div><strong>{c.title}</strong><small>{[c.code, c.department, c.semester && "Semester " + c.semester].filter(Boolean).join(" · ")}</small></div>
          <span>{c.faculty?.length || 0}<span className="registry-caption"> faculty</span></span>
          <span>{c.students?.length || 0}<span className="registry-caption">{c.students?.length === 1 ? " student" : " students"}</span></span>
          <span className={"manage-badge " + (!c.isActive ? "neutral" : "")}>{c.isActive ? "Active" : "Inactive"}</span>
          <button aria-expanded={expanded === c._id} className="registry-toggle" onClick={() => setExpanded(expanded === c._id ? "" : c._id)}>
            {expanded === c._id ? "Close" : "Manage"}
          </button>
        </div>
        {expanded === c._id && <div className="registry-details">
          {c.description && <p>{c.description}</p>}
          {["faculty", "student"].map(role => {
            const assigned = c[role === "faculty" ? "faculty" : "students"] || [];
            const ids = new Set(assigned.map(memberId));
            const available = users.filter(u => u.role === role && !ids.has(u._id));
            return <fieldset key={role} disabled={busy}>
              <legend>{role === "faculty" ? "Faculty" : "Students"}</legend>
              {["add", "remove"].map(action => {
                const options = action === "add" ? available : assigned;
                return <form key={action + version} onSubmit={e => updateMembers(e, c, role, action)}>
                  <select required name="member" aria-label={action + " " + role} defaultValue="" disabled={!options.length}>
                    <option value="">{action === "add" ? "Choose " + role : "Assigned " + (role === "student" ? "students" : role)} ({options.length})</option>
                    {options.map(person => <option key={memberId(person)} value={memberId(person)}>
                      {person.name || person}{person.email && " · " + person.email}
                    </option>)}
                  </select>
                  <button disabled={!options.length}>{action === "add" ? "Add" : "Remove"}</button>
                </form>;
              })}
            </fieldset>;
          })}
          <div className="manage-actions">
            <button disabled={busy} onClick={() => setDialog({ title: "Edit course", course: c })}>Edit course</button>
            <button disabled={busy} className="danger" onClick={() => setDialog({ title: "Delete course?", course: c, remove: true })}>Delete course</button>
          </div>
        </div>}
      </div>)}
      <footer>{!courses ? "Loading courses…" : filtered.length ? filtered.length + " of " + courses.length + " courses" : "No courses found."}</footer>
    </section>
    {dialog && <AdminDialog title={dialog.title} onDismiss={dismiss} busy={busy}>
      {error && <p role="alert">{error}</p>}
      {dialog.remove ? <>
        <p>Permanently delete {selected.title} ({selected.code})? This cannot be undone.</p>
        <div className="manage-buttons">
          <button disabled={busy} onClick={dismiss}>Cancel</button>
          <button className="manage-danger" disabled={busy} onClick={() => run(() => api.delete("/courses/" + selected._id))}>Delete course</button>
        </div>
      </> : <form onSubmit={save}>
        <div className="registry-fields">
          {Object.entries(fields).map(([field, label]) => <label key={field}>{label}
            <input name={field} required={field === "code" || field === "title"} type={field === "semester" ? "number" : "text"} defaultValue={selected?.[field] || ""} />
          </label>)}
        </div>
        <label>Description<textarea name="description" rows={3} defaultValue={selected?.description} /></label>
        <div className="manage-buttons">
          <button type="button" disabled={busy} onClick={dismiss}>Cancel</button>
          <button className="manage-primary" disabled={busy}>{selected ? "Save changes" : "Create course"}</button>
        </div>
      </form>}
    </AdminDialog>}
  </main>;
}
