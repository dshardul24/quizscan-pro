const { cert, initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

function database() {
  if (!getApps().length) {
    const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    initializeApp(json ? { credential: cert(JSON.parse(json)) } : undefined);
  }
  return getFirestore();
}

async function identify(token) {
  const db = database();
  const { uid } = await getAuth().verifyIdToken(token);
  const profile = (await db.collection('users').doc(uid).get()).data();
  if (!['teacher', 'student'].includes(profile?.role)) throw new Error('Missing profile');
  return { uid, role: profile.role, name: profile.name };
}

function requireRole(role) {
  return async (req, res, next) => {
    try {
      req.user = await identify(req.get('Authorization')?.replace(/^Bearer /, ''));
    } catch {
      return res.status(401).json({ error: 'Could not verify your account. Sign in again or contact the administrator.' });
    }
    if (req.user.role !== role) return res.status(403).json({ error: 'Incorrect account type.' });
    next();
  };
}

module.exports = { database, identify, requireRole };
