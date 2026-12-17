import { io } from "socket.io-client";

let socket;
export function connectSocket() {
  if (!socket) {
    const url = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/api(\/v1)?\/?$/, "");
    socket = io(url, {
      auth: done => done({ token: localStorage.getItem("token") }),
      transports: ["polling", "websocket"],
      withCredentials: true,
    });
  }
  return socket;
}

export const getSocket = () => socket;
export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
