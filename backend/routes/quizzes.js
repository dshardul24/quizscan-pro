const express = require('express');
const { FieldValue } = require('firebase-admin/firestore');
const { database, requireRole } = require('../config/firebase');

const { rateLimit } = require('express-rate-limit');
const router = express.Router();
router.use(requireRole('student'));
const invalid = (status, message) => Object.assign(new Error(message), { status, publicMessage: message });
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

function activeQuiz(snapshot) {
  if (!snapshot.exists) throw invalid(404, 'Quiz not found.');
  const quiz = snapshot.data();
  if (quiz.status !== 'active') throw invalid(409, 'This quiz is not active.');
  if (!quiz.questions?.length) throw invalid(422, 'No questions in this quiz.');
  const validText = value => typeof value === 'string' && value.length <= 10000;
  if (!Array.isArray(quiz.questions) || quiz.questions.length > 100 ||
      !quiz.questions.every(q => validText(q?.question) && Array.isArray(q.options) &&
        q.options.length === 4 && q.options.every(validText) &&
        Number.isInteger(q.correctAnswer) && q.correctAnswer >= 0 && q.correctAnswer < 4 &&
        (q.points == null || (Number.isInteger(q.points) && q.points > 0 && q.points <= 10000)) &&
        (q.timeSeconds == null || (Number.isInteger(q.timeSeconds) && q.timeSeconds > 0 && q.timeSeconds <= 3600)))) {
    throw invalid(422, 'This quiz contains invalid questions.');
  }
  return quiz;
}

function grade(questions, answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length) {
    throw invalid(400, 'Incomplete answer list.');
  }
  let score = 0, totalPossible = 0;
  const correctAnswers = questions.map((q, i) => {
    const choice = answers[i];
    if (choice !== null && (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length)) {
      throw invalid(400, 'Invalid answer.');
    }
    const points = q.points || 10;
    totalPossible += points;
    if (choice === q.correctAnswer) score += points;
    return q.correctAnswer;
  });
  return { score, totalPossible, correctAnswers };
}

const membership = (db, id, uid) => db.collection('quizzes/' + id + '/participants').doc(uid);
const joinLimit = rateLimit({ limit: 10, windowMs: 60000, keyGenerator: req => req.user.uid,
  message: { error: 'Too many join requests. Wait a minute.' } });

router.post('/join', joinLimit, async (req, res) => {
  const code = req.body?.code;
  if (typeof code !== 'string' || !/^[A-Z0-9]{6}$/.test(code)) throw invalid(400, 'Invalid quiz code.');
  const db = database();
  const snap = await db.collection('quizzes').where('code', '==', code).where('status', '==', 'active').limit(2).get();
  if (snap.size !== 1) throw invalid(404, 'No unique active quiz found for that code.');
  const match = snap.docs[0];
  const participant = membership(db, match.id, req.user.uid);
  await db.runTransaction(async tx => {
    const current = activeQuiz(await tx.get(match.ref));
    if (current.code !== code) throw invalid(409, 'Quiz changed.');
    const saved = await tx.get(participant);
    if (saved.data()?.attemptId) throw invalid(409, 'Already submitted. Check your results.');
    if (!saved.exists) tx.create(participant, { joinedAt: FieldValue.serverTimestamp() });
  });
  res.json({ id: match.id });
});

router.get('/:id', async (req, res) => {
  if (!validId(req.params.id)) throw invalid(400, 'Invalid quiz ID.');
  const participant = await membership(database(), req.params.id, req.user.uid).get();
  if (!participant.exists || participant.data().attemptId) throw invalid(403, 'Join an unfinished quiz by code.');
  const quiz = activeQuiz(await database().collection('quizzes').doc(req.params.id).get());
  res.json({
    title: quiz.title,
    questions: quiz.questions.map(({ question, options, timeSeconds }) => ({ question, options, timeSeconds })),
  });
});

async function saveAttempt(db, quizId, student, { attemptId, answers }) {
  if (!validId(quizId) || !validId(attemptId)) throw invalid(400, 'Invalid attempt.');
  const ref = db.collection('submissions').doc(attemptId);
  return db.runTransaction(async tx => {
    const participant = membership(db, quizId, student.uid);
    const joined = await tx.get(participant);
    if (!joined.exists) throw invalid(403, 'Join by code first.');
    if (joined.data().attemptId && joined.data().attemptId !== attemptId) throw invalid(409, 'Already submitted.');
    const previous = await tx.get(ref);
    if (previous.exists) {
      const saved = previous.data();
      if (saved.studentUid !== student.uid || saved.quizId !== quizId) throw invalid(409, 'Attempt unavailable.');
      return { score: saved.score, totalPossible: saved.totalPossible, answers: saved.answers, correctAnswers: saved.correctAnswers };
    }
    const quiz = activeQuiz(await tx.get(db.collection('quizzes').doc(quizId)));
    const result = grade(quiz.questions, answers);
    tx.update(participant, { attemptId });
    tx.create(ref, {
      quizId, quizTitle: quiz.title, studentUid: student.uid, studentName: student.name,
      answers, ...result, feedback: null, submittedAt: FieldValue.serverTimestamp(),
    });
    return { ...result, answers };
  });
}

router.post('/:id/submit', async (req, res) => {
  const result = await saveAttempt(database(), req.params.id, req.user, req.body || {});
  req.app.locals.rooms.recordScore(req.params.id, req.user.uid, result.score);
  res.json(result);
});

router.use((error, req, res, next) => {
  res.status(error.publicMessage ? error.status : 500).json({ error: error.publicMessage || 'Unable to load or save this quiz. Please retry.' });
});

module.exports = { router, grade, saveAttempt };
