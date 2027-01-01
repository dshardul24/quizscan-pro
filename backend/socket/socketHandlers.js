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
    for (const member of room.members.values()) {
      const viewer = member.data.user;
      const visible = viewer.role === 'teacher' ? entries : entries.map(entry =>
        entry.uid === viewer.uid ? entry : { ...entry, uid: 'peer:' + entry.rank, name: 'Student ' + entry.rank });
      member.emit('leaderboard-update', { quizId, entries: visible });
    }
  }

  io.on('connection', socket => {
    const { uid, name, role } = socket.data.user;
    const expires = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.user.exp * 1000 - Date.now()));
    expires.unref();
    socket.once('disconnect', () => clearTimeout(expires));
    if (role === 'teacher') {
      const revoke = () => socket.disconnect(true);
      const stop = getDb().collection('teacherApprovals').doc(uid).onSnapshot(snapshot => {
        if (snapshot.data()?.approved !== true) revoke();
      }, revoke);
      socket.once('disconnect', stop);
    }
    let joins = 0, since = Date.now();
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

    socket.on('join-quiz-room', async payload => {
      const quizId = payload?.quizId;
      if (Date.now() - since >= 60000) { since = Date.now(); joins = 0; }
      if (++joins > 20) return socket.disconnect(true);
      if (typeof quizId !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(quizId)) return;
      leave();
      const ticket = generation;
      try {
        if (role === 'student' && !(await getDb().collection('quizzes/' + quizId + '/participants').doc(uid).get()).exists) return;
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
          rooms.set(quizId, { members: new Map(), players: new Map(), unsubscribe });
        }
        const room = rooms.get(quizId);
        socket.join('quiz:' + quizId);
        room.members.set(socket.id, socket);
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
