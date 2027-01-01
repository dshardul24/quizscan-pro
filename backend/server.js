require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const socketHandlers = require('./socket/socketHandlers');
const scanRoutes = require('./routes/scan');
const chatRoutes = require('./routes/chat');

const app = express();
const server = http.createServer(app);

const production = process.env.NODE_ENV === 'production';
const hosted = process.env.VERCEL === '1';
const origin = process.env.CLIENT_URL || (hosted && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL);
if (production && (!origin?.startsWith('https://') || new URL(origin).origin !== origin)) {
  throw new Error('Set CLIENT_URL to the exact HTTPS frontend origin.');
}
const allowedOrigins = production ? [origin, ...(hosted ? [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean).map(host => 'https://' + host) : [])] : [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174', 
].filter(Boolean);

const io = !hosted && new Server(server, {
  maxHttpBufferSize: 16384,
  allowRequest: (req, done) => done(null, allowedOrigins.includes(req.headers.origin) || (!production && !req.headers.origin)),
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
});

// Ensure uploads directory exists
const uploadsDir = path.join(require('node:os').tmpdir(), 'quizscan-uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, {recursive:true, mode:0o700});

if (hosted) app.set('trust proxy', 1);
app.use(require('helmet')());
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.headers.origin && !allowedOrigins.includes(req.headers.origin)) return res.sendStatus(403);
  next();
});
app.use(cors({ origin: allowedOrigins }));
app.use('/api', require('express-rate-limit').rateLimit({
  windowMs: 60000, limit: 300, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a minute.' },
}));
app.use(express.json({ limit: '32kb' }));

// Routes
app.use('/api/quizzes', require('./routes/quizzes').router);
app.use('/api', require('./config/firebase').requireRole('teacher'));
app.use('/api', scanRoutes);
app.use('/api', chatRoutes);

app.get('/health', async (req, res) => {
  if (hosted && process.env.VERCEL_ENV === 'production') {
    const ready = await require('./config/firebase').checkFirebase();
    return res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable', firebase: ready });
  }
  res.json({ status: 'ok' });
});

app.use((err, req, res, next) => {
  const status = [400, 413, 415].includes(err.status) ? err.status : 500;
  res.status(status).json({ error: status === 500 ? 'Service unavailable.' : 'Invalid request body.' });
});
server.requestTimeout = 90000;
server.headersTimeout = 15000;

// Socket.io
if (io) app.locals.rooms = socketHandlers(io);

module.exports = server;
module.exports.app = app;
const PORT = process.env.PORT || 5000;
if (require.main === module) server.listen(PORT, () => {
  console.log(`\n🚀 QuizScan Pro backend running on http://localhost:${PORT}\n`);
});
