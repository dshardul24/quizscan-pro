const express = require('express');
const { FieldValue } = require('firebase-admin/firestore');
const { database, requireRole } = require('../config/firebase');

const router = express.Router();
router.use(requireRole('student'));
const invalid = (status, message) => Object.assign(new Error(message), { status });
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id);

function activeQuiz(snapshot) {
  if (!snapshot.exists) throw invalid(404, 'Quiz not found.');
  const quiz = snapshot.data();
  if (quiz.status !== 'active') throw invalid(409, 'This quiz is not active.');
  if (!quiz.questions?.length) throw invalid(422, 'No questions in this quiz.');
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

router.get('/join/:code', async (req, res) => {
  const snap = await database().collection('quizzes').where('code', '==', req.params.code).get();
  const match = snap.docs.find(d => d.data().status === 'active');
  if (!match) throw invalid(404, 'No active quiz found for that code.');
  res.json({ id: match.id });
});

router.get('/:id', async (req, res) => {
  if (!validId(req.params.id)) throw invalid(400, 'Invalid quiz ID.');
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
    const previous = await tx.get(ref);
    if (previous.exists) {
      const saved = previous.data();
      if (saved.studentUid !== student.uid || saved.quizId !== quizId) throw invalid(409, 'Attempt unavailable.');
      return { score: saved.score, totalPossible: saved.totalPossible, answers: saved.answers, correctAnswers: saved.correctAnswers };
    }
    const quiz = activeQuiz(await tx.get(db.collection('quizzes').doc(quizId)));
    const result = grade(quiz.questions, answers);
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
  res.status(error.status || 500).json({ error: error.status ? error.message : 'Unable to load or save this quiz. Please retry.' });
});

module.exports = { router, grade, saveAttempt };
