import { useEffect, useState } from "react";
import { api } from "../../utils/api";
import "../../styles/admin_logs.css";

const actions = ["USER_LOGIN", "USER_CREATED", "USER_DELETED", "USER_ENABLED", "USER_DISABLED",
  "PASSWORD_RESET", "COURSE_CREATED", "COURSE_UPDATED", "COURSE_DELETED", "USERS_BULK_IMPORT", "SYSTEM_SETTINGS_UPDATE"];
const limit = 15;
const actionName = value => value.replaceAll("_", " ").toLowerCase().replace(/^./, first => first.toUpperCase());
const defaults = { search: "", action: "", period: "", page: 1 };

export default function AdminLogs() {
  const [filters, setFilters] = useState(defaults);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const { search, action, period, page } = filters;
  const pages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setLoading(true);
    const timer = setTimeout(async () => {
      const params = { page, limit };
      if (action) params.action = action;
      if (search.trim()) params.search = search.trim();
      if (period) {
        const from = new Date();
        if (period === "today") from.setHours(0, 0, 0, 0);
        else from.setDate(from.getDate() - Number(period));
        params.from = from.toISOString();
      }
      try {
        const { data } = await api.get("/admin/logs", { params, signal: controller.signal });
        setLogs(data.data);
        setTotal(data.total);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, search ? 250 : 0);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [search, action, period, page, refresh]);

  function change(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value, page: 1 });
  }

  return <main className="manage">
    <div className="manage-title">
      <div><h1>Activity logs</h1><p>Account access, user changes and course activity</p></div>
      <button className="manage-primary" onClick={() => setRefresh(n => n + 1)} disabled={loading}>Refresh</button>
    </div>
    <section className="manage-panel">
      <div className="manage-tools">
        <input type="search" name="search" aria-label="Find event" placeholder="Search action or IP address" value={search} onChange={change} />
        <select aria-label="Action type" name="action" value={action} onChange={change}>
          <option value="">All actions</option>
          {actions.map(a => <option key={a} value={a}>{actionName(a)}</option>)}
        </select>
        <select aria-label="Date range" name="period" value={period} onChange={change}>
          <option value="">All time</option><option value="today">Today</option>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
        </select>
        {(search || period || action) && <button className="log-clear" onClick={() => setFilters(defaults)}>Clear filters</button>}
      </div>
      {loading || failed || !logs.length ? <div className="log-empty" role={failed ? "alert" : undefined}>
        {failed ? "Couldn’t load activity. Try refreshing." : loading ? "Loading activity…" : "No events found."}
      </div> : <>
        <div className="log-summary">
          <strong>{total} matching events</strong>
          <span>On this page</span>
          {Object.entries({ LOGIN: "Logins", USER: "User events", COURSE: "Course events" }).map(([key, label]) =>
            <span key={key}>{label} · {logs.filter(l => l.action.includes(key)).length}</span>)}
        </div>
        <div className="manage-row log-row manage-labels">
          <span>Event</span><span>Actor</span><span>Time</span><span>IP address</span>
        </div>
        {logs.map(log => {
          const when = new Date(log.createdAt);
          const tone = /DELETE|DISABLED/.test(log.action) ? "negative" : /CREATE|ENABLED/.test(log.action) ? "" : "neutral";
          return <div className="manage-row log-row" key={log._id}>
            <div><span className={"manage-badge " + tone} title={log.action}>{actionName(log.action)}</span>
              {log.meta && Object.keys(log.meta).length > 0 && <details>
                <summary>Details</summary><pre>{JSON.stringify(log.meta, null, 2)}</pre>
              </details>}
            </div>
            <div><strong>{log.actor?.name || "System"}</strong>
              <small>{[log.actor?.role, log.actor?.email].filter(Boolean).join(" · ")}</small>
            </div>
            <time dateTime={log.createdAt}>
              {when.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              <small>{when.toLocaleTimeString()}</small>
            </time>
            <span className="log-ip">{log.ip || "—"}</span>
          </div>;
        })}
        <footer>
          <span>{(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} events</span>
          <div className="manage-actions">
            <button disabled={page === 1} onClick={() => setFilters({ ...filters, page: page - 1 })}>Previous</button>
            <span>{page} / {pages}</span>
            <button disabled={page >= pages} onClick={() => setFilters({ ...filters, page: page + 1 })}>Next</button>
          </div>
        </footer>
      </>}
    </section>
  </main>;
}
