import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { connectSocket, disconnectSocket } from "./socket";
import { restorePush } from "./push";

export default function useMessageAlerts(userId) {
  const reading = useRef(null);
  const [counts, setCounts] = useState({});
  const [toast, setToast] = useState(null);
  const sequence = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++sequence.current;
    try {
      const { data } = await api.get("/messages/unread");
      if (request === sequence.current) setCounts(data);
    } catch {
      // Retry on focus or reconnect.
    }
  }, []);

  useEffect(() => {
    const socket = connectSocket();
    restorePush(userId).catch(() => {});
    const incoming = (message, acknowledge) => {
      const chatId = String(message.chat?._id || message.chat);
      const focused = document.visibilityState === "visible" && document.hasFocus();
      acknowledge?.(focused);
      if (String(message.from?._id || message.from) === userId) return;
      refresh();
      if (focused && reading.current !== chatId) {
        setToast({ chatId, name: message.from?.name || "Someone" });
      }
    };
    const onRead = ({ chatId }) => {
      setToast(prev => prev?.chatId === String(chatId) ? null : prev);
      refresh();
    };
    socket.on("new_message", incoming);
    socket.on("messages_read", onRead);
    socket.on("message_deleted", refresh);
    socket.on("chat_deleted", onRead);
    socket.on("connect", refresh);
    window.addEventListener("focus", refresh);
    refresh();
    return () => {
      socket.off("new_message", incoming);
      socket.off("messages_read", onRead);
      socket.off("message_deleted", refresh);
      socket.off("chat_deleted", onRead);
      socket.off("connect", refresh);
      window.removeEventListener("focus", refresh);
      disconnectSocket();
    };
  }, [refresh, userId]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  return { reading, counts, refresh, toast, dismiss: () => setToast(null),
    total: Object.values(counts).reduce((n, count) => n + count, 0) };
}
