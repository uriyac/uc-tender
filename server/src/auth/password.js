// password.js — hashing סיסמאות עם scrypt המובנה של Node (בלי תלות חיצונית).

import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';

const KEYLEN = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(password), salt, KEYLEN).toString('hex');
  return { hash, salt };
}

export function verifyPassword(password, hash, salt) {
  if (!hash || !salt) return false;
  const candidate = scryptSync(String(password), salt, KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// אורך מינימלי לסיסמת מנהל-מערכת (superadmin) — גם בהזרעה וגם בהחלפה.
export const MIN_ADMIN_PASSWORD = 12;

// סיסמת הזרעה (superadmin / דמו): אין ערך קבוע בקוד.
//   לא סופק ערך → סיסמה אקראית (generated:true) שמוצגת פעם אחת בלוג העלייה.
//   סופק ערך חלש (קצר מ-minLen) → שגיאה; השרת לא עולה עם סיסמה חלשה.
export function resolveSeedPassword(envValue, { minLen = MIN_ADMIN_PASSWORD, name = 'SUPERADMIN_PASSWORD' } = {}) {
  const v = String(envValue ?? '').trim();
  if (!v) return { password: genTempPassword(16), generated: true };
  if (v.length < minLen) {
    throw new Error(`${name} חלשה מדי: נדרשים לפחות ${minLen} תווים. השאר ריק כדי שתיווצר סיסמה אקראית.`);
  }
  return { password: v, generated: false };
}

// סיסמה זמנית קריאה למסירה ללקוח (בלי תווים מבלבלים 0/O/1/l/I). ~10 תווים.
export function genTempPassword(len = 10) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}
