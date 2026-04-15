require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const socketHandlers = require('./socket/socketHandlers');
const geminiRoutes = require('./routes/gemini');
const chatRoutes = require('./routes/chat');

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174', 
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
});

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Routes
app.use('/api', geminiRoutes);
app.use('/api', chatRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Socket.io
socketHandlers(io);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 QuizScan Pro backend running on http://localhost:${PORT}\n`);
});
