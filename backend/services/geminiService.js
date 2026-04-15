const groq = require('../config/groq');
const fs = require('fs');

const scanDocument = async (filePath, mimeType, questionCount) => {
  let textContent = '';

  if (mimeType === 'application/pdf') {
    const { PDFParse } = require('pdf-parse');

    const dataBuffer = fs.readFileSync(filePath);
    const parser = new PDFParse({ data: dataBuffer });
    const result = await parser.getText();
    await parser.destroy();
    textContent = result.text;

    if (!textContent || textContent.trim().length === 0) {
      throw new Error('PDF appears to be empty or contains only images/scans. Please use a text-based PDF.');
    }
  } else if (mimeType.startsWith('image/')) {
    // Groq (Llama 3 70B/8B) doesn't natively "scan" images like Gemini.
    // For now, we'll return an error or try to use a vision model if available.
    // However, Llama 3 is text-only. If the user uses Vision models 
    // (like mixtral-8x7b if supported or llama-3.2-vision), we could send the image.
    // Standard Groq models are text-only.
    throw new Error('Groq currently supports PDF text extraction only. Image scanning is not available with this model.');
  } else {
    textContent = fs.readFileSync(filePath, 'utf8');
  }

  const prompt = `You are an expert quiz creator. Analyze the following text carefully and generate exactly ${questionCount} multiple-choice quiz questions based on the content.

Text:
${textContent.substring(0, 10000)} // Limit text to avoid token limits

Return ONLY a valid JSON array with no markdown, no explanation, no code fences. The format must be exactly:
[
  {
    "question": "Question text here?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "suggestedAnswer": 0
  }
]

Where "suggestedAnswer" is the 0-based index (0=A, 1=B, 2=C, 3=D) of the correct answer.
Generate exactly ${questionCount} questions. Only return JSON.`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.3-70b-versatile', // Using the bigger model for better question generation
      temperature: 0.5,
    });

    const text = completion.choices[0]?.message?.content?.trim() || '';

    // Strip markdown fences if present
    const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

    const questions = JSON.parse(cleaned);
    return questions;
  } catch (err) {
    console.error('Groq Scan Error:', err.message);
    throw new Error('Groq failed to process the document. Ensure it contains readable text.');
  }
};

module.exports = { scanDocument };
