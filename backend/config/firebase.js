const { cert, initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

function database() {
  if (!getApps().length) {
    const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    const projectId = 'quizsam-59941';
    const account = json && JSON.parse(json);
    if ((account && account.project_id !== projectId) ||
        (process.env.GOOGLE_CLOUD_PROJECT && process.env.GOOGLE_CLOUD_PROJECT !== projectId)) {
      throw new Error('Unexpected Firebase project');
    }
    initializeApp(account ? { projectId, credential: cert(account) } : { projectId });
  }
  return getFirestore();
}

async function identify(token) {
  if (typeof token !== 'string' || !token || token.length > 8192) throw new Error('Invalid token');
  const db = database();
  const { uid, exp } = await getAuth().verifyIdToken(token, true);
  const profile = (await db.collection('users').doc(uid).get()).data();
  if (!['teacher', 'student'].includes(profile?.role)) throw new Error('Missing profile');
  if (profile.role === 'teacher' && (await db.collection('teacherApprovals').doc(uid).get()).get('approved') !== true) {
    throw new Error('Approval required');
  }
  return { uid, exp, role: profile.role, name: profile.name };
}

function requireRole(role) {
  return async (req, res, next) => {
    try {
      req.user = await identify(req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]);
    } catch {
      return res.status(401).json({ error: 'Could not verify your account. Sign in again or contact the administrator.' });
    }
    if (req.user.role !== role) return res.status(403).json({ error: 'Incorrect account type.' });
    next();
  };
}

module.exports = { database, identify, requireRole };
