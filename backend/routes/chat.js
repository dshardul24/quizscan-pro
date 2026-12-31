const express = require('express');
const getGroq = require('../config/groq');

const router = express.Router();

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// ── Simple rate limiter (max 5 requests per minute per IP) ──
const chatRateLimitMap = new Map();
const CHAT_RATE_LIMIT = 5;
const CHAT_RATE_WINDOW_MS = 60 * 1000;

const checkChatRateLimit = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();

  if (!chatRateLimitMap.has(ip)) {
    chatRateLimitMap.set(ip, []);
  }

  const timestamps = chatRateLimitMap.get(ip).filter(t => now - t < CHAT_RATE_WINDOW_MS);
  chatRateLimitMap.set(ip, timestamps);

  if (timestamps.length >= CHAT_RATE_LIMIT) {
    console.warn(`⚠️ Chat rate limit hit for ${ip}`);
    return res.status(429).json({
      error: `⏳ Rate limited: max ${CHAT_RATE_LIMIT} chat messages per minute.`,
      isQuota: true,
    });
  }

  timestamps.push(now);
  next();
};

router.post('/chat', checkChatRateLimit, async (req, res) => {
  const { message } = req.body;
  if (typeof message !== 'string' || !message.trim()) return res.status(400).json({ error: 'Message is required.' });



  try {
    const completion = await getGroq().chat.completions.create({
      messages: [
        {
          role: 'user',
          content: message,
        },
      ],
      model: process.env.GROQ_TEXT_MODEL || 'llama-3.3-70b-versatile',
    });

    const text = completion.choices[0]?.message?.content || '';
    console.log(`   ✅ Chat response received (${text.length} chars)`);
    return res.json({ reply: text });
  } catch (err) {
    console.error(`   ❌ Chat error:`, err.message);

    const is429 = err.message?.includes('429') || err.message?.includes('quota');

    if (is429) {
      return res.status(429).json({
        error: '⏳ Groq API rate limit reached. Please wait a moment before trying again.',
        isQuota: true,
      });
    }

    return res.status(err.status === 503 ? 503 : 502).json({ error: err.status === 503 ? err.message : 'Chat temporarily unavailable.' });
  }
});

module.exports = router;
