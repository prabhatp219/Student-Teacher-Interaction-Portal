import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { api } from "../utils/api";
import { canPush, enablePush, pushOwner, stopPush } from "../utils/push";
import Icon from "./PortalIcon";

export default function PushToggle() {
  const { user } = useContext(AuthContext);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!canPush()) return;
    const controller = new AbortController();
    const check = async () => {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const sub = await registration?.pushManager.getSubscription();
      setEnabled(Boolean(sub && pushOwner() === user._id && Notification.permission === "granted"));
    };
    const sync = () => check().catch(() => setEnabled(false));
    sync();
    window.addEventListener("focus", sync);
    api.get("/messages/push", { signal: controller.signal }).then(({ data }) => {
      setKey(data.publicKey);
      if (!data.publicKey) setNotice("The server hasn’t configured push notifications.");
    }).catch(() => {
      if (!controller.signal.aborted) setNotice("Couldn’t load push settings. Refresh to retry.");
    });
    return () => {
      controller.abort();
      window.removeEventListener("focus", sync);
    };
  }, [user._id]);

  async function toggle() {
    setBusy(true);
    try {
      if (enabled) await stopPush();
      else await enablePush(user._id, key);
      setEnabled(!enabled);
      setNotice(enabled ? "Browser alerts are off." : "Alerts are on for this browser, even with the tab closed.");
    } catch (err) {
      setNotice(err.response?.data?.msg || (err.name === "Error" ? err.message : "Check notification permissions and try again."));
    } finally {
      setBusy(false);
    }
  }

  if (!canPush()) return <small className="push-hint">Push alerts need a supported browser and HTTPS or localhost.</small>;
  return <div className="push-settings">
    <button type="button" aria-pressed={enabled} onClick={toggle} disabled={busy || (!enabled && !key)}>
      <Icon name="bell" size={16} />{busy ? "Updating…" : enabled ? "Turn off browser alerts" : "Enable browser alerts"}
    </button>
    {notice && <small role="status">{notice}</small>}
  </div>;
}
