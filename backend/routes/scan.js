const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { scanDocument } = require('../services/scanService');

const router = express.Router();

const checkRateLimit = require('express-rate-limit').rateLimit({
  windowMs: 60000, limit: 5, keyGenerator: req => req.user.uid,
  message: { error: 'Please wait a minute before trying again.', isQuota: true },
});

const upload = multer({
  dest: path.join(require('node:os').tmpdir(), 'quizscan-uploads'),
  limits: { fields: 1, files: 1, parts: 3, fieldSize: 32, fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PDF, JPEG, PNG, and WEBP files are supported.'));
  },
});

router.post('/scan', checkRateLimit, upload.single('document'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

  const questionCount = Number(req.body?.questionCount ?? 10);
  const filePath = req.file.path;
  const mimeType = req.file.mimetype;

  try {
    if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 50) return res.status(400).json({ error: 'Choose between 1 and 50 questions.' });
    const questions = await scanDocument(filePath, mimeType, questionCount);
    res.json({ questions });
  } catch (err) {
    const status = [422, 429, 503].includes(err.status) ? err.status : 502;
    res.status(status).json({ error: err.publicMessage || 'Generation failed. Please retry or choose a shorter document.' });
  } finally {
    fs.unlink(filePath, () => {});
  }
});

router.use((error, req, res, next) => {
  const large = error.code === 'LIMIT_FILE_SIZE';
  res.status(large ? 413 : 400).json({ error: large ? 'Maximum file size is 4 MB.' : 'Upload a PDF, JPEG, PNG or WebP file.' });
});

module.exports = router;
