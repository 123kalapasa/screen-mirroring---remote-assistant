import express from "express";
import http from "http";
import path from "path";
import { WebSocket, WebSocketServer } from "ws";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

// Set body parser limits for high-fidelity mirroring frame fallback transfers
app.use(express.json({ limit: "15mb" }));

// Lazy initializer for Gemini API client to prevent crashing on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is not defined. Please add it via the Secrets panel in AI Studio.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// REST Endpoints
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", time: new Date().toISOString() });
});

// Premium Gemini AI Screen Interpreter API
app.post("/api/gemini/analyze-screen", async (req, res) => {
  try {
    const { base64Frame, prompt, language } = req.body;
    if (!base64Frame) {
      return res.status(400).json({ error: "Missing screen frame data." });
    }

    const ai = getGeminiClient();

    // Clean base64 string
    const base64Data = base64Frame.replace(/^data:image\/\w+;base64,/, "");

    const imagePart = {
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Data,
      },
    };

    const systemPrompt = `You are the Premium Mirror Screen Intelligence Assistant. The user is mirroring a remote mobile device screen. 
Analyze the screen frame provided and fulfill their command. 
If they want to:
1. "OCR / Extract content": Return a beautifully formatted transcript of all text present, identifying main headings and buttons.
2. "Explain / Troubleshoot": Analyze the app shown on screen. Describe what screen the user is on, what operations are visible, and what any issues or notifications are.
3. "Suggest interaction coordinates": Return exact suggested click/interaction locations. Calculate responsive percentage coordinates (X: 0-100, Y: 0-100) mapped from the visual screen elements. Make sure to provide them in JSON-like block or text format inside your markdown response so the client can simulate clicks.
Answer clearly, concisely, and gracefully. Focus on premium remote control guidance. Use language code: ${language || "en"}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        imagePart,
        { text: prompt || "Analyze this screen frame, extract key details, and list visible interactions." }
      ],
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.2,
      },
    });

    res.json({
      success: true,
      analysis: response.text,
    });
  } catch (error: any) {
    console.error("Gemini Screen Analysis Error:", error);
    res.status(500).json({
      success: false,
      error: error.message || "An unexpected error occurred during Gemini screen analysis.",
    });
  }
});

// Configure base HTTP server
const server = http.createServer(app);

// Configure WebSocket Server for Live Signaling & Telemetry
const wss = new WebSocketServer({ noServer: true });

interface ConnectedClient {
  ws: WebSocket;
  id: string;
  roomCode: string;
  role: 'sender' | 'receiver' | 'spectator';
  deviceInfo?: any;
}

// Active room pairings
const activeRooms = new Map<string, {
  sender?: { id: string; ws: WebSocket; deviceInfo?: any };
  receivers: Map<string, { id: string; ws: WebSocket }>;
  state: {
    lastStats?: any;
  }
}>();

// Socket server route upgrade
server.on("upgrade", (request, socket, head) => {
  const pathname = request.url;
  if (pathname === "/api/ws" || pathname === "/api/ws/") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

wss.on("connection", (ws: WebSocket) => {
  let clientSession: ConnectedClient | null = null;
  console.log("New WebSocket connection established.");

  ws.on("message", (rawMessage: string) => {
    try {
      const data = JSON.parse(rawMessage);
      const { type, roomCode, role, payload, clientId } = data;

      // Ensure room state exists if code is provided
      if (roomCode && !activeRooms.has(roomCode) && type === 'join-room') {
        activeRooms.set(roomCode, {
          receivers: new Map(),
          state: {}
        });
      }

      if (type === 'join-room') {
        const id = clientId || Math.random().toString(36).substr(2, 9);
        clientSession = { ws, id, roomCode, role, deviceInfo: payload?.deviceInfo };

        const room = activeRooms.get(roomCode)!;

        if (role === 'sender') {
          // If a sender already exists, notify and disconnect them or overwrite
          if (room.sender && room.sender.id !== id) {
            room.sender.ws.send(JSON.stringify({ type: 'error', payload: { message: 'Overwritten by another device connection.' } }));
          }
          room.sender = { id, ws, deviceInfo: payload?.deviceInfo };
          console.log(`Sender joined room: ${roomCode}`);
        } else {
          room.receivers.set(id, { id, ws });
          console.log(`Receiver joined room: ${roomCode}`);
        }

        // Notify client that connection is successful
        ws.send(JSON.stringify({
          type: 'room-joined',
          payload: {
            clientId: id,
            hasSender: !!room.sender,
            receiverCount: room.receivers.size,
            senderInfo: room.sender?.deviceInfo
          }
        }));

        // Broadcast to existing room users
        if (role === 'sender') {
          room.receivers.forEach((rec) => {
            rec.ws.send(JSON.stringify({
              type: 'sender-connected',
              payload: { senderInfo: payload?.deviceInfo, senderId: id }
            }));
          });
        } else {
          if (room.sender) {
            room.sender.ws.send(JSON.stringify({
              type: 'receiver-connected',
              payload: { receiverId: id }
            }));
          }
        }
        return;
      }

      // Check if client has joined a room
      if (!clientSession) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Must join a room first.' } }));
        return;
      }

      const room = activeRooms.get(clientSession.roomCode);
      if (!room) return;

      // Broadcast signaling descriptors and controls
      switch (type) {
        // Fallback or explicit frame mirroring transfer
        case 'mirror-frame':
          // Broadcast full frame base64 output to receivers
          room.receivers.forEach((rec) => {
            if (rec.id !== clientSession?.id) {
              rec.ws.send(JSON.stringify({
                type: 'stream-frame',
                payload: {
                  frame: payload.frame,
                  timestamp: payload.timestamp,
                  stats: payload.stats
                }
              }));
            }
          });
          break;

        // RTC WebRTC Peer Connection SDP Offer
        case 'webrtc-offer':
          room.receivers.forEach((rec) => {
            if (rec.id !== clientSession?.id) {
              rec.ws.send(rawMessage);
            }
          });
          break;

        // RTC WebRTC Answer
        case 'webrtc-answer':
          if (room.sender && room.sender.id !== clientSession.id) {
            room.sender.ws.send(rawMessage);
          }
          break;

        // RTC WebRTC ICE Candidates
        case 'webrtc-candidate':
          room.receivers.forEach((rec) => {
            if (rec.id !== clientSession?.id) {
              rec.ws.send(rawMessage);
            }
          });
          if (room.sender && room.sender.id !== clientSession.id) {
            room.sender.ws.send(rawMessage);
          }
          break;

        // User touch screen gestures or macros directed from receivers back to the device (sender)
        case 'control-gesture':
          if (room.sender) {
            room.sender.ws.send(JSON.stringify({
              type: 'remote-control',
              payload: payload
            }));
          }
          break;

        // Audio Transmission channel
        case 'audio-cast':
          room.receivers.forEach((rec) => {
            if (rec.id !== clientSession?.id) {
              rec.ws.send(JSON.stringify({
                type: 'remote-audio',
                payload: payload
              }));
            }
          });
          break;

        // Broadcast stats across the room
        case 'telemetry-ping':
          room.state.lastStats = payload;
          room.receivers.forEach((rec) => {
            if (rec.id !== clientSession?.id) {
              rec.ws.send(JSON.stringify({
                type: 'stats-update',
                payload: payload
              }));
            }
          });
          break;

        default:
          console.warn(`Unknown websocket packet type: ${type}`);
      }
    } catch (err: any) {
      console.error("WebSocket Message Handling Error:", err);
    }
  });

  ws.on("close", () => {
    if (clientSession) {
      const { roomCode, role, id } = clientSession;
      const room = activeRooms.get(roomCode);
      if (room) {
        if (role === 'sender') {
          room.sender = undefined;
          // Notify receivers sender left
          room.receivers.forEach((rec) => {
            rec.ws.send(JSON.stringify({ type: 'sender-disconnected' }));
          });
          console.log(`Sender disconnected from room ${roomCode}`);
        } else {
          room.receivers.delete(id);
          // Notify sender receiver left
          if (room.sender) {
            room.sender.ws.send(JSON.stringify({ type: 'receiver-disconnected', payload: { receiverId: id } }));
          }
          console.log(`Receiver ${id} disconnected from room ${roomCode}`);
        }

        // Clean up empty room
        if (!room.sender && room.receivers.size === 0) {
          activeRooms.delete(roomCode);
          console.log(`Cleaned up empty pairing room ${roomCode}`);
        }
      }
    }
  });
});

// Production client static assets or Vite development server integrations
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Premium Screen Mirroring server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
