import { useEffect, useRef } from "react";
import PropTypes from "prop-types";
import Icon from "./PortalIcon";

export default function AdminDialog({ title, children, onDismiss, busy }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="manage-dialog" aria-labelledby="dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onDismiss(); }}>
    <div className="manage-title">
      <h2 id="dialog-title">{title}</h2>
      <button type="button" aria-label="Close" disabled={busy} onClick={onDismiss}><Icon name="close" /></button>
    </div>
    {children}
  </dialog>;
}
AdminDialog.propTypes = {
  title: PropTypes.string.isRequired, children: PropTypes.node, onDismiss: PropTypes.func.isRequired, busy: PropTypes.bool,
};
