const socketHandlers = (io) => {
  // Track quiz rooms: { quizId: { [socketId]: { uid, name, score } } }
  const quizRooms = {};

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // User joins a quiz room
    socket.on('join-quiz-room', ({ quizId, uid, name }) => {
      socket.join(quizId);

      if (!quizRooms[quizId]) quizRooms[quizId] = {};
      quizRooms[quizId][socket.id] = { uid, name, score: 0 };

      // Broadcast updated leaderboard to everyone in room
      const leaderboard = buildLeaderboard(quizRooms[quizId]);
      io.to(quizId).emit('leaderboard-update', leaderboard);

      console.log(`${name} joined quiz room: ${quizId}`);
    });

    // Student submits quiz — update score in room
    socket.on('submit-score', ({ quizId, uid, name, score }) => {
      if (quizRooms[quizId]) {
        // Find by uid (socket may differ from join)
        const entry = Object.values(quizRooms[quizId]).find(e => e.uid === uid);
        if (entry) {
          entry.score = score;
          entry.name = name;
        } else {
          quizRooms[quizId][socket.id] = { uid, name, score };
        }

        // Broadcast updated leaderboard
        const leaderboard = buildLeaderboard(quizRooms[quizId]);
        io.to(quizId).emit('leaderboard-update', leaderboard);

        // Notify teacher room
        socket.to(`teacher-${quizId}`).emit('submission-received', { uid, name, score });
      }
    });

    // Teacher joins monitoring room
    socket.on('join-teacher-room', ({ quizId }) => {
      socket.join(`teacher-${quizId}`);
    });

    // Teacher activates quiz
    socket.on('activate-quiz', ({ quizId }) => {
      io.to(quizId).emit('quiz-activated', { quizId });
    });

    // Teacher closes quiz
    socket.on('close-quiz', ({ quizId }) => {
      io.to(quizId).emit('quiz-closed', { quizId });
    });

    // Teacher sends feedback notification to a specific student
    socket.on('send-feedback', ({ studentUid, quizId, quizTitle }) => {
      io.emit('feedback-received', { studentUid, quizId, quizTitle });
    });

    // New quiz published — notify all connected students
    socket.on('new-quiz-published', ({ quizTitle, quizCode, teacherName }) => {
      socket.broadcast.emit('new-quiz-notification', { quizTitle, quizCode, teacherName });
    });

    // Cleanup on disconnect
    socket.on('disconnect', () => {
      for (const quizId in quizRooms) {
        if (quizRooms[quizId][socket.id]) {
          delete quizRooms[quizId][socket.id];
          const leaderboard = buildLeaderboard(quizRooms[quizId]);
          io.to(quizId).emit('leaderboard-update', leaderboard);
        }
      }
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

const buildLeaderboard = (room) => {
  return Object.values(room)
    .sort((a, b) => b.score - a.score)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
};

module.exports = socketHandlers;
