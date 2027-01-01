const express = require('express');
const { getGroq, modelOptions } = require('../config/groq');

const router = express.Router();

const checkRateLimit = require('express-rate-limit').rateLimit({
  windowMs: 60000, limit: 5, keyGenerator: req => req.user.uid,
  message: { error: 'Please wait a minute before trying again.', isQuota: true },
});

router.post('/chat', checkRateLimit, async (req, res) => {
  const { message } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 8000) return res.status(400).json({ error: 'Message is required.' });
  try {
    const completion = await getGroq().chat.completions.create({
      messages: [{ role: 'user', content: message }],
      ...modelOptions(),
    });

    const text = completion.choices[0]?.message?.content || '';
    return res.json({ reply: text });
  } catch (err) {
    if (err.status === 429) {
      return res.status(429).json({
        error: '⏳ Groq API rate limit reached. Please wait a moment before trying again.',
        isQuota: true,
      });
    }

    return res.status(err.status === 503 ? 503 : 502).json({ error: 'Chat temporarily unavailable.' });
  }
});

module.exports = router;
