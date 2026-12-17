// No request interception or caching. Message contents stay in the authenticated portal.
self.addEventListener("push", event => {
  const { chatId, role } = event.data.json();
  if (!/^[a-f0-9]{24}$/i.test(chatId) || !["student", "faculty"].includes(role)) return;
  event.waitUntil(self.registration.showNotification("EduPortal", {
    body: "You have a new message. Open the conversation to read it.",
    icon: "/favicon.png",
    tag: "chat-" + chatId,
    data: { chatId, role },
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const { role, chatId } = event.notification.data;
  if (!/^[a-f0-9]{24}$/i.test(chatId) || !["student", "faculty"].includes(role)) return;
  const url = new URL("/" + role + "/messages?chat=" + chatId, self.location.origin);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const inbox = windows.find(client => new URL(client.url).pathname === url.pathname);
    if (!inbox) return self.clients.openWindow(url.href);
    await inbox.focus();
    inbox.postMessage({ type: "open-chat", chatId });
  })());
});
