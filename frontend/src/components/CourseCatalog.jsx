import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PropTypes from "prop-types";
import Icon from "./PortalIcon";
import { api } from "../utils/api";
import "../styles/MyCourses.css";

export default function CourseCatalog({ student = false }) {
  const [courses, setCourses] = useState(null);
  const [query, setQuery] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get(student ? "/student/courses" : "/courses/my/faculty", { signal: controller.signal })
      .then(({ data }) => setCourses(data.courses || data))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [student]);

  const results = (courses || []).filter(c =>
    [c.code, c.title, c.department].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a, b) => a.title.localeCompare(b.title));

  return <main className="catalog">
    <header>
      <div><h1>My courses</h1>
        <p>{student ? "Enrolled courses" : "Assigned courses"}{courses && " · " + courses.length}</p>
      </div>
      <input type="search" placeholder="Search by title, code or department" aria-label="Search courses"
        value={query} onChange={e => setQuery(e.target.value)} />
    </header>
    {failed ? <p role="alert">Couldn’t load your courses. Please refresh and try again.</p> :
      !courses ? <p role="status">Loading courses…</p> :
      !results.length ? <p className="catalog-empty">{courses.length ? "No courses match your search." : "No courses available yet."}</p> :
      <div className="catalog-grid">
        {results.map(c => <article key={c._id}>
          <div className="catalog-code"><Icon name="courses" />{c.code || "Course"}
            {c.semester != null && <span>Semester {c.semester}</span>}
          </div>
          <h2>{c.title}</h2>
          {c.department && <p>{c.department}</p>}
          {c.description && (c.description.length > 155 ?
            <details><summary>Course description</summary><p>{c.description}</p></details> :
            <p className="catalog-description">{c.description}</p>)}
          <Link to={student ? "/student/assignments" : "/faculty/courses/" + c._id}
            state={student ? { courseId: c._id, courseName: c.title } : null}>
            {student ? "View assignments" : "Manage course"}<Icon name="arrow" size={17} />
          </Link>
        </article>)}
      </div>}
  </main>;
}
CourseCatalog.propTypes = { student: PropTypes.bool };
