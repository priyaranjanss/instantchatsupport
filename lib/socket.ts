// Socket.io server setup
// Bu dosya gerçek zamanlı mesajlaşma için kullanılacak
// Next.js API routes ile Socket.io entegrasyonu

export interface SocketMessage {
  conversationId: string;
  content: string;
  sender: "USER" | "BOT" | "AGENT";
  timestamp: Date;
}

export interface SocketUser {
  userId: string;
  socketId: string;
  role: "USER" | "AGENT";
}

// Socket.io server instance will be created in a separate server file
// For production, you would run this as a separate process

export const SOCKET_EVENTS = {
  MESSAGE_SENT: "message:sent",
  MESSAGE_RECEIVED: "message:received",
  AGENT_JOINED: "agent:joined",
  AGENT_LEFT: "agent:left",
  TYPING_START: "typing:start",
  TYPING_STOP: "typing:stop",
  CONVERSATION_ASSIGNED: "conversation:assigned",
};







