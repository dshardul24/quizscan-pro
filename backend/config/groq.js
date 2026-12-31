const Groq = require('groq-sdk');

let client;
module.exports = function getGroq() {
  if (!process.env.GROQ_API_KEY) {
    throw Object.assign(new Error('AI is not configured. Set GROQ_API_KEY on the server.'), { status: 503 });
  }
  client ||= new Groq({ apiKey: process.env.GROQ_API_KEY });
  return client;
};
