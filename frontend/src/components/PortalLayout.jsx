import { useContext, useRef } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { AuthContext } from "../context/AuthContext";
import Icon from "./PortalIcon";
import "../styles/PortalLayout.css";

export default function PortalLayout({ role }) {
  const { user, logout } = useContext(AuthContext);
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
      <Icon name="menu" /></button>EduPortal</div>
    <dialog aria-label="Navigation" ref={drawer} onClick={e => {
      if (e.target === drawer.current) drawer.current.close();
    }}>{nav}</dialog>
    <div className="portal-view" key={pathname}><Outlet /></div>
  </div>;
}
PortalLayout.propTypes = { role: PropTypes.oneOf(["student", "faculty"]).isRequired };
