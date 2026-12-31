const { database, identify } = require('../config/firebase');

module.exports = function socketHandlers(io, authenticate = identify, getDb = database) {
  const rooms = new Map();
  io.use(async (socket, next) => {
    try {
      socket.data.user = await authenticate(socket.handshake.auth.token);
      next();
    } catch {
      next(new Error('Unable to verify this account.'));
    }
  });

  function broadcast(quizId) {
    const room = rooms.get(quizId);
    if (!room) return;
    const entries = [...room.players.values()]
      .sort((a, b) => b.score - a.score)
      .map(({ uid, name, score }, index) => ({ uid, name, score, rank: index + 1 }));
    io.to('quiz:' + quizId).emit('leaderboard-update', { quizId, entries });
  }

  io.on('connection', socket => {
    const { uid, name, role } = socket.data.user;
    if (role === 'student') socket.join('students');
    let current, generation = 0;

    function leave() {
      generation++;
      const room = rooms.get(current);
      if (!room) return;
      const id = current;
      current = undefined;
      socket.leave('quiz:' + id);
      room.members.delete(socket.id);
      const player = room.players.get(uid);
      if (player) {
        player.sockets.delete(socket.id);
        if (!player.sockets.size) room.players.delete(uid);
      }
      if (!room.members.size) {
        room.unsubscribe();
        rooms.delete(id);
      } else broadcast(id);
    }

    socket.on('join-quiz-room', async ({ quizId } = {}) => {
      if (typeof quizId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(quizId)) return;
      leave();
      const ticket = generation;
      try {
        const ref = getDb().collection('quizzes').doc(quizId);
        const quiz = (await ref.get()).data();
        if (ticket !== generation || !socket.connected) return;
        if (!quiz || (role === 'teacher' && quiz.teacherUid !== uid)) return;
        if (role === 'student' && quiz.status !== 'active') {
          return socket.emit('quiz-closed', { quizId });
        }
        current = quizId;
        if (!rooms.has(quizId)) {
          const close = () => io.to('quiz:' + quizId).emit('quiz-closed', { quizId });
          const unsubscribe = ref.onSnapshot(s => {
            if (s.data()?.status !== 'active') close();
          }, close);
          rooms.set(quizId, { members: new Set(), players: new Map(), unsubscribe });
        }
        const room = rooms.get(quizId);
        socket.join('quiz:' + quizId);
        room.members.add(socket.id);
        if (role === 'student') {
          const player = room.players.get(uid) || { uid, name, score: 0, sockets: new Set() };
          player.sockets.add(socket.id);
          room.players.set(uid, player);
        }
        broadcast(quizId);
      } catch {
        socket.emit('room-error', { quizId });
      }
    });
    socket.on('leave-quiz-room', () => leave());
    socket.on('disconnect', leave);

    if (role === 'teacher') {
      socket.on('new-quiz-published', async ({ quizId }) => {
        try {
          const quiz = (await getDb().collection('quizzes').doc(quizId).get()).data();
          if (quiz?.teacherUid === uid && quiz.status === 'active') {
            io.to('students').emit('new-quiz-notification', { quizTitle: quiz.title, teacherName: name });
          }
        } catch { /* The quiz remains available by code. */ }
      });
    }
  });

  return {
    recordScore(quizId, uid, score) {
      const player = rooms.get(quizId)?.players.get(uid);
      if (!player) return;
      player.score = score;
      broadcast(quizId);
    },
  };
};
