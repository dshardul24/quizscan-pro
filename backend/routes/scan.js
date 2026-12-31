const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { scanDocument } = require('../services/scanService');

const router = express.Router();

// ── Simple rate limiter (max 5 requests per minute per IP) ──
const rateLimitMap = new Map();
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 1000; // 1 minute

const checkRateLimit = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();

  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, []);
  }

  const timestamps = rateLimitMap.get(ip).filter(t => now - t < RATE_WINDOW_MS);
  rateLimitMap.set(ip, timestamps);

  if (timestamps.length >= RATE_LIMIT) {
    console.warn(`⚠️ Rate limit hit for ${ip} — ${timestamps.length} requests in last minute`);
    return res.status(429).json({
      error: `⏳ Rate limited: max ${RATE_LIMIT} Groq API calls per minute. Please wait.`,
      isQuota: true,
    });
  }

  timestamps.push(now);
  next();
};

const upload = multer({
  dest: path.join(__dirname, '../uploads/'),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF, JPEG, PNG, and WEBP files are supported.'));
  },
});

router.post('/scan', checkRateLimit, upload.single('document'), async (req, res) => {
  console.log('📄 API CALLED: /api/scan');
  console.log(`   File: ${req.file?.originalname}, Size: ${req.file?.size} bytes, Questions: ${req.body?.questionCount}`);

  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  const questionCount = Number(req.body?.questionCount ?? 10);
  const filePath = req.file.path;
  const mimeType = req.file.mimetype;

  try {
    if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 50) return res.status(400).json({ error: 'Choose between 1 and 50 questions.' });
    const questions = await scanDocument(filePath, mimeType, questionCount);
    console.log(`   ✅ Generated ${questions.length} questions successfully`);
    res.json({ questions });
  } catch (err) {
    console.error('   ❌ Groq scan error:', err.message);
    const status = [422, 429, 503].includes(err.status) ? err.status : 502;
    res.status(status).json({ error: [422, 503].includes(status) ? err.message : 'Generation failed. Please retry or choose a shorter document.' });
  } finally {
    fs.unlink(filePath, () => {});
  }
});

router.use((error, req, res, next) => {
  const large = error.code === 'LIMIT_FILE_SIZE';
  res.status(large ? 413 : 400).json({ error: large ? 'Maximum file size is 20 MB.' : 'Upload a PDF, JPEG, PNG or WebP file.' });
});

module.exports = router;
