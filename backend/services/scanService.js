const { getGroq, modelOptions } = require('../config/groq');
const fs = require('node:fs/promises');

function invalid(message) {
  return Object.assign(new Error(message), { status: 422, publicMessage: message });
}

function validateQuestions(text, count) {
  let list;
  try {
    list = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, ''));
  } catch { throw invalid('Could not read generated questions. Please retry.'); }
  const filled = value => typeof value === 'string' && value.trim();
  if (!Array.isArray(list) || list.length !== count || !list.every(q =>
    filled(q?.question) && Array.isArray(q.options) && q.options.length === 4 &&
    q.options.every(filled) && Number.isInteger(q.suggestedAnswer) &&
    q.suggestedAnswer >= 0 && q.suggestedAnswer < 4
  )) throw invalid('Generated questions were incomplete. Retry with fewer questions or a clearer document.');
  return list;
}

async function scanDocument(filePath, mimeType, count, client = getGroq()) {
  const buffer = await fs.readFile(filePath);
  const signature = buffer.subarray(0, 12).toString('hex');
  const formats = {
    'application/pdf': /^255044462d/,
    'image/jpeg': /^ffd8ff/,
    'image/png': /^89504e470d0a1a0a/,
    'image/webp': /^52494646.{8}57454250/,
  };
  if (!formats[mimeType]?.test(signature)) throw invalid('The file contents do not match its format.');
  const instruction = 'Create exactly ' + count + ' multiple choice questions covering the supplied study material. ' +
    'Return only a JSON array of objects with question (string), options (four strings) and suggestedAnswer (integer index 0-3).';
  let content;
  const isPdf = mimeType === 'application/pdf';
  if (isPdf) {
    const { PDFParse } = require('pdf-parse');
    // Use the package's embedded worker because serverless file tracing
    // cannot follow PDF.js's dynamically resolved worker path.
    const { getData } = require('pdf-parse/worker');
    PDFParse.setWorker(getData());
    const parser = new PDFParse({ data: buffer });
    let text;
    try {
      text = (await parser.getText({ pageJoiner: '' })).text.trim();
    } catch {
      throw invalid('Could not read the PDF. Use a text PDF without password protection.');
    } finally { await parser.destroy(); }
    if (!text) throw invalid('No text found. Upload a page as a PNG or JPEG instead.');
    if (text.length > 60000) throw invalid('This PDF exceeds 60,000 characters. Split it into sections to cover every page.');
    content = instruction + '\n\nStudy material:\n' + text;
  } else {
    if (buffer.length > 3 * 1024 * 1024) throw invalid('Images must be 3 MB or smaller.');
    content = [
      { type: 'text', text: instruction },
      { type: 'image_url', image_url: { url: 'data:' + mimeType + ';base64,' + buffer.toString('base64') } },
    ];
  }
  const response = await client.chat.completions.create({
    messages: [{ role: 'user', content }], ...modelOptions(!isPdf), temperature: 0.3,
  });
  return validateQuestions(response.choices[0]?.message?.content, count);
}
module.exports = { scanDocument, validateQuestions };
