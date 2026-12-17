import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../utils/api";
import UserTable from "../../components/UserTable";
import "../../styles/admin_user.css";

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/admin/users", { signal: controller.signal })
      .then(({ data }) => setUsers(data.filter(u => ["student", "faculty"].includes(u.role))))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  async function updateUser(id, remove) {
    let active;
    if (remove) await api.delete("/admin/users/" + id);
    else active = (await api.patch("/admin/users/" + id + "/toggle-active")).data.isActive;
    setUsers(prev => remove ? prev.filter(u => u._id !== id) :
      prev.map(u => u._id === id ? { ...u, isActive: active } : u));
  }

  return <main className="manage">
    <div className="manage-title">
      <div><h1>Users</h1><p>Student and faculty accounts</p></div>
      <Link className="manage-primary" to="/admin">+ Create user</Link>
    </div>
    {failed ? <p role="alert">Couldn’t load the user directory.</p> :
      users ? <UserTable users={users} updateUser={updateUser} /> : <p role="status">Loading users…</p>}
  </main>;
}
