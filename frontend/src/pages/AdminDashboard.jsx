// AdminDashboard.jsx — Create User form
import "../styles/admin.css";
import { Link } from "react-router-dom";
import { useState } from "react";
import { api } from "../utils/api";

const EyeIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);
const EyeOffIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
    <line x1="1" y1="1" x2="23" y2="23"/>
  </svg>
);

export default function AdminDashboard() {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success'|'error', msg }
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      await api.post("/admin/create-user", form);
      setStatus({ type: "success", msg: `User "${form.name}" created successfully.` });
      setForm({ name: "", email: "", password: "", role: "student" });
    } catch (err) {
      setStatus({ type: "error", msg: err.response?.data?.msg || "Failed to create user." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="manage create-account">
      <div className="manage-title">
        <div><h1>Create user</h1><p>Add a student or faculty account to the portal.</p></div>
        <Link to="/admin/users" className="manage-secondary">View users</Link>
      </div>
      <div className="manage-panel">
        {/* Status Message */}
        {status && (
          <div role={status.type === "error" ? "alert" : "status"} className={`admin-status ${status.type}`}>
            {status.type === "success" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            )}
            {status.msg}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="admin-form">
          <h2>Account details</h2>
          <div className="admin-form-row">
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="new-name">Full name</label>
              <input
                className="admin-form-input"
                id="new-name" name="name"
                placeholder="e.g. Rahul Sharma"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="new-email">Email address</label>
              <input
                className="admin-form-input"
                id="new-email" name="email"
                type="email"
                placeholder="e.g. rahul@college.edu"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="new-password">Temporary password</label>
              <div className="admin-password-group">
                <input
                  className="admin-form-input"
                  type={showPassword ? "text" : "password"}
                  name="password" id="new-password" autoComplete="new-password"
                  placeholder="Min. 8 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
                <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} className="admin-eye-icon" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label" htmlFor="new-role">Role</label>
              <select
                className="admin-form-select"
                id="new-role" name="role"
                value={form.role}
                onChange={handleChange}
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </select>
            </div>
          </div>

          <div className="manage-buttons">
            <button type="button" disabled={loading} onClick={() => setForm({ name: "", email: "", password: "", role: "student" })}>
              Clear
            </button>
            <button type="submit" className="manage-primary" disabled={loading}>
              {loading ? (
                <>
                  <span className="admin-spinner" />
                  Creating...
                </>
              ) : (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Create User
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </main>
  );
}