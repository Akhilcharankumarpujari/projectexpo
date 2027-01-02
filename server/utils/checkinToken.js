import crypto from 'crypto';
import QRCode from 'qrcode';

const PASS_PAGE_TTL_MS = 120 * 24 * 60 * 60 * 1000; // 120 days (covers event day cleanly)

const getCheckinSecret = () =>
  (process.env.CHECKIN_SECRET || process.env.ADMIN_SECRET || '').trim();

const getPassPageSecret = () =>
  (
    process.env.CHECKIN_SECRET ||
    process.env.JOIN_TOKEN_SECRET ||
    process.env.ADMIN_SECRET ||
    ''
  ).trim();

const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const computeCheckinTag = (teamId, memberIndex, secret) =>
  crypto
    .createHmac('sha256', secret)
    .update(`MPE2:${teamId}:${memberIndex}`)
    .digest('base64url')
    .slice(0, 12);

export const getMemberCode = (teamId, memberIndex) => {
  if (!teamId || typeof memberIndex !== 'number') return '';
  return `${String(teamId).trim().toUpperCase()}-${memberIndex + 1}`;
};

export const getMemberDetails = (registration, memberIndex) => {
  if (!registration || typeof memberIndex !== 'number') return null;
  if (memberIndex === 0) {
    if (!registration.teamLead) return null;
    return {
      memberIndex: 0,
      memberCode: getMemberCode(registration.teamId, 0),
      name: registration.teamLead.name || 'Team Lead',
      role: 'Team Lead',
      rollNo: registration.teamLead.rollNo || '',
      email: registration.teamLead.email || '',
      phone: registration.teamLead.phone || '',
      year: registration.teamLead.year || '',
      collegeName: registration.teamLead.collegeName || '',
    };
  }
  const mate = registration.teammates?.[memberIndex - 1];
  if (!mate) return null;
  return {
    memberIndex,
    memberCode: getMemberCode(registration.teamId, memberIndex),
    name: mate.name || `Member ${memberIndex + 1}`,
    role: `Member ${memberIndex + 1}`,
    rollNo: '',
    email: mate.email || '',
    phone: mate.phone || '',
    year: mate.year || '',
    collegeName: mate.collegeName || '',
  };
};

export const getAllTeamMembers = (registration) => {
  if (!registration) return [];
  const members = [];
  const lead = getMemberDetails(registration, 0);
  if (lead) members.push(lead);
  const count = Array.isArray(registration.teammates) ? registration.teammates.length : 0;
  for (let i = 0; i < count; i += 1) {
    const m = getMemberDetails(registration, i + 1);
    if (m) members.push(m);
  }
  return members;
};

/**
 * Compact ~29-char HMAC-signed QR payload:
 *   MPE2:<teamId>:<memberIndex>:<12-char-base64url-hmac>
 */
export const createCheckinToken = (teamId, memberIndex) => {
  const secret = getCheckinSecret();
  const normalizedTeamId = String(teamId || '').trim().toUpperCase();
  if (!secret || !/^EXPO2-\d{3,}$/.test(normalizedTeamId)) return null;
  if (!Number.isInteger(memberIndex) || memberIndex < 0 || memberIndex > 3) return null;

  const tag = computeCheckinTag(normalizedTeamId, memberIndex, secret);
  return `MPE2:${normalizedTeamId}:${memberIndex}:${tag}`;
};

export const verifyCheckinToken = (raw) => {
  const secret = getCheckinSecret();
  if (!secret || typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  const match = trimmed.match(/^MPE2:(EXPO2-\d{3,}):([0-3]):([A-Za-z0-9_-]{12})$/);
  if (!match) return null;

  const teamId = match[1];
  const memberIndex = Number(match[2]);
  const providedTag = match[3];
  const expectedTag = computeCheckinTag(teamId, memberIndex, secret);

  if (!safeEqual(providedTag, expectedTag)) return null;

  return {
    teamId,
    memberIndex,
    memberCode: getMemberCode(teamId, memberIndex),
  };
};

/**
 * Separate URL-safe HMAC token for opening a specific member's /pass page & PNG image.
 */
export const createPassPageToken = (registrationId, memberIndex, ttlMs = PASS_PAGE_TTL_MS) => {
  const secret = getPassPageSecret();
  if (!secret || !registrationId) return null;
  if (!Number.isInteger(memberIndex) || memberIndex < 0 || memberIndex > 3) return null;

  const payload = {
    typ: 'pass',
    id: String(registrationId),
    idx: memberIndex,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
};

export const verifyPassPageToken = (token) => {
  const secret = getPassPageSecret();
  if (!secret || typeof token !== 'string') return null;

  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!safeEqual(providedSig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (
      payload?.typ !== 'pass' ||
      !payload.id ||
      !Number.isInteger(payload.idx) ||
      payload.idx < 0 ||
      payload.idx > 3 ||
      typeof payload.exp !== 'number' ||
      Date.now() > payload.exp
    ) {
      return null;
    }
    return { id: String(payload.id), memberIndex: payload.idx };
  } catch {
    return null;
  }
};

const MAX_PNG_CACHE_SIZE = 150;
const pngCache = new Map();

export const generatePassPngBuffer = async (checkinToken) => {
  if (!checkinToken) return null;

  const cached = pngCache.get(checkinToken);
  if (cached) {
    // Refresh insertion order for true LRU eviction
    pngCache.delete(checkinToken);
    pngCache.set(checkinToken, cached);
    return cached;
  }

  const buffer = await QRCode.toBuffer(checkinToken, {
    type: 'png',
    width: 360,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });

  if (pngCache.size >= MAX_PNG_CACHE_SIZE) {
    const oldestKey = pngCache.keys().next().value;
    if (oldestKey !== undefined) pngCache.delete(oldestKey);
  }
  pngCache.set(checkinToken, buffer);

  return buffer;
};
