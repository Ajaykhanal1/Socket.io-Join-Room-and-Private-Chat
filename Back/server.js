const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Your React app URL
    methods: ["GET", "POST"]
  }
});

// Store connected users
const users = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // 1. JOIN ROOM (userId = room name)
  socket.on("join-room", (userId) => {
    socket.join(userId);
    users.set(userId, socket.id);
    console.log(`User ${userId} joined room`);
    console.log("Active users:", Array.from(users.keys()));
    
    // Send confirmation back
    socket.emit("joined", { userId, message: "Successfully joined room" });
  });

  // 2. SEND MESSAGE TO SPECIFIC USER ROOM
  socket.on("send-message", (data) => {
    const { senderId, receiverId, message } = data;

    console.log(`📨 ${senderId} -> ${receiverId}: ${message}`);

    // Check if receiver exists
    if (users.has(receiverId)) {
      // Send to receiver's room
      io.to(receiverId).emit("receive-message", {
        senderId,
        message,
        timestamp: new Date().toLocaleTimeString()
      });
      
      // Also send back to sender for confirmation (optional)
      socket.emit("message-sent", {
        senderId,
        receiverId,
        message,
        status: "delivered"
      });
    } else {
      // User not found
      socket.emit("error-message", {
        message: `User "${receiverId}" is not online`
      });
    }
  });

  socket.on("disconnect", () => {
    // Remove user from map
    for (const [userId, socketId] of users.entries()) {
      if (socketId === socket.id) {
        users.delete(userId);
        console.log(`User ${userId} disconnected`);
        break;
      }
    }
    console.log("Active users:", Array.from(users.keys()));
  });
});

server.listen(5000, () => {
  console.log("🚀 Server running on http://localhost:5000");
});