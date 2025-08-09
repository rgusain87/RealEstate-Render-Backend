// import express from "express";
// import postRoute from "./routes/post.route.js";
// import authRoute from "./routes/auth.route.js";
// import cookieParser from "cookie-parser";
// import cors from "cors";
// import testRoute from "./routes/test.route.js"
// import chatRoute from "./routes/chat.route.js"
// import messageRoute from "./routes/message.route.js"
// import dotenv from "dotenv";
// import userRoute from "./routes/user.route.js"
// dotenv.config();
// const app = express();

// app.use(cors({ origin: "http://localhost:5173", credentials: true }));
// app.use(express.json())
// app.use(cookieParser());


// app.use("/api/posts", postRoute);
// app.use("/api/auth", authRoute);
// app.use("/api/test", testRoute)
// app.use("/api/users", userRoute)
// app.use("/api/chats", chatRoute)
// app.use("/api/messages", messageRoute)
// app.listen(8800, () => {
//     console.log("Running on port 8800");
// });
import express from "express";
import postRoute from "./routes/post.route.js";
import authRoute from "./routes/auth.route.js";
import cookieParser from "cookie-parser";
import cors from "cors";
import testRoute from "./routes/test.route.js";
import chatRoute from "./routes/chat.route.js";
import messageRoute from "./routes/message.route.js";
import dotenv from "dotenv";
import userRoute from "./routes/user.route.js";
import { Server } from "socket.io";
import http from "http";

dotenv.config();

const app = express();

// Middlewares
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use("/api/posts", postRoute);
app.use("/api/auth", authRoute);
app.use("/api/test", testRoute);
app.use("/api/users", userRoute);
app.use("/api/chats", chatRoute);
app.use("/api/messages", messageRoute);

// Create HTTP server
const server = http.createServer(app);

// SOCKET.IO
let onlineUser = [];

const addUser = (userId, socketId) => {
  if (!onlineUser.find((user) => user.userId === userId)) {
    onlineUser.push({ userId, socketId });
  }
};

const removeUser = (socketId) => {
  onlineUser = onlineUser.filter((user) => user.socketId !== socketId);
};

const getUser = (userId) => {
  return onlineUser.find((user) => user.userId === userId);
};

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  },
});

io.on("connection", (socket) => {
  socket.on("newUser", (userId) => {
    addUser(userId, socket.id);
  });

  socket.on("sendMessage", ({ receiverId, data }) => {
    const receiver = getUser(receiverId);
    if (receiver) {
      io.to(receiver.socketId).emit("getMessage", data);
    }
  });

  socket.on("disconnect", () => {
    removeUser(socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 8800;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
