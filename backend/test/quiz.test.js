const test = require('node:test');
const assert = require('node:assert/strict');
const { grade, saveAttempt } = require('../routes/quizzes');
const { scanDocument, validateQuestions, selectMaterial } = require('../services/scanService');
const { EventEmitter } = require('node:events');
const handlers = require('../socket/socketHandlers');
const { modelOptions } = require('../config/groq');

const question = { question: 'Select B', options: ['A','B','C','D'], correctAnswer: 1 };
const quiz = { title: 'Quiz', status: 'active', questions: [question], teacherUid: 'teacher' };
const student = { uid: 'student', name: 'Sam' };

test('chat and scanning use the configured Groq models independently', t => {
  const { GROQ_TEXT_MODEL, GROQ_VISION_MODEL } = process.env;
  t.after(() => {
    for (const [key, value] of Object.entries({ GROQ_TEXT_MODEL, GROQ_VISION_MODEL })) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  delete process.env.GROQ_TEXT_MODEL;
  delete process.env.GROQ_VISION_MODEL;
  assert.equal(modelOptions().model, 'qwen/qwen3.8-27b');
  assert.deepEqual(modelOptions(true), modelOptions());
  process.env.GROQ_TEXT_MODEL = 'custom-text';
  process.env.GROQ_VISION_MODEL = 'custom-vision';
  assert.deepEqual(modelOptions(), { model: 'custom-text' });
  assert.deepEqual(modelOptions(true), { model: 'custom-vision' });
});

test('grade preserves skips, recognizes the final choice and rejects invalid options', () => {
  assert.deepEqual(grade([question, question], [null, 1]), { score: 10, totalPossible: 20, correctAnswers: [1,1] });
  assert.throws(() => grade([question], [4]), /Invalid answer/);
  assert.throws(() => grade([question], []), /Incomplete/);
});

function store(quiz) {
  const records = new Map([['quizzes/q', quiz], ['quizzes/q/participants/student', {}]]);
  return {
    records,
    collection: name => ({ doc: id => name + '/' + id }),
    runTransaction: work => work({
      get: id => ({ exists: records.has(id), data: () => records.get(id) }),
      set: (id, data) => records.set(id, data),
      update: (id, data) => records.set(id, { ...records.get(id), ...data }),
      create: (id, data) => { assert.ok(!records.has(id)); records.set(id, data); },
    }),
  };
}

test('a retried attempt always returns the single saved grade', async () => {
  const db = store(quiz);
  const request = { attemptId: 'a', answers: [1] };
  const saved = await saveAttempt(db, 'q', student, request);
  assert.equal(saved.score, 10);
  assert.deepEqual(await saveAttempt(db, 'q', student, { ...request, answers: [0] }), saved);
  await assert.rejects(saveAttempt(db, 'q', student, { ...request, attemptId: 'second' }), /Already submitted/);
  await assert.rejects(saveAttempt(db, 'q', { uid: 'other' }, request), /Join by code/);
  assert.equal(db.records.size, 4);
  const players = db.records.get('quizBoards/q').players;
  const { visibleEntries } = require('../routes/quizzes');
  assert.equal(visibleEntries(players, { role: 'teacher' })[0].name, 'Sam');
  assert.deepEqual(visibleEntries(players, { uid: 'other' })[0], { uid: 'peer:1', name: 'Student 1', score: 10, rank: 1 });
});

test('closed quizzes do not accept new attempts', async () => {
  const db = store({ ...quiz, status: 'closed' });
  await assert.rejects(saveAttempt(db, 'q', student, { attemptId: 'a', answers: [1] }), /not active/);
  assert.equal(db.records.size, 2);
});

test('scanner rejects corrupt, incomplete or wrong-sized AI responses', () => {
  for (const value of ['not JSON','[]','[{"question":"missing options"}]']) {
    assert.throws(() => validateQuestions(value, 1), { status: 422 });
  }
});

test('the PDF scanner extracts study material before calling the model', async () => {
  const file = require('node:path').join(__dirname, 'fixtures/shapes.pdf');
  const generated = [{ ...question, suggestedAnswer: 1 }];
  const client = { chat: { completions: { create: async ({ messages }) => {
    assert.match(messages[0].content, /A hexagon has six sides/);
    return { choices: [{ message: { content: JSON.stringify(generated) } }] };
  } } } };
  assert.deepEqual(await scanDocument(file, 'application/pdf', 1, client), { questions: generated, sampled: false });
});

test('long PDFs share the byte budget across pages without splitting Unicode', () => {
  const pages = Array.from({ length: 27 }, (_, i) => ({ text: 'Page ' + i + ': ' + 'अभ्यास '.repeat(200) }));
  const { text, sampled } = selectMaterial(pages, 5500);
  assert.equal(sampled, true);
  assert.ok(Buffer.byteLength(text) <= 5500);
  assert.equal(text.includes('\uFFFD'), false);
  for (let i = 0; i < pages.length; i++) assert.ok(text.includes('Page ' + i + ':'));
  const smaller = selectMaterial(pages, 1200);
  assert.ok(smaller.text.includes('Page 0:') && smaller.text.includes('Page 26:'));
  assert.ok(Buffer.byteLength(smaller.text) <= 1200);
  assert.throws(() => selectMaterial([{ text: '  ' }], 500), /No text/);
});

test('image input uses a multimodal message and validates its answer', async () => {
  const generated = [{ ...question, suggestedAnswer: 1 }];
  const client = { chat: { completions: { create: async ({ messages }) => {
    assert.match(messages[0].content[1].image_url.url, /^data:image\/png;base64,/);
    return { choices: [{ message: { content: JSON.stringify(generated) } }] };
  } } } };
  const file = require('node:path').join(__dirname, '../../frontend/src/assets/hero.png');
  assert.deepEqual(await scanDocument(file, 'image/png', 1, client), { questions: generated, sampled: false });
});

test('late teacher receives a board, scores update, and changing rooms removes old membership', async () => {
  const messages = [];
  const io = new EventEmitter();
  io.use = () => {};
  io.to = room => ({ emit: (event, payload) => messages.push({ room, event, payload }) });
  const snapshot = { exists: true, data: () => quiz };
  const db = { collection: () => ({ doc: () => ({ get: async () => snapshot, onSnapshot: () => () => {} }) }) };
  const rooms = handlers(io, undefined, () => db);
  function connect(role, uid = role) {
    const socket = Object.assign(new EventEmitter(), {
      data: { user: { uid, name: uid, role } }, connected: true, id: uid,
      join: room => socket.rooms.add(room), leave: room => socket.rooms.delete(room), rooms: new Set(),
    });
    socket.data.user.exp = Date.now() / 1000 + 600;
    socket.on('leaderboard-update', payload => messages.push({ room: 'quiz:' + payload.quizId, payload }));
    io.emit('connection', socket);
    return socket;
  }
  const join = (socket, quizId) => socket.listeners('join-quiz-room')[0]({ quizId });
  const learner = connect('student');
  await join(learner, 'math');
  rooms.recordScore('math', 'student', 10);
  const teacher = connect('teacher');
  await join(teacher, 'math');
  assert.ok(teacher.rooms.has(messages.at(-1).room));
  assert.equal(messages.at(-1).payload.entries[0].score, 10);
  const peer = connect('student', 'peer');
  await join(peer, 'math');
  assert.deepEqual(messages.at(-1).payload.entries[0], { uid: 'peer:1', name: 'Student 1', rank: 1, score: 10 });
  peer.emit('disconnect');
  await join(learner, 'history');
  assert.ok(!learner.rooms.has('quiz:math'));
  assert.deepEqual(messages.at(-2).payload.entries, []);
  assert.equal(messages.at(-1).payload.quizId, 'history');
});

test('a mismatched file type is rejected before sending material to the provider', async () => {
  const file = require('node:path').join(__dirname, '../../frontend/src/assets/hero.png');
  await assert.rejects(scanDocument(file, 'application/pdf', 1, {}), /do not match/);
});

const { advance } = require('../routes/quizzes');
for (const lockAnswers of [true, false]) for (const allowBack of [true, false]) {
  test(`quiz navigation: lock=${lockAnswers}, back=${allowBack}`, () => {
    const q = { questions: [{ ...question, delivery: { lockAnswers, allowBack } }, question] };
    const first = advance(q, undefined, { index: 0, choice: 1, remaining: 5000 });
    const change = () => advance(q, first, { index: 0, choice: 2 });
    if (lockAnswers) assert.throws(change, /locked/);
    else assert.equal(change().answers[0], 2);
    const next = advance(q, first, { index: 0, move: 1, remaining: 0 });
    const back = () => advance(q, next, { index: 1, move: -1 });
    if (!allowBack) assert.throws(back, /Reload/);
    else {
      assert.deepEqual(back().answers, [1, null]);
      assert.throws(() => advance(q, back(), { index: 0, choice: 2 }), /expired/);
    }
  });
}

test('grading uses recorded choices for configured quizzes', async () => {
  const db = store({ ...quiz, questions: [{ ...question, delivery: { lockAnswers: true } }] });
  const request = { attemptId: 'test', answers: [1] };
  await assert.rejects(saveAttempt(db, 'q', student, request), /Finish/);
  db.records.get('quizzes/q/participants/student').progress = { current: 0, answers: [0] };
  assert.equal((await saveAttempt(db, 'q', student, request)).score, 0);
});
