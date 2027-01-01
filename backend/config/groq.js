const Groq = require('groq-sdk');

let client;
function getGroq() {
  if (!process.env.GROQ_API_KEY) {
    throw Object.assign(new Error('AI is not configured.'), { status: 503 });
  }
  client ||= new Groq({ apiKey: process.env.GROQ_API_KEY });
  return client;
}

function modelOptions(vision = false) {
  const override = vision ? process.env.GROQ_VISION_MODEL : process.env.GROQ_TEXT_MODEL;
  const model = override || 'qwen/qwen3.8-27b';
  return model === 'qwen/qwen3.8-27b' ? { model, reasoning_effort: 'none' } : { model };
}

module.exports = { getGroq, modelOptions };
