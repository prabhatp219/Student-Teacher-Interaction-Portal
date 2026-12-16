import { useEffect, useState } from "react";
import AssignmentList from "../../components/AssignmentList";
import { api } from "../../utils/api";
import "../../styles/FacultyAssignment.css";

export default function Assignments() {
  const [assignments, setAssignments] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/assignments", { signal: controller.signal })
      .then(({ data }) => setAssignments(data.assignments || data))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  if (failed) return <p role="alert">Couldn’t load assignments. Please try again.</p>;
  if (!assignments) return <p>Loading assignments…</p>;
  return <AssignmentList assignments={assignments} />;
}
