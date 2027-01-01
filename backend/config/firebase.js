const { cert, initializeApp, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const { Firestore } = require('@google-cloud/firestore');
const { federation, projectId } = require('./federation');

let hostedDb;

function database() {
  if (process.env.VERCEL === '1') {
    if (!hostedDb) {
      const { auth, credential } = federation(process.env.VERCEL_ENV);
      // Admin Firestore only accepts certificates or ADC. Use the Cloud
      // Firestore client so both services share the federated Google client.
      const db = new Firestore({ projectId, auth });
      initializeApp({ projectId, credential });
      hostedDb = db;
    }
    return hostedDb;
  }
  if (!getApps().length) {
    const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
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
  return { uid, exp, role: profile.role, name: profile.name };
}

function requireRole(role) {
  return async (req, res, next) => {
    try {
      req.user = await identify(req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]);
    } catch {
      return res.status(401).json({ error: 'Could not verify your account. Sign in again or contact the administrator.' });
    }
    if (role && req.user.role !== role) return res.status(403).json({ error: 'Incorrect account type.' });
    next();
  };
}

// Coalesce concurrent probes and avoid turning a public health check into
// a database read on every request. Never read a student's profile.
let probe, refreshAfter = 0;
function checkFirebase() {
  if (!probe || Date.now() >= refreshAfter) {
    refreshAfter = Infinity;
    probe = Promise.resolve().then(async () => {
      const id = 'health-' + require('node:crypto').randomUUID();
      await database().collection('_health').doc(id).get();
      try {
        await getAuth().getUser(id);
      } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
      }
      refreshAfter = Date.now() + 300000;
      return true;
    }).catch(error => {
      refreshAfter = Date.now() + 30000;
      // SDK errors may embed request headers. Log only a short status code.
      const code = String(error.code || error.response?.status || 'unknown');
      console.warn('Firebase readiness failed', /^[a-z0-9_/-]{1,48}$/i.test(code) ? code : 'unknown');
      return false;
    });
  }
  return probe;
}

module.exports = { database, identify, requireRole, checkFirebase };
