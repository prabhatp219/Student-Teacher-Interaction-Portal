import { api } from "./api";

const key = "portalPushOwner";
export const pushOwner = () => localStorage.getItem(key);
export const canPush = () => window.isSecureContext && "serviceWorker" in navigator &&
  "Notification" in window && "PushManager" in window;

export async function clearNotifications(chatId) {
  if (!canPush()) return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration?.getNotifications) return;
  const notifications = await registration.getNotifications(chatId ? { tag: "chat-" + chatId } : {});
  notifications.forEach(n => n.close());
}

export async function stopPush() {
  const token = localStorage.getItem("token");
  localStorage.removeItem(key);
  if (!canPush()) return;
  const registration = await navigator.serviceWorker.getRegistration("/");
  if (!registration) return;
  const sub = await registration.pushManager.getSubscription();
  await clearNotifications().catch(() => {});
  if (!sub) return;
  const [local, server] = await Promise.allSettled([
    sub.unsubscribe(),
    api.delete("/messages/push", { headers: token ? { Authorization: "Bearer " + token } : {}, data: { endpoint: sub.endpoint }, timeout: 6000 }),
  ]);
  if (local.status === "rejected" && server.status === "rejected") {
    throw new Error("Could not disable alerts. Block notifications in browser settings.");
  }
}

export async function enablePush(userId, publicKey) {
  const token = localStorage.getItem("token");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Allow notifications in this site’s browser settings.");
  if (pushOwner() && pushOwner() !== userId) await stopPush();
  await navigator.serviceWorker.register("/message-worker.js", { scope: "/" });
  const registration = await navigator.serviceWorker.ready;
  const applicationServerKey = Uint8Array.from(
    atob(publicKey.replaceAll("-", "+").replaceAll("_", "/")), ch => ch.charCodeAt(0)
  );
  let subscription = await registration.pushManager.getSubscription();
  if (subscription && String(new Uint8Array(subscription.options.applicationServerKey)) !== String(applicationServerKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ||= await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  try {
    if (token !== localStorage.getItem("token")) throw new Error("Please sign in again.");
    await api.put("/messages/push", subscription.toJSON(), { timeout: 10000 });
    if (token !== localStorage.getItem("token")) throw new Error("Please sign in again.");
    localStorage.setItem(key, userId);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
}

export async function restorePush(userId) {
  if (!canPush() || !pushOwner()) return;
  if (pushOwner() !== userId || Notification.permission !== "granted") return stopPush();
  const registration = await navigator.serviceWorker.getRegistration("/");
  const sub = await registration?.pushManager.getSubscription();
  if (!sub) localStorage.removeItem(key);
  else if (pushOwner() === userId) await api.put("/messages/push", sub.toJSON());
}
