import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

const MAX_ROUNDS_JSON = 800000;
const MAX_REPORT_JSON = 100000;

function clip(value, maxLen) {
  const str = typeof value === 'string' ? value : value == null ? '' : String(value);
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function sanitizeId(rawId) {
  const cleaned = String(rawId || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 120);
  return cleaned || `loop-${Date.now()}`;
}

function toFiniteNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function serializeSessionForCloud(uid, session) {
  const id = sanitizeId(session?.id);
  const rounds = Array.isArray(session?.rounds) ? session.rounds : [];
  const completedCount = rounds.filter((r) => Boolean(r?.evaluation)).length;
  const hasReport = Boolean(session?.finalReport);
  const nowIso = new Date().toISOString();

  const roundsJson = JSON.stringify(rounds);
  if (roundsJson.length > MAX_ROUNDS_JSON) {
    throw new Error('This interview session is too large to sync.');
  }

  const finalReportJson = hasReport ? JSON.stringify(session.finalReport) : '';
  if (finalReportJson.length > MAX_REPORT_JSON) {
    throw new Error('The final scorecard is too large to sync.');
  }

  const overallScore = hasReport
    ? Math.max(0, Math.min(100, toFiniteNumber(session.finalReport.overallScore, 0)))
    : 0;

  return {
    id,
    ownerId: clip(uid, 128),
    roleId: clip(session?.roleId || 'sde2', 40),
    roleLabel: clip(session?.roleLabel || 'SDE-2', 80),
    yoe: Math.max(0, Math.min(50, toFiniteNumber(session?.yoe, 0))),
    domainId: clip(session?.domainId || 'backend', 40),
    domainLabel: clip(session?.domainLabel || 'Backend', 80),
    companyTrackId: clip(session?.companyTrackId || '', 40),
    companyTrackLabel: clip(session?.companyTrackLabel || '', 120),
    companyName: clip(session?.companyName || '', 100),
    status: hasReport ? 'completed' : 'in_progress',
    overallScore,
    verdict: clip(hasReport ? session.finalReport.verdict || '' : '', 40),
    roundCount: Math.max(0, Math.min(20, rounds.length)),
    completedCount: Math.max(0, Math.min(20, completedCount)),
    roundsJson,
    finalReportJson,
    createdAt: clip(session?.createdAt || nowIso, 40),
    updatedAt: clip(session?.updatedAt || nowIso, 40),
  };
}

export function deserializeSessionFromCloud(data) {
  if (!data || typeof data !== 'object') return null;
  let rounds = [];
  let finalReport = null;

  try {
    const parsedRounds = JSON.parse(data.roundsJson || '[]');
    if (Array.isArray(parsedRounds)) rounds = parsedRounds;
  } catch {
    rounds = [];
  }

  if (data.finalReportJson) {
    try {
      const parsedReport = JSON.parse(data.finalReportJson);
      if (parsedReport && typeof parsedReport === 'object') {
        finalReport = parsedReport;
      }
    } catch {
      finalReport = null;
    }
  }

  return {
    id: data.id,
    ownerId: data.ownerId,
    roleId: data.roleId,
    roleLabel: data.roleLabel,
    yoe: toFiniteNumber(data.yoe, 0),
    domainId: data.domainId,
    domainLabel: data.domainLabel,
    companyTrackId: data.companyTrackId || '',
    companyTrackLabel: data.companyTrackLabel || '',
    companyName: data.companyName || '',
    status: data.status === 'completed' ? 'completed' : 'in_progress',
    overallScore: toFiniteNumber(data.overallScore, 0),
    verdict: data.verdict || '',
    roundCount: toFiniteNumber(data.roundCount, rounds.length),
    completedCount: toFiniteNumber(data.completedCount, 0),
    rounds,
    finalReport,
    createdAt: data.createdAt || '',
    updatedAt: data.updatedAt || data.createdAt || '',
  };
}

export function subscribeUserSessions(uid, onData, onError) {
  const path = 'sessions';
  const q = query(collection(db, path), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => deserializeSessionFromCloud({ ...d.data(), id: d.id }))
        .filter(Boolean)
        .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch {
        // Error already logged with structured context
      }
    }
  );
}

export async function saveUserSession(uid, session) {
  const stamped = {
    ...session,
    ownerId: uid,
    createdAt: session?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const payload = serializeSessionForCloud(uid, stamped);
  const path = `sessions/${payload.id}`;
  try {
    await setDoc(doc(db, 'sessions', payload.id), payload);
    return { ...stamped, id: payload.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteUserSession(sessionId) {
  const id = sanitizeId(sessionId);
  const path = `sessions/${id}`;
  try {
    await deleteDoc(doc(db, 'sessions', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function subscribeUserProfile(uid, onData, onError) {
  const path = `profiles/${uid}`;
  return onSnapshot(
    doc(db, 'profiles', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data());
    },
    (err) => {
      if (onError) onError(err);
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch {
        // Error already logged with structured context
      }
    }
  );
}

export async function saveUserProfile(uid, user, prefs) {
  const path = `profiles/${uid}`;
  const payload = {
    ownerId: clip(uid, 128),
    displayName: clip(user?.displayName || '', 120),
    photoURL: clip(user?.photoURL || '', 500),
    targetRoleId: clip(prefs?.roleId || 'sde2', 40),
    targetDomainId: clip(prefs?.domainId || 'backend', 40),
    targetCompanyTrackId: clip(prefs?.companyTrackId || 'indian_product', 40),
    targetCompanyName: clip(prefs?.companyName || '', 100),
    targetYoe: Math.max(0, Math.min(50, toFiniteNumber(prefs?.yoe, 3))),
    updatedAt: clip(new Date().toISOString(), 40),
  };
  try {
    await setDoc(doc(db, 'profiles', uid), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
