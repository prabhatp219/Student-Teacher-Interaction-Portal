import { useContext, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { AuthContext } from "../context/AuthContext";
import Icon from "./PortalIcon";
import "../styles/PortalLayout.css";
import "../styles/MessageAlerts.css";
import useMessageAlerts from "../utils/useMessageAlerts";

export default function PortalLayout({ role }) {
  const { user, logout } = useContext(AuthContext);
  const alerts = useMessageAlerts(user._id);
  const badge = alerts.total > 99 ? "99+" : alerts.total;
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const drawer = useRef(null);
  const student = role === "student";
  const home = "/" + role;
  const links = [
    ["dashboard", "Dashboard", home],
    ["courses", "My courses", home + "/courses"],
    ["assignments", "Assignments", home + "/assignments"],
    ["messages", "Messages", home + "/messages"],
  ];
  if (student) links.push(["buddy", "Study Buddy", "/student/study-buddy"]);

  const nav = <div className="portal-nav">
    <div className="portal-brand"><Icon name="logo" size={30} />EduPortal
      <button aria-label="Close menu" onClick={() => drawer.current.close()}><Icon name="close" /></button>
    </div>
    <p>{role} workspace</p>
    <nav aria-label="Main navigation">
      {links.map(([icon, label, to]) => <NavLink to={to} end={to === home} key={to}
        className={({ isActive }) => isActive || (icon === "assignments" && pathname.startsWith("/faculty/assignment/")) ? "current" : ""}
        onClick={() => drawer.current.close()}>
        <Icon name={icon} />{label}
        {icon === "messages" && alerts.total > 0 && <span className="portal-count">{badge}</span>}
      </NavLink>)}
    </nav>
    <div className="portal-account">
      <span>{user.name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase()}</span>
      <div><strong>{user.name}</strong><small>{role}</small></div>
      <button aria-label="Log out" title="Log out" onClick={() => { logout(); navigate("/login", { replace: true }); }}>
        <Icon name="logout" size={18} />
      </button>
    </div>
  </div>;

  return <div className={"portal-root portal-" + role}>
    <aside>{nav}</aside>
    <div className="portal-top"><button aria-label="Open menu" onClick={() => drawer.current.showModal()}>
      <Icon name="menu" /></button>EduPortal
      {alerts.total > 0 && <NavLink className="portal-count" to={home + "/messages"} aria-label={alerts.total + " unread messages"}>
        <Icon name="messages" size={16} />{badge}
      </NavLink>}
    </div>
    <dialog aria-label="Navigation" ref={drawer} onClick={e => {
      if (e.target === drawer.current) drawer.current.close();
    }}>{nav}</dialog>
    <div className="portal-view" key={pathname}><Outlet context={alerts} /></div>
    {alerts.toast && <div className="message-toast" role="status">
      <NavLink to={home + "/messages?chat=" + alerts.toast.chatId} onClick={alerts.dismiss}>
        <strong>New message from {alerts.toast.name}</strong><span>Open conversation →</span>
      </NavLink>
      <button aria-label="Dismiss notification" onClick={alerts.dismiss}><Icon name="close" size={18} /></button>
    </div>}
  </div>;
}
PortalLayout.propTypes = { role: PropTypes.oneOf(["student", "faculty"]).isRequired };
