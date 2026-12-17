import { useState } from "react";
import PropTypes from "prop-types";
import AdminDialog from "./AdminDialog";

export default function UserTable({ users, updateUser }) {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [action, setAction] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const filtered = users.filter(u => (!role || role === u.role)
    && (!status || (u.isActive === false ? "disabled" : "active") === status)
    && [u.name, u.email].join(" ").toLowerCase().includes(query.trim().toLowerCase()));

  function dismiss() {
    setAction(null);
    setError("");
  }

  async function confirm() {
    setBusy(true);
    try {
      await updateUser(action.user._id, action.type === "Delete");
      dismiss();
    } catch (err) {
      setError(err.response?.data?.msg || "Couldn’t update this account.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="manage-panel">
    <div className="manage-tools">
      <input type="search" aria-label="Find user" placeholder="Search name or email" value={query} onChange={e => setQuery(e.target.value)} />
      <select aria-label="Role" value={role} onChange={e => setRole(e.target.value)}>
        <option value="">All roles</option><option value="student">Students</option><option value="faculty">Faculty</option>
      </select>
      <select aria-label="Account status" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All statuses</option><option value="active">Active</option><option value="disabled">Disabled</option>
      </select>
    </div>
    <div className="manage-row directory-row manage-labels">
      <span>Account</span><span>Role</span><span>Status</span><span>Actions</span>
    </div>
    {filtered.map(u => {
      const toggle = u.isActive === false ? "Enable" : "Disable";
      return <div key={u._id} className="manage-row directory-row">
        <div className="directory-person"><span>{u.name?.[0]?.toUpperCase()}</span>
          <div><strong>{u.name}</strong><small>{u.email}</small></div>
        </div>
        <span className="directory-role">{u.role}</span>
        <span className={"manage-badge " + (u.isActive === false ? "neutral" : "")}>{u.isActive === false ? "Disabled" : "Active"}</span>
        <div className="manage-actions">
          <button onClick={() => setAction({ type: toggle, user: u })}>{toggle}</button>
          <button className="danger" onClick={() => setAction({ type: "Delete", user: u })}>Delete</button>
        </div>
      </div>;
    })}
    <footer>{filtered.length ? filtered.length + " of " + users.length + " accounts" : "No users found."}</footer>
    {action && <AdminDialog title={action.type + " account?"} busy={busy} onDismiss={dismiss}>
      <p>{action.user.name} · {action.user.email}</p>
      <p>{action.type === "Delete" ? "This permanently deletes the account." :
        action.type === "Disable" ? "This removes access to the portal." : "This restores access to the portal."}</p>
      {error && <p role="alert">{error}</p>}
      <div className="manage-buttons">
        <button disabled={busy} onClick={dismiss}>Cancel</button>
        <button className={action.type === "Delete" ? "manage-danger" : "manage-primary"} disabled={busy} onClick={confirm}>{action.type}</button>
      </div>
    </AdminDialog>}
  </section>;
}
UserTable.propTypes = { users: PropTypes.array.isRequired, updateUser: PropTypes.func.isRequired };
