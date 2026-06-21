import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

type Message = {
  senderId: string;
  message: string;
  timestamp?: string;
};

function App() {
  const socketRef = useRef<Socket | null>(null);

  const [userId, setUserId] = useState("");
  const [myId, setMyId] = useState("");
  const [receiverId, setReceiverId] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isJoined, setIsJoined] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");

  // ✅ CREATE SOCKET ONCE
  useEffect(() => {
    // Use the correct URL for your server
    socketRef.current = io("http://localhost:5000", {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5
    });

    // Listen for incoming messages
    socketRef.current.on("receive-message", (data: Message) => {
      console.log("📩 Received message:", data);
      setMessages((prev) => [...prev, data]);
      setStatus(`📩 New message from ${data.senderId}`);
      // Clear status after 3 seconds
      setTimeout(() => setStatus(""), 3000);
    });

    // Listen for join confirmation
    socketRef.current.on("joined", (data) => {
      console.log("✅ Joined:", data);
      setStatus(`✅ ${data.message}`);
      setTimeout(() => setStatus(""), 3000);
    });

    // Listen for message sent confirmation
    socketRef.current.on("message-sent", (data) => {
      console.log("✅ Message sent:", data);
      setStatus(`✅ Message delivered to ${data.receiverId}`);
      setTimeout(() => setStatus(""), 3000);
    });

    // Listen for errors
    socketRef.current.on("error-message", (data) => {
      console.error("❌ Error:", data);
      setError(data.message);
      setTimeout(() => setError(null), 5000);
    });

    // Connection status
    socketRef.current.on("connect", () => {
      console.log("🔗 Connected to server");
      setStatus("✅ Connected to server");
      setTimeout(() => setStatus(""), 3000);
    });

    socketRef.current.on("disconnect", () => {
      console.log("🔌 Disconnected from server");
      setStatus("⚠️ Disconnected from server");
      setIsJoined(false);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  // JOIN ROOM
  const joinRoom = () => {
    if (!socketRef.current || !userId) {
      setError("Please enter your ID");
      return;
    }

    try {
      setMyId(userId);
      socketRef.current.emit("join-room", userId);
      setIsJoined(true);
      setError(null);
      console.log(`📡 Attempting to join room: ${userId}`);
    } catch (err) {
      setError("Failed to join room");
      console.error(err);
    }
  };

  // SEND MESSAGE
  const sendMessage = () => {
    if (!socketRef.current) {
      setError("Socket not connected");
      return;
    }
    
    if (!message.trim()) {
      setError("Please enter a message");
      return;
    }

    if (!receiverId.trim()) {
      setError("Please enter a receiver ID");
      return;
    }

    if (!myId) {
      setError("Please join a room first");
      return;
    }

    try {
      const messageData = {
        senderId: myId,
        receiverId: receiverId.trim(),
        message: message.trim()
      };

      console.log("📤 Sending message:", messageData);
      socketRef.current.emit("send-message", messageData);

      // Add to local messages
      setMessages((prev) => [
        ...prev,
        { 
          senderId: "You", 
          message: message.trim(),
          timestamp: new Date().toLocaleTimeString()
        },
      ]);

      setMessage("");
      setError(null);
    } catch (err) {
      setError("Failed to send message");
      console.error(err);
    }
  };

  return (
    <div style={{ 
      padding: "30px", 
      maxWidth: "500px", 
      margin: "40px auto",
      fontFamily: "Arial, sans-serif",
      backgroundColor: "#f5f5f5",
      borderRadius: "10px",
      boxShadow: "0 2px 10px rgba(0,0,0,0.1)"
    }}>
      <h2 style={{ 
        textAlign: "center", 
        color: "#333",
        marginBottom: "25px"
      }}>
        Socket Room Chat
      </h2>

      {/* Join Room Section */}
      <div style={{ 
        display: "flex", 
        gap: "10px", 
        marginBottom: "20px",
        alignItems: "center"
      }}>
        <input
          placeholder="Your ID"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          style={{
            flex: 1,
            padding: "10px 14px",
            border: "2px solid #ddd",
            borderRadius: "6px",
            fontSize: "14px",
            outline: "none"
          }}
          disabled={isJoined}
        />
        <button 
          onClick={joinRoom}
          style={{
            padding: "10px 24px",
            backgroundColor: isJoined ? "#28a745" : "#007bff",
            color: "white",
            border: "none",
            borderRadius: "6px",
            cursor: isJoined ? "default" : "pointer",
            fontSize: "14px",
            fontWeight: "bold",
            minWidth: "100px"
          }}
          disabled={isJoined}
        >
          {isJoined ? "Joined ✓" : "Join Room"}
        </button>
      </div>

      <hr style={{ 
        margin: "20px 0",
        border: "none",
        borderTop: "2px solid #ddd"
      }} />

      {/* Message Controls */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <input
          placeholder="Receiver ID"
          value={receiverId}
          onChange={(e) => setReceiverId(e.target.value)}
          style={{
            padding: "10px 14px",
            border: "2px solid #ddd",
            borderRadius: "6px",
            fontSize: "14px",
            outline: "none"
          }}
          disabled={!isJoined}
        />

        <div style={{ display: "flex", gap: "10px" }}>
          <input
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && sendMessage()}
            style={{
              flex: 1,
              padding: "10px 14px",
              border: "2px solid #ddd",
              borderRadius: "6px",
              fontSize: "14px",
              outline: "none"
            }}
            disabled={!isJoined}
          />
          <button 
            onClick={sendMessage}
            style={{
              padding: "10px 24px",
              backgroundColor: !isJoined ? "#6c757d" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "6px",
              cursor: !isJoined ? "not-allowed" : "pointer",
              fontSize: "14px",
              fontWeight: "bold",
              minWidth: "80px"
            }}
            disabled={!isJoined}
          >
            Send
          </button>
        </div>
      </div>

      <hr style={{ 
        margin: "20px 0",
        border: "none",
        borderTop: "2px solid #ddd"
      }} />

      {/* Messages Display */}
      <div style={{ 
        backgroundColor: "white", 
        padding: "15px",
        borderRadius: "6px",
        minHeight: "250px",
        maxHeight: "350px",
        overflowY: "auto",
        border: "2px solid #ddd"
      }}>
        {messages.length === 0 ? (
          <p style={{ 
            color: "#999", 
            textAlign: "center", 
            margin: "20px 0",
            fontSize: "14px"
          }}>
            No messages yet. Start chatting!
          </p>
        ) : (
          messages.map((msg, i) => (
            <div key={i} style={{ 
              padding: "8px 12px",
              marginBottom: "4px",
              backgroundColor: msg.senderId === "You" ? "#e3f2fd" : "#f3e5f5",
              borderRadius: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between"
            }}>
              <div>
                <span style={{ 
                  fontWeight: "bold",
                  color: msg.senderId === "You" ? "#1976d2" : "#7b1fa2",
                  minWidth: "60px"
                }}>
                  {msg.senderId}:
                </span>
                <span style={{ marginLeft: "8px" }}>
                  {msg.message}
                </span>
              </div>
              {msg.timestamp && (
                <span style={{ fontSize: "11px", color: "#999" }}>
                  {msg.timestamp}
                </span>
              )}
            </div>
          ))
        )}
      </div>

      {/* Status and Error Messages */}
      {status && (
        <div style={{ 
          marginTop: "10px",
          padding: "8px",
          backgroundColor: "#d4edda",
          borderRadius: "4px",
          textAlign: "center",
          fontSize: "13px",
          color: "#155724"
        }}>
          {status}
        </div>
      )}

      {error && (
        <div style={{ 
          marginTop: "10px",
          padding: "8px",
          backgroundColor: "#f8d7da",
          borderRadius: "4px",
          textAlign: "center",
          fontSize: "13px",
          color: "#721c24"
        }}>
          ❌ {error}
        </div>
      )}

      <div style={{ 
        marginTop: "10px",
        padding: "8px",
        backgroundColor: isJoined ? "#d4edda" : "#f8d7da",
        borderRadius: "4px",
        textAlign: "center",
        fontSize: "13px",
        color: isJoined ? "#155724" : "#721c24"
      }}>
        {isJoined ? `✅ Connected as: ${myId}` : "⚠️ Please join a room first"}
      </div>
    </div>
  );
}

export default App;