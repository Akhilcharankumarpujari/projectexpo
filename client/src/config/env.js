export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const REGISTRATION_FEE = Number(import.meta.env.VITE_REGISTRATION_FEE) || 450;
export const ORIGINAL_FEE = Number(import.meta.env.VITE_ORIGINAL_FEE) || 500;
export const UPI_ID = (import.meta.env.VITE_UPI_ID || '').trim();
export const UPI_PAYEE_NAME = (import.meta.env.VITE_UPI_PAYEE_NAME || 'SANKARAPU CHANUKYA').trim();
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL || '').trim();
export const CONTACT_PHONE = (import.meta.env.VITE_CONTACT_PHONE || '').trim();

export const EVENT_DATE_ISO = '2027-02-23T09:00:00+05:30';
export const EVENT_DATE_DISPLAY = '23rd February 2027';

export const buildApiUrl = (path) => {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${cleanPath}` : cleanPath;
};

export const buildUpiIntentUrl = (note = '') => {
  if (!UPI_ID) return '';
  const cleanNote = String(note || '').trim().slice(0, 50);
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE_NAME,
    am: String(REGISTRATION_FEE),
    cu: 'INR',
    tn: cleanNote || 'MegaProjectExpo2Registration',
  });
  return `upi://pay?${params.toString()}`;
};
