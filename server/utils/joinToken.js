import crypto from 'crypto';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const getSecret = () =>
  (process.env.JOIN_TOKEN_SECRET || process.env.ADMIN_SECRET || '').trim();

const signPayload = (encodedPayload, secret) =>
  crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');

export const createJoinToken = (registrationId, ttlMs = DEFAULT_TTL_MS) => {
  const secret = getSecret();
  if (!secret || !registrationId) return null;

  const payload = {
    id: String(registrationId),
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = signPayload(encoded, secret);
  return `${encoded}.${signature}`;
};

export const verifyJoinToken = (token) => {
  const secret = getSecret();
  if (!secret || typeof token !== 'string') return null;

  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded, secret);
  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload?.id || typeof payload.exp !== 'number' || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

const TEAM_ID_TTL_MS = 60 * 60 * 1000; // 1 hour

export const createTeamIdToken = (teamId, ttlMs = TEAM_ID_TTL_MS) => {
  const secret = getSecret();
  if (!secret || !teamId) return null;

  const payload = {
    typ: 'teamId',
    teamId: String(teamId),
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = signPayload(encoded, secret);
  return `${encoded}.${signature}`;
};

export const verifyTeamIdToken = (token) => {
  const secret = getSecret();
  if (!secret || typeof token !== 'string') return null;

  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded, secret);
  const bufA = Buffer.from(providedSig);
  const bufB = Buffer.from(expectedSig);
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (
      payload?.typ !== 'teamId' ||
      !/^EXPO2-\d{3,}$/.test(payload.teamId || '') ||
      typeof payload.exp !== 'number' ||
      Date.now() > payload.exp
    ) {
      return null;
    }
    return payload.teamId;
  } catch {
    return null;
  }
};
