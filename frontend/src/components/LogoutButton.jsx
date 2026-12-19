import { useContext, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { AuthContext } from "../context/AuthContext";
import "../styles/LogoutButton.css";

export default function LogoutButton({ className, children }) {
  const dialog = useRef(null);
  const titleId = useId();
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();

  function confirmLogout() {
    dialog.current.close();
    logout();
    navigate("/login", { replace: true });
  }

  return <>
    <button type="button" className={className} aria-label="Log out" title="Log out"
      aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
      {children}
    </button>
    {createPortal(
      <dialog ref={dialog} className="logout-dialog" aria-labelledby={titleId}>
        <h2 id={titleId}>Are you sure you want to log out?</h2>
        <div>
          <button type="button" onClick={() => dialog.current.close()}>Cancel</button>
          <button type="button" className="logout-confirm" onClick={confirmLogout}>Log out</button>
        </div>
      </dialog>,
      document.body
    )}
  </>;
}

LogoutButton.propTypes = {
  className: PropTypes.string,
  children: PropTypes.node.isRequired,
};
