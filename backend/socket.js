const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const Chat = require("./models/Chat");
const User = require("./models/User");

let io;
const initSocket = server => {
  io = new Server(server, {
    cors: { origin: true, credentials: true },
    transports: ["polling", "websocket"],
  });

  io.use(async (socket, next) => {
    try {
      const token = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
      const user = await User.findOne({ _id: token.id, isActive: { $ne: false } }).select("name");
      if (!user) return next(new Error("Unauthorized"));
      socket.data = { userId: String(user._id), name: user.name, expires: token.exp };
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", socket => {
    const { userId, name, expires } = socket.data;
    socket.join(userId);
    const timer = setTimeout(() => socket.disconnect(true), expires * 1000 - Date.now());
    socket.on("disconnect", () => clearTimeout(timer));

    socket.on("join_chat", async chatId => {
      if (typeof chatId !== "string" || !/^[a-f\d]{24}$/i.test(chatId)) return;
      try {
        if (await Chat.exists({ _id: chatId, participants: userId })) socket.join("chat:" + chatId);
      } catch {
        console.warn("Could not verify chat membership");
      }
    });
    socket.on("leave_chat", chatId => socket.leave("chat:" + chatId));
    for (const event of ["typing", "stop_typing"]) {
      socket.on(event, payload => {
        const chatId = payload?.chatId;
        if (typeof chatId !== "string" || !socket.rooms.has("chat:" + chatId)) return;
        socket.to("chat:" + chatId).emit("user_" + event, { chatId, userName: name });
      });
    }
  });
  return io;
};

module.exports = { initSocket, getIO: () => io };
